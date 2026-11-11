// src/utils/haversine.ts

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
}

/**
 * Menghitung jarak garis lurus antara dua titik koordinat dalam satuan kilometer (km)
 */
export const calculateHaversineDistance = (
  coords1: LocationCoordinates,
  coords2: LocationCoordinates,
): number => {
  const EARTH_RADIUS_KM = 6371;

  const dLat = toRadians(coords2.latitude - coords1.latitude);
  const dLon = toRadians(coords2.longitude - coords1.longitude);

  const lat1Rad = toRadians(coords1.latitude);
  const lat2Rad = toRadians(coords2.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) *
      Math.sin(dLon / 2) *
      Math.cos(lat1Rad) *
      Math.cos(lat2Rad);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distance = EARTH_RADIUS_KM * c;
  return Number(distance.toFixed(2)); // Mengembalikan jarak dalam km (2 desimal)
};

const toRadians = (degree: number): number => {
  return (degree * Math.PI) / 180;
};
