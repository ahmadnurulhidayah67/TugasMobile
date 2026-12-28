// src/util/geo.ts
export interface LatLng {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_KM = 6371.0088;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

/** Jarak lingkaran-besar (Haversine) dalam kilometer. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) *
      Math.cos(toRad(b.latitude)) *
      Math.sin(dLon / 2) ** 2;
  const c = Math.min(1, Math.max(0, h));
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(c), Math.sqrt(1 - c));
}

export function formatDistance(km: number): string {
  if (!Number.isFinite(km)) return "—";
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1).replace(".", ",")} km`;
}

/** Item berstatus "available" terdekat dari titik `from`; null jika tidak ada. */
export function nearestAvailable<T extends LatLng & { status: string }>(
  from: LatLng,
  items: readonly T[],
): { item: T; km: number } | null {
  let best: { item: T; km: number } | null = null;
  for (const item of items) {
    if (item.status !== "available") continue;
    const km = haversineKm(from, item);
    if (!best || km < best.km) best = { item, km };
  }
  return best;
}
