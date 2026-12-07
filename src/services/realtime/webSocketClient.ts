// src/services/realtime/webSocketClient.ts
// Deliverable P11 #2: pembaruan data real-time via WebSocket.
//
// Protokol pesan (JSON, satu objek per frame):
//   server -> app : {"type":"surplus_added","item":{id,name,donorName,portions,latitude,longitude,status}}
//                   {"type":"surplus_claimed","id":"..."}
//                   {"type":"courier_moved","position":{courierId,latitude,longitude,updatedAt?}}
//   app -> server : {"type":"claim","id":"..."}   (server sebaiknya idempoten)
//
// Gunakan wss:// di produksi. Jangan menaruh token di URL; kirim lewat pesan
// autentikasi pertama bila server membutuhkannya.
import { BehaviorSubject, Subject } from "rxjs";
import type {
  ConnectionState,
  RealtimeCommand,
  RealtimeEvent,
} from "../../types/realtime";
import { parseRealtimeEvent } from "./parseEvent";
import type { RealtimeClient } from "./types";

const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 15000;

export function createWebSocketClient(url: string): RealtimeClient {
  const events = new Subject<RealtimeEvent>();
  const connection = new BehaviorSubject<ConnectionState>("offline");

  let socket: WebSocket | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let attempt = 0;
  let stopped = true;

  const clearRetry = () => {
    if (retryTimer !== null) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  };

  const detach = (ws: WebSocket) => {
    ws.onopen = null;
    ws.onmessage = null;
    ws.onerror = null;
    ws.onclose = null;
  };

  const scheduleRetry = () => {
    attempt += 1;
    connection.next("reconnecting");
    // Exponential backoff + jitter agar banyak klien tidak menyerbu server bersamaan.
    const delay =
      Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** (attempt - 1)) +
      Math.random() * 500;
    clearRetry();
    retryTimer = setTimeout(open, delay);
  };

  function open() {
    retryTimer = null;
    if (stopped) return;
    connection.next(attempt === 0 ? "connecting" : "reconnecting");

    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch {
      scheduleRetry();
      return;
    }
    socket = ws;

    ws.onopen = () => {
      attempt = 0;
      connection.next("online");
    };
    ws.onmessage = (message) => {
      const event = parseRealtimeEvent(String(message.data));
      if (event) events.next(event);
    };
    // onerror selalu diikuti onclose; penjadwalan ulang cukup di onclose.
    ws.onerror = () => {};
    ws.onclose = () => {
      if (socket === ws) socket = null;
      if (!stopped) scheduleRetry();
    };
  }

  return {
    events$: events.asObservable(),
    connection$: connection.asObservable(),

    connect() {
      if (!stopped) return;
      stopped = false;
      attempt = 0;
      open();
    },

    disconnect() {
      stopped = true;
      clearRetry();
      const ws = socket;
      socket = null;
      if (ws) {
        detach(ws);
        ws.close();
      }
      connection.next("offline");
    },

    send(command: RealtimeCommand) {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(command));
        return true;
      }
      return false;
    },
  };
}
