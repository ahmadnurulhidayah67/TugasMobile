import { createInitialState } from "../src/store/foodReducer";
import { useFoodStore } from "../src/store/useFoodStore";
import type { SurplusItem } from "../src/types/realtime";

export const makeItem = (over: Partial<SurplusItem> = {}): SurplusItem => ({
  id: "i1",
  name: "Nasi Kotak",
  donorName: "Warung Bu Tini",
  portions: 10,
  latitude: -7.95,
  longitude: 112.62,
  status: "available",
  ...over,
});

/** Kembalikan store ke keadaan awal yang terkendali di setiap tes. */
export const resetStore = (items: SurplusItem[] = []) =>
  useFoodStore.setState(createInitialState(items));
