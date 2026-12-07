// src/components/CourierMap.native.tsx  (Android & iOS; diperbarui di P12: tinggi dinamis)
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { INITIAL_REGION } from "../data/donors";
import type { CourierMapProps } from "./CourierMap.types";

function CourierMapBase({ items, courier, height }: CourierMapProps) {
  return (
    <View style={[styles.wrapper, { height }]}>
      <MapView style={styles.map} initialRegion={INITIAL_REGION}>
        {items
          .filter((item) => item.status === "available")
          .map((item) => (
            <Marker
              key={item.id}
              coordinate={{ latitude: item.latitude, longitude: item.longitude }}
              title={item.name}
              description={`${item.donorName} · ${item.portions} porsi`}
              pinColor="red"
            />
          ))}
        {courier && (
          <Marker
            coordinate={{ latitude: courier.latitude, longitude: courier.longitude }}
            title="Kurir"
            pinColor="blue"
            zIndex={10}
          />
        )}
      </MapView>
    </View>
  );
}

// memo: peta hanya dirender ulang saat items / posisi kurir / tinggi berubah
export const CourierMap = memo(CourierMapBase);

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#333",
    marginBottom: 12,
  },
  map: { flex: 1 },
});
