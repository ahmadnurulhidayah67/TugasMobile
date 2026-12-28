// src/store/foodReducer.ts
// Fungsi murni (tanpa efek samping): mudah diuji (unit test P14) dan
// menjamin tidak ada Direct State Mutation.
import type {
  ConnectionState,
  CourierPosition,
  RealtimeEvent,
  SurplusItem,
} from "../types/realtime";

export interface FoodState {
  items: SurplusItem[];
  courier: CourierPosition | null;
  connection: ConnectionState;
  /** epoch ms event real-time terakhir; null jika belum pernah sinkron */
  lastSyncAt: number | null;
  /** Outbox: id klaim yang belum dikonfirmasi server */
  pendingClaimIds: string[];
}

/**
 * Batas jumlah item di memori. Tanpa batas, server yang terus mengirim surplus_added
 * membuat daftar (dan peta) membesar tanpa henti: kebocoran memori "logis".
 */
export const MAX_ITEMS = 200;

/**
 * Pangkas item terlama sampai <= max. Yang dibuang lebih dulu: item sudah diklaim dan
 * sudah dikonfirmasi server; baru setelah itu item tersedia terlama. Item yang masih
 * menunggu sinkron tidak pernah dibuang (kehilangan klaim offline = kehilangan data).
 * Urutan array: terbaru di depan.
 */
export function trimItems(items: SurplusItem[], max: number = MAX_ITEMS): SurplusItem[] {
  let excess = items.length - max;
  if (excess <= 0) return items;
  const drop = new Set<string>();
  const sweep = (canDrop: (i: SurplusItem) => boolean) => {
    for (let k = items.length - 1; k >= 0 && excess > 0; k--) {
      const item = items[k]!;
      if (!drop.has(item.id) && canDrop(item)) {
        drop.add(item.id);
        excess -= 1;
      }
    }
  };
  sweep((i) => i.status === "claimed" && !i.pendingSync);
  sweep((i) => !i.pendingSync);
  return items.filter((i) => !drop.has(i.id));
}

export function createInitialState(seed: SurplusItem[]): FoodState {
  return {
    items: seed,
    courier: null,
    connection: "offline",
    lastSyncAt: null,
    pendingClaimIds: [],
  };
}

export function reduceEvent(
  state: FoodState,
  event: RealtimeEvent,
  now: number = Date.now(),
): FoodState {
  switch (event.type) {
    case "surplus_added": {
      // Jika klaim lokal masih menunggu sinkron, jangan batalkan secara optimistis.
      const incoming: SurplusItem = state.pendingClaimIds.includes(event.item.id)
        ? { ...event.item, status: "claimed", pendingSync: true }
        : event.item;
      const exists = state.items.some((i) => i.id === incoming.id);
      const items = exists
        ? state.items.map((i) => (i.id === incoming.id ? incoming : i))
        : [incoming, ...state.items];
      return { ...state, items: trimItems(items), lastSyncAt: now };
    }
    case "surplus_claimed":
      return {
        ...state,
        items: state.items.map((i) =>
          i.id === event.id ? { ...i, status: "claimed", pendingSync: false } : i,
        ),
        pendingClaimIds: state.pendingClaimIds.filter((id) => id !== event.id),
        lastSyncAt: now,
      };
    case "courier_moved":
      return { ...state, courier: event.position, lastSyncAt: now };
  }
}

/** Klaim optimistis: langsung terlihat di UI, masuk outbox sampai server konfirmasi. */
export function claimLocally(state: FoodState, id: string): FoodState {
  const target = state.items.find((i) => i.id === id);
  if (!target || target.status !== "available") return state;
  return {
    ...state,
    items: state.items.map((i) =>
      i.id === id ? { ...i, status: "claimed", pendingSync: true } : i,
    ),
    pendingClaimIds: [...state.pendingClaimIds, id],
  };
}
