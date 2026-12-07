// src/services/realtime/index.ts
import { createSimulatedClient, type SimulatedClient } from "./simulatedClient";
import type { RealtimeClient } from "./types";
import { createWebSocketClient } from "./webSocketClient";

export interface RealtimeRuntime {
  client: RealtimeClient;
  /** Hanya terisi pada mode simulasi (untuk tombol demo putus koneksi). */
  simulator: SimulatedClient | null;
  mode: "websocket" | "simulated";
}

/**
 * Jika EXPO_PUBLIC_WS_URL (ws:// atau wss://) diisi di .env -> WebSocket asli.
 * Jika tidak -> simulator, sehingga demo berjalan tanpa backend.
 */
export function createRealtimeRuntime(): RealtimeRuntime {
  const url = process.env.EXPO_PUBLIC_WS_URL;
  if (url && /^wss?:\/\//.test(url)) {
    return { client: createWebSocketClient(url), simulator: null, mode: "websocket" };
  }
  const simulator = createSimulatedClient();
  return { client: simulator, simulator, mode: "simulated" };
}

export type { RealtimeClient } from "./types";
