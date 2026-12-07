// src/components/CourierMap.types.ts  (diperbarui di P12: tinggi peta dinamis)
import type { CourierPosition, SurplusItem } from "../types/realtime";

export interface CourierMapProps {
  items: SurplusItem[];
  courier: CourierPosition | null;
  /** Tinggi peta (px), berubah mengikuti orientasi layar. */
  height: number;
}
