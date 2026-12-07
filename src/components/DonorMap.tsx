// src/components/DonorMap.tsx
// Versi WEB (react-native-maps tidak mendukung web): daftar donor yang bisa dipilih.
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { DONORS, isSameLocation } from "../data/donors";
import type { DonorMapProps } from "./DonorMap.types";

export function DonorMap({ selected, onSelect }: DonorMapProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.note}>
        Peta interaktif hanya tampil di Android/iOS (Expo Go). Di web, pilih
        donor dari daftar:
      </Text>
      {DONORS.map((donor) => {
        const active = isSameLocation(donor, selected);
        return (
          <TouchableOpacity
            key={donor.name}
            style={[styles.row, active && styles.rowActive]}
            onPress={() => onSelect(donor)}
          >
            <Text style={styles.rowTitle}>
              {active ? "● " : "○ "}
              {donor.name}
            </Text>
            <Text style={styles.rowSub}>
              {donor.latitude}, {donor.longitude}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 15 },
  note: { color: "#aaa", fontSize: 12, marginBottom: 8 },
  row: {
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "#333",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  rowActive: { borderColor: "#28a745", backgroundColor: "#16261b" },
  rowTitle: { color: "#fff", fontSize: 14 },
  rowSub: { color: "#888", fontSize: 12, marginTop: 2 },
});
