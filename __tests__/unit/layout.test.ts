import { computeLayout } from "../../src/util/layout";

describe("computeLayout", () => {
  it("HP portrait 390x844: satu kolom, peta 253", () => {
    const l = computeLayout(390, 844);
    expect(l).toMatchObject({ twoPane: false, isLandscape: false, mapHeight: 253, horizontalPadding: 16 });
  });
  it("HP landscape 844x390: dua panel, peta di batas bawah 200", () => {
    expect(computeLayout(844, 390)).toMatchObject({ twoPane: true, isLandscape: true, mapHeight: 200 });
  });
  it("tablet portrait 800x1280: dua panel, peta di batas atas 360, padding 24", () => {
    expect(computeLayout(800, 1280)).toMatchObject({ twoPane: true, mapHeight: 360, horizontalPadding: 24 });
  });
  it("ambang landscape: 600x320 dua panel, 500x700 tetap satu kolom", () => {
    expect(computeLayout(600, 320).twoPane).toBe(true);
    expect(computeLayout(500, 700).twoPane).toBe(false);
  });
  it("tinggi peta selalu 180..360 untuk berbagai ukuran layar", () => {
    for (const [w, h] of [[320, 480], [360, 640], [412, 915], [600, 960], [1024, 768], [1280, 800]] as const) {
      const m = computeLayout(w, h).mapHeight;
      expect(m).toBeGreaterThanOrEqual(180);
      expect(m).toBeLessThanOrEqual(360);
    }
  });
  it("memutar layar membalik isLandscape", () => {
    expect(computeLayout(390, 844).isLandscape).not.toBe(computeLayout(844, 390).isLandscape);
  });
});
