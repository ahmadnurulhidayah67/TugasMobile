// src/services/realtime/types.ts
import type { Observable } from "rxjs";
import type {
  ConnectionState,
  RealtimeCommand,
  RealtimeEvent,
} from "../../types/realtime";

export interface RealtimeClient {
  events$: Observable<RealtimeEvent>;
  connection$: Observable<ConnectionState>;
  connect(): void;
  /** Aman dipanggil berkali-kali; melepas semua timer dan listener. */
  disconnect(): void;
  /** true jika terkirim sekarang; false jika offline (pemanggil menyimpan di outbox). */
  send(command: RealtimeCommand): boolean;
}
