// src/hooks/useResponsiveLayout.ts
// Deliverable P12 #1: tata letak responsif, ikut berubah saat layar diputar.
import { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import { computeLayout, type LayoutInfo } from "../util/layout";

export function useResponsiveLayout(): LayoutInfo {
  const { width, height } = useWindowDimensions();
  return useMemo(() => computeLayout(width, height), [width, height]);
}
