import {
  MAX_ITEMS,
  claimLocally,
  createInitialState,
  reduceEvent,
  trimItems,
} from "../../src/store/foodReducer";
import { makeItem } from "../helpers";

const base = () => createInitialState([makeItem({ id: "a" }), makeItem({ id: "b" })]);

describe("reduceEvent", () => {
  it("surplus_added menaruh item baru di depan dan mencatat waktu sinkron", () => {
    const s = reduceEvent(base(), { type: "surplus_added", item: makeItem({ id: "c" }) }, 123);
    expect(s.items.map((i) => i.id)).toEqual(["c", "a", "b"]);
    expect(s.lastSyncAt).toBe(123);
  });
  it("surplus_added dengan id sama memperbarui, bukan menduplikasi", () => {
    const s = reduceEvent(base(), { type: "surplus_added", item: makeItem({ id: "a", portions: 99 }) });
    expect(s.items).toHaveLength(2);
    expect(s.items.find((i) => i.id === "a")?.portions).toBe(99);
  });
  it("surplus_added tidak membatalkan klaim lokal yang masih menunggu", () => {
    const claimed = claimLocally(base(), "a");
    const s = reduceEvent(claimed, { type: "surplus_added", item: makeItem({ id: "a" }) });
    expect(s.items.find((i) => i.id === "a")).toMatchObject({ status: "claimed", pendingSync: true });
  });
  it("surplus_claimed mengonfirmasi klaim dan mengosongkan outbox", () => {
    const s = reduceEvent(claimLocally(base(), "a"), { type: "surplus_claimed", id: "a" });
    expect(s.items.find((i) => i.id === "a")).toMatchObject({ status: "claimed", pendingSync: false });
    expect(s.pendingClaimIds).toEqual([]);
  });
  it("courier_moved menyimpan posisi", () => {
    const position = { courierId: "c", latitude: 1, longitude: 2, updatedAt: 3 };
    expect(reduceEvent(base(), { type: "courier_moved", position }).courier).toEqual(position);
  });
  it("tidak mengubah state lama (tanpa Direct State Mutation)", () => {
    const before = base();
    const snapshot = JSON.stringify(before);
    const itemsRef = before.items;
    reduceEvent(before, { type: "surplus_claimed", id: "a" });
    reduceEvent(before, { type: "surplus_added", item: makeItem({ id: "z" }) });
    claimLocally(before, "a");
    expect(JSON.stringify(before)).toBe(snapshot);
    expect(before.items).toBe(itemsRef);
  });
  it("item lain tetap objek yang sama (agar React.memo baris efektif)", () => {
    const before = base();
    const after = reduceEvent(before, { type: "surplus_claimed", id: "a" });
    expect(after.items[1]).toBe(before.items[1]);
  });
});

describe("claimLocally", () => {
  it("klaim optimistis: status claimed + pendingSync + masuk outbox", () => {
    const s = claimLocally(base(), "a");
    expect(s.items[0]).toMatchObject({ status: "claimed", pendingSync: true });
    expect(s.pendingClaimIds).toEqual(["a"]);
  });
  it("klaim ganda atau id tak dikenal tidak mengubah apa pun", () => {
    const once = claimLocally(base(), "a");
    expect(claimLocally(once, "a")).toBe(once);
    expect(claimLocally(once, "nope")).toBe(once);
  });
});

describe("trimItems (batas memori)", () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => makeItem({ id: `i${i}` })); // i0 = terbaru

  it("tidak memangkas selama di bawah batas", () => {
    const items = many(5);
    expect(trimItems(items, 10)).toBe(items);
  });
  it("membuang item terlama yang sudah diklaim lebih dulu", () => {
    const items = many(5);
    items[4] = makeItem({ id: "i4", status: "claimed" });
    items[1] = makeItem({ id: "i1", status: "claimed" });
    const r = trimItems(items, 4);
    expect(r.map((i) => i.id)).toEqual(["i0", "i1", "i2", "i3"]); // i4 (klaim terlama) dibuang
  });
  it("tidak pernah membuang klaim yang menunggu sinkron", () => {
    const items = [...many(3), makeItem({ id: "pending", status: "claimed", pendingSync: true })];
    const r = trimItems(items, 2);
    expect(r.map((i) => i.id)).toContain("pending");
    expect(r.map((i) => i.id)).toEqual(["i0", "pending"]);
  });
  it("jika semua menunggu sinkron, batas boleh terlampaui (data klaim lebih penting)", () => {
    const items = Array.from({ length: 4 }, (_, i) => makeItem({ id: `p${i}`, status: "claimed", pendingSync: true }));
    expect(trimItems(items, 2)).toHaveLength(4);
  });
  it("tanpa klaim, membuang yang tersedia terlama", () => {
    expect(trimItems(many(5), 3).map((i) => i.id)).toEqual(["i0", "i1", "i2"]);
  });
  it("reducer menjaga jumlah item <= MAX_ITEMS saat banjir surplus_added", () => {
    let s = createInitialState([]);
    for (let n = 0; n < MAX_ITEMS + 50; n++) {
      s = reduceEvent(s, { type: "surplus_added", item: makeItem({ id: `n${n}` }) });
    }
    expect(s.items).toHaveLength(MAX_ITEMS);
    expect(s.items[0]?.id).toBe(`n${MAX_ITEMS + 49}`); // yang terbaru dipertahankan
  });
});
