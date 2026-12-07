// src/services/realtime/parseEvent.ts
// Pesan dari jaringan adalah data TIDAK tepercaya: divalidasi sebelum masuk store.
import type {
  CourierPosition,
  RealtimeEvent,
  SurplusItem,
} from "../../types/realtime";

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;
const isNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const validLat = (n: number) => n >= -90 && n <= 90;
const validLng = (n: number) => n >= -180 && n <= 180;

function parseItem(v: unknown): SurplusItem | null {
  if (!isRecord(v)) return null;
  const { id, name, donorName, portions, latitude, longitude, status } = v;
  if (
    !isStr(id) ||
    !isStr(name) ||
    !isStr(donorName) ||
    !isNum(portions) ||
    !isNum(latitude) ||
    !isNum(longitude) ||
    !validLat(latitude) ||
    !validLng(longitude)
  ) {
    return null;
  }
  return {
    id,
    name,
    donorName,
    portions,
    latitude,
    longitude,
    status: status === "claimed" ? "claimed" : "available",
  };
}

function parsePosition(v: unknown, now: number): CourierPosition | null {
  if (!isRecord(v)) return null;
  const { courierId, latitude, longitude, updatedAt } = v;
  if (
    !isStr(courierId) ||
    !isNum(latitude) ||
    !isNum(longitude) ||
    !validLat(latitude) ||
    !validLng(longitude)
  ) {
    return null;
  }
  return {
    courierId,
    latitude,
    longitude,
    updatedAt: isNum(updatedAt) ? updatedAt : now,
  };
}

/** Mengembalikan null untuk JSON rusak / bentuk tidak dikenal (dibuang diam-diam). */
export function parseRealtimeEvent(
  raw: string,
  now: number = Date.now(),
): RealtimeEvent | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;

  switch (data.type) {
    case "surplus_added": {
      const item = parseItem(data.item);
      return item ? { type: "surplus_added", item } : null;
    }
    case "surplus_claimed":
      return isStr(data.id) ? { type: "surplus_claimed", id: data.id } : null;
    case "courier_moved": {
      const position = parsePosition(data.position, now);
      return position ? { type: "courier_moved", position } : null;
    }
    default:
      return null;
  }
}
