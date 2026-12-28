import { filterSurplus } from "../../src/util/filterSurplus";
import { makeItem } from "../helpers";

const items = [
  makeItem({ id: "1", name: "Nasi Kotak", donorName: "Warung Bu Tini" }),
  makeItem({ id: "2", name: "Roti Tawar", donorName: "Toko Roti Sumber" }),
  makeItem({ id: "3", name: "Sayur Segar", donorName: "Hotel Arjuna" }),
];

describe("filterSurplus", () => {
  it("query kosong/spasi mengembalikan semua (salinan baru)", () => {
    const r = filterSurplus(items, "   ");
    expect(r).toHaveLength(3);
    expect(r).not.toBe(items);
  });
  it("mencocokkan nama makanan tanpa peduli huruf besar/kecil", () => {
    expect(filterSurplus(items, "NASI").map((i) => i.id)).toEqual(["1"]);
  });
  it("mencocokkan nama donor", () => {
    expect(filterSurplus(items, "arjuna").map((i) => i.id)).toEqual(["3"]);
  });
  it("cocok di nama makanan atau donor sekaligus", () => {
    expect(filterSurplus(items, "roti").map((i) => i.id)).toEqual(["2"]);
  });
  it("tanpa hasil mengembalikan array kosong", () => {
    expect(filterSurplus(items, "pizza")).toEqual([]);
  });
  it("tidak mengubah array sumber", () => {
    const copy = [...items];
    filterSurplus(items, "nasi");
    expect(items).toEqual(copy);
  });
});
