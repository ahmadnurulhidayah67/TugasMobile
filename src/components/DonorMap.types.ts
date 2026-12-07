// src/components/DonorMap.types.ts
import type { PickedLocation } from "../data/donors";

export interface DonorMapProps {
  selected: PickedLocation;
  onSelect: (location: PickedLocation) => void;
}
