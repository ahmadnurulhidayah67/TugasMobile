import { act, renderHook } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { useResponsiveLayout } from "../../src/hooks/useResponsiveLayout";

const rotateTo = (width: number, height: number) =>
  act(async () => {
    Dimensions.set({ window: { width, height, scale: 2, fontScale: 1 } });
  });

describe("useResponsiveLayout (rotasi layar)", () => {
  it("portrait -> satu kolom; diputar ke landscape -> dua panel; kembali -> satu kolom", async () => {
    await rotateTo(390, 844);
    const { result } = await renderHook(() => useResponsiveLayout());
    expect(result.current.twoPane).toBe(false);
    expect(result.current.isLandscape).toBe(false);

    await rotateTo(844, 390);
    expect(result.current.twoPane).toBe(true);
    expect(result.current.isLandscape).toBe(true);

    await rotateTo(390, 844);
    expect(result.current.twoPane).toBe(false);
  });

  it("objek layout stabil bila ukuran tidak berubah (tidak memicu render turunan)", async () => {
    await rotateTo(390, 844);
    const { result, rerender } = await renderHook(() => useResponsiveLayout());
    const first = result.current;
    await rerender({});
    expect(result.current).toBe(first);
  });
});
