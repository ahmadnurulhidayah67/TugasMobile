// src/store/useFoodStore.ts
// Zustand UDF: UI --(action)--> store --(state)--> UI.
// Komponen WAJIB memakai selector presisi: useFoodStore((s) => s.field).
import { create } from "zustand";
import { SEED_SURPLUS } from "../data/seedSurplus";
import type { ConnectionState, RealtimeEvent } from "../types/realtime";
import {
  claimLocally,
  createInitialState,
  reduceEvent,
  type FoodState,
} from "./foodReducer";

interface FoodActions {
  applyEvent: (event: RealtimeEvent) => void;
  claim: (id: string) => void;
  setConnection: (connection: ConnectionState) => void;
}

export type FoodStore = FoodState & FoodActions;

export const useFoodStore = create<FoodStore>()((set) => ({
  ...createInitialState(SEED_SURPLUS),
  applyEvent: (event) => set((state) => reduceEvent(state, event)),
  claim: (id) => set((state) => claimLocally(state, id)),
  setConnection: (connection) => set({ connection }),
}));
