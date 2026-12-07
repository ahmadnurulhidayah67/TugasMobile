// src/util/layout.ts
// Fungsi murni: menentukan tata letak dari ukuran jendela (mudah diuji, P14).
export interface LayoutInfo {
  isLandscape: boolean;
  /** true = dua panel berdampingan (landscape / tablet); false = satu kolom */
  twoPane: boolean;
  horizontalPadding: number;
  mapHeight: number;
}

const TWO_PANE_MIN_WIDTH = 720;
const LANDSCAPE_TWO_PANE_MIN_WIDTH = 560;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function computeLayout(width: number, height: number): LayoutInfo {
  const isLandscape = width > height;
  const twoPane =
    width >= TWO_PANE_MIN_WIDTH ||
    (isLandscape && width >= LANDSCAPE_TWO_PANE_MIN_WIDTH);

  return {
    isLandscape,
    twoPane,
    horizontalPadding: width >= TWO_PANE_MIN_WIDTH ? 24 : 16,
    // Tinggi peta mengikuti tinggi layar agar tidak memenuhi seluruh layar landscape.
    mapHeight: twoPane
      ? clamp(Math.round(height * 0.45), 200, 360)
      : clamp(Math.round(height * 0.3), 180, 300),
  };
}
