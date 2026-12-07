// src/data/seedSurplus.ts
// Data awal agar aplikasi tetap menampilkan sesuatu saat dibuka tanpa koneksi.
import type { SurplusItem } from "../types/realtime";
import { DONORS } from "./donors";

const FOODS = [
  { name: "Nasi Kotak Ayam Bakar", portions: 24 },
  { name: "Roti & Pastry Hari Ini", portions: 40 },
  { name: "Sayur & Buah Segar", portions: 15 },
  { name: "Paket Buffet Sarapan", portions: 30 },
  { name: "Mie & Bakso Kemasan", portions: 50 },
];

export const SEED_SURPLUS: SurplusItem[] = DONORS.map((donor, index) => {
  const food = FOODS[index % FOODS.length] ?? { name: "Makanan Surplus", portions: 10 };
  return {
    id: `seed-${index + 1}`,
    name: food.name,
    donorName: donor.name,
    portions: food.portions,
    latitude: donor.latitude,
    longitude: donor.longitude,
    status: "available",
  };
});
