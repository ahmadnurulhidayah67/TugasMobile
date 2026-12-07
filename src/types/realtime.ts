// src/types/realtime.ts
export interface SurplusItem {
  id: string;
  name: string;
  donorName: string;
  portions: number;
  latitude: number;
  longitude: number;
  status: "available" | "claimed";
  /** true = klaim dilakukan lokal dan belum dikonfirmasi server (offline outbox) */
  pendingSync?: boolean;
}

export interface CourierPosition {
  courierId: string;
  latitude: number;
  longitude: number;
  /** epoch ms */
  updatedAt: number;
}

/** Event yang diterima dari server (WebSocket). */
export type RealtimeEvent =
  | { type: "surplus_added"; item: SurplusItem }
  | { type: "surplus_claimed"; id: string }
  | { type: "courier_moved"; position: CourierPosition };

/** Perintah yang dikirim ke server. */
export type RealtimeCommand = { type: "claim"; id: string };

/**
 * connecting   : upaya sambung pertama
 * online       : terhubung, data real-time mengalir
 * reconnecting : koneksi terputus, sedang mencoba lagi (backoff)
 * offline      : sengaja diputus (mis. layar ditutup)
 */
export type ConnectionState =
  | "connecting"
  | "online"
  | "reconnecting"
  | "offline";
