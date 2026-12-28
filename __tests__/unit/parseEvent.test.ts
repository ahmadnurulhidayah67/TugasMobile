import { parseRealtimeEvent } from "../../src/services/realtime/parseEvent";

const item = { id: "a", name: "Roti", donorName: "Toko", portions: 5, latitude: -7.9, longitude: 112.6, status: "available" };

describe("parseRealtimeEvent (data jaringan tidak tepercaya)", () => {
  it("menerima surplus_added yang valid", () => {
    expect(parseRealtimeEvent(JSON.stringify({ type: "surplus_added", item }))).toEqual({
      type: "surplus_added",
      item,
    });
  });
  it("status tak dikenal dianggap available", () => {
    const e = parseRealtimeEvent(JSON.stringify({ type: "surplus_added", item: { ...item, status: "hacked" } }));
    expect(e).toMatchObject({ item: { status: "available" } });
  });
  it("surplus_claimed butuh id string", () => {
    expect(parseRealtimeEvent('{"type":"surplus_claimed","id":"a"}')).toEqual({ type: "surplus_claimed", id: "a" });
    expect(parseRealtimeEvent('{"type":"surplus_claimed","id":""}')).toBeNull();
    expect(parseRealtimeEvent('{"type":"surplus_claimed","id":5}')).toBeNull();
  });
  it("courier_moved: updatedAt kosong diisi waktu sekarang", () => {
    const e = parseRealtimeEvent('{"type":"courier_moved","position":{"courierId":"c","latitude":1,"longitude":2}}', 999);
    expect(e).toEqual({ type: "courier_moved", position: { courierId: "c", latitude: 1, longitude: 2, updatedAt: 999 } });
  });
  it.each([
    ["JSON rusak", "{bukan json"],
    ["bukan objek", "42"],
    ["null", "null"],
    ["tipe tak dikenal", '{"type":"hapus_semua"}'],
    ["tanpa tipe", "{}"],
  ])("menolak %s", (_n, raw) => expect(parseRealtimeEvent(raw)).toBeNull());

  it.each([
    ["lintang > 90", { ...item, latitude: 91 }],
    ["bujur < -180", { ...item, longitude: -181 }],
    ["porsi bukan angka", { ...item, portions: "10" }],
    ["porsi Infinity (JSON null)", { ...item, portions: null }],
    ["nama kosong", { ...item, name: "" }],
  ])("menolak item dengan %s", (_n, bad) => {
    expect(parseRealtimeEvent(JSON.stringify({ type: "surplus_added", item: bad }))).toBeNull();
  });
  it("menolak posisi kurir di luar rentang koordinat", () => {
    const raw = '{"type":"courier_moved","position":{"courierId":"c","latitude":120,"longitude":0}}';
    expect(parseRealtimeEvent(raw)).toBeNull();
  });
});
