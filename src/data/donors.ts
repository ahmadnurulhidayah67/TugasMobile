// src/data/donors.ts
export interface PickedLocation {
  latitude: number;
  longitude: number;
  name: string;
}

/** Nama untuk titik yang dipilih dengan mengetuk sembarang tempat di peta. */
export const CUSTOM_POINT_NAME = "Titik pilihan di peta";

/** Data contoh mitra donatur (area Malang). Ganti dengan data kelompok Anda. */
export const DONORS: PickedLocation[] = [
  {
    name: "Mitra Donatur: Restoran Berkah (Kampus UMM Area)",
    latitude: -7.9331,
    longitude: 112.6052,
  },
  { name: "Toko Roti Sumber Rejeki", latitude: -7.9454, longitude: 112.615 },
  { name: "Warung Bu Tini", latitude: -7.956, longitude: 112.6225 },
  { name: "Hotel Arjuna - Dapur Buffet", latitude: -7.978, longitude: 112.634 },
  { name: "Minimarket Sejahtera", latitude: -7.9205, longitude: 112.599 },
];

export const INITIAL_REGION = {
  latitude: -7.945,
  longitude: 112.615,
  latitudeDelta: 0.09,
  longitudeDelta: 0.09,
};

export const isSameLocation = (a: PickedLocation, b: PickedLocation): boolean =>
  a.latitude === b.latitude && a.longitude === b.longitude;
