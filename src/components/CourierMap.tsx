// src/components/CourierMap.tsx  (Web; diperbarui di P12: menerima prop height)
import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { CourierMapProps } from "./CourierMap.types";

function CourierMapBase({ courier }: CourierMapProps) {
  return (
    <View style={styles.box}>
      <Text style={styles.title}>Posisi kurir</Text>
      <Text style={styles.text}>
        {courier
          ? `${courier.latitude.toFixed(5)}, ${courier.longitude.toFixed(5)}`
          : "Menunggu data kurir…"}
      </Text>
      <Text style={styles.note}>Peta interaktif hanya tampil di Android/iOS (Expo Go).</Text>
    </View>
  );
}

export const CourierMap = memo(CourierMapBase);

const styles = StyleSheet.create({
  box: {
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "#333",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  title: { color: "#4da6ff", fontWeight: "bold" },
  text: { color: "#fff", marginTop: 4 },
  note: { color: "#888", fontSize: 12, marginTop: 6 },
});
