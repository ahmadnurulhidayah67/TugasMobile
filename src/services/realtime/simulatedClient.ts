// src/services/realtime/simulatedClient.ts
// Server tiruan untuk demo tanpa backend: kurir bergerak antar donor, surplus baru
// muncul berkala, dan koneksi bisa diputus/disambung lewat setNetworkUp().
import { BehaviorSubject, Subject } from "rxjs";
import { DONORS } from "../../data/donors";
import type {
  ConnectionState,
  RealtimeCommand,
  RealtimeEvent,
} from "../../types/realtime";
import type { RealtimeClient } from "./types";

export interface SimulatedClient extends RealtimeClient {
  setNetworkUp(up: boolean): void;
  isNetworkUp(): boolean;
}

const TEMPLATES = [
  { name: "Nasi Kotak Ayam Bakar", portions: 20 },
  { name: "Roti Tawar & Donat", portions: 35 },
  { name: "Sayur Segar Pasar", portions: 12 },
  { name: "Paket Katering Rapat", portions: 28 },
];
const CENTER = { latitude: -7.945, longitude: 112.615 };
const COURIER_TICK_MS = 2000;
const SURPLUS_TICK_MS = 20000;

export function createSimulatedClient(): SimulatedClient {
  const events = new Subject<RealtimeEvent>();
  const connection = new BehaviorSubject<ConnectionState>("offline");
  const timeouts = new Set<ReturnType<typeof setTimeout>>();

  let courierTimer: ReturnType<typeof setInterval> | null = null;
  let surplusTimer: ReturnType<typeof setInterval> | null = null;
  let started = false;
  let networkUp = true;
  let seq = 0;
  let waypoint = 0;
  let position = { latitude: -7.9666, longitude: 112.6326 };

  const isOnline = () => connection.value === "online";

  const later = (fn: () => void, ms: number) => {
    const timer = setTimeout(() => {
      timeouts.delete(timer);
      fn();
    }, ms);
    timeouts.add(timer);
  };

  const courierTick = () => {
    const target = DONORS[waypoint % DONORS.length];
    if (!target) return;
    const dLat = target.latitude - position.latitude;
    const dLng = target.longitude - position.longitude;
    if (Math.abs(dLat) < 0.0004 && Math.abs(dLng) < 0.0004) {
      waypoint += 1; // sampai di donor, lanjut ke donor berikutnya
    } else {
      position = {
        latitude: position.latitude + dLat * 0.25,
        longitude: position.longitude + dLng * 0.25,
      };
    }
    if (isOnline()) {
      events.next({
        type: "courier_moved",
        position: { courierId: "courier-1", ...position, updatedAt: Date.now() },
      });
    }
  };

  const surplusTick = () => {
    if (!isOnline()) return;
    seq += 1;
    const template = TEMPLATES[seq % TEMPLATES.length] ?? TEMPLATES[0]!;
    events.next({
      type: "surplus_added",
      item: {
        id: `sim-${seq}`,
        name: template.name,
        donorName: `Donor Baru #${seq}`,
        portions: template.portions,
        latitude: CENTER.latitude + (Math.random() - 0.5) * 0.04,
        longitude: CENTER.longitude + (Math.random() - 0.5) * 0.04,
        status: "available",
      },
    });
  };

  return {
    events$: events.asObservable(),
    connection$: connection.asObservable(),

    connect() {
      if (started) return;
      started = true;
      connection.next(networkUp ? "connecting" : "reconnecting");
      if (networkUp) later(() => connection.next("online"), 600);
      courierTimer = setInterval(courierTick, COURIER_TICK_MS);
      surplusTimer = setInterval(surplusTick, SURPLUS_TICK_MS);
    },

    disconnect() {
      started = false;
      timeouts.forEach((t) => clearTimeout(t));
      timeouts.clear();
      if (courierTimer !== null) clearInterval(courierTimer);
      if (surplusTimer !== null) clearInterval(surplusTimer);
      courierTimer = null;
      surplusTimer = null;
      connection.next("offline");
    },

    send(command: RealtimeCommand) {
      if (!isOnline()) return false;
      later(() => {
        if (isOnline()) events.next({ type: "surplus_claimed", id: command.id });
      }, 400);
      return true;
    },

    setNetworkUp(up: boolean) {
      networkUp = up;
      if (!started) return;
      connection.next("reconnecting");
      if (up) {
        later(() => {
          if (networkUp && started) connection.next("online");
        }, 1500);
      }
    },

    isNetworkUp: () => networkUp,
  };
}
