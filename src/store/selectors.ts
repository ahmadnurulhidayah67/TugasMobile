// src/store/selectors.ts
// Selector presisi: setiap komponen hanya berlangganan potongan state yang ia pakai,
// dan hanya render ulang saat nilai (primitif) itu benar-benar berubah.
import type { FoodStore } from "./useFoodStore";

export const selectItems = (s: FoodStore) => s.items;
export const selectCourier = (s: FoodStore) => s.courier;
export const selectConnection = (s: FoodStore) => s.connection;
export const selectPendingCount = (s: FoodStore) => s.pendingClaimIds.length;

/**
 * Waktu sinkron terakhir hanya ditampilkan saat TIDAK online. Saat online nilainya
 * dibuat null, sehingga banner tidak render ulang pada setiap event real-time.
 */
export const selectLastSyncWhenNotOnline = (s: FoodStore) =>
  s.connection === "online" ? null : s.lastSyncAt;

/** Skeleton daftar hanya pada pemuatan pertama. Boolean: berubah sekali saja. */
export const selectIsInitialLoading = (s: FoodStore) =>
  s.lastSyncAt === null && s.connection === "connecting";

/** Kurir sedang ditunggu (belum ada posisi) selama masih menyambung/online. */
export const selectIsWaitingCourier = (s: FoodStore) =>
  s.courier === null && (s.connection === "online" || s.connection === "connecting");
