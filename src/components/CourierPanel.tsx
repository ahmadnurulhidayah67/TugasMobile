// src/components/CourierPanel.tsx
// Peta + kartu kurir. Hanya komponen ini yang render ulang saat kurir bergerak.
import { memo, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFoodStore } from "../store/useFoodStore";
import { selectCourier, selectIsWaitingCourier, selectItems } from "../store/selectors";
import { formatDistance, nearestAvailable } from "../util/geo";
import { CourierMap } from "./CourierMap";
import { CourierCardSkeleton } from "./Skeleton";

function CourierPanelBase({ mapHeight }: { mapHeight: number }) {
  const items = useFoodStore(selectItems);
  const courier = useFoodStore(selectCourier);
  const waiting = useFoodStore(selectIsWaitingCourier);

  const nearest = useMemo(
    () => (courier ? nearestAvailable(courier, items) : null),
    [items, courier],
  );

  return (
    <View>
      <CourierMap items={items} courier={courier} height={mapHeight} />
      <View style={styles.card}>
        <Text style={styles.title}>🛵 Kurir</Text>
        {waiting ? (
          <CourierCardSkeleton />
        ) : (
          <Text style={styles.text}>
            {nearest
              ? `Donor terdekat: ${nearest.item.donorName} (${formatDistance(nearest.km)})`
              : courier
                ? "Tidak ada surplus tersedia."
                : "Menunggu posisi kurir…"}
          </Text>
        )}
      </View>
    </View>
  );
}

export const CourierPanel = memo(CourierPanelBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1e1e1e",
    borderWidth: 1,
    borderColor: "#333",
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
  },
  title: { color: "#4da6ff", fontWeight: "bold", marginBottom: 4 },
  text: { color: "#fff", fontSize: 14 },
});
