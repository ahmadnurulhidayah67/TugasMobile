// src/util/filterSurplus.ts
import type { SurplusItem } from "../types/realtime";

/** Filter berdasarkan nama makanan atau nama donor (tanpa peduli huruf besar/kecil). */
export function filterSurplus(
  items: readonly SurplusItem[],
  query: string,
): SurplusItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.donorName.toLowerCase().includes(q),
  );
}
