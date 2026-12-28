// src/components/CourierMap.native.tsx  (Android & iOS; refactor P13)
// Marker dipecah: daftar donor hanya dirender ulang saat `items` berubah, sedangkan
// pergerakan kurir (setiap ~2 detik) hanya memperbarui satu marker kurir.
import { memo, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { INITIAL_REGION } from "../data/donors";
import type { CourierPosition, SurplusItem } from "../types/realtime";
import type { CourierMapProps } from "./CourierMap.types";

const ItemMarker = memo(function ItemMarker({ item }: { item: SurplusItem }) {
  const coordinate = useMemo(
    () => ({ latitude: item.latitude, longitude: item.longitude }),
    [item.latitude, item.longitude],
  );
  return (
    <Marker
      coordinate={coordinate}
      title={item.name}
      description={`${item.donorName} · ${item.portions} porsi`}
      pinColor="red"
      // Marker statis: berhenti menggambar ulang bitmap tiap frame (hemat CPU di Android).
      tracksViewChanges={false}
    />
  );
});

const ItemMarkers = memo(function ItemMarkers({ items }: { items: SurplusItem[] }) {
  const available = useMemo(() => items.filter((i) => i.status === "available"), [items]);
  return (
    <>
      {available.map((item) => (
        <ItemMarker key={item.id} item={item} />
      ))}
    </>
  );
});

const CourierMarker = memo(function CourierMarker({ courier }: { courier: CourierPosition }) {
  const coordinate = useMemo(
    () => ({ latitude: courier.latitude, longitude: courier.longitude }),
    [courier.latitude, courier.longitude],
  );
  return <Marker coordinate={coordinate} title="Kurir" pinColor="blue" zIndex={10} />;
});

function CourierMapBase({ items, courier, height }: CourierMapProps) {
  const wrapperStyle = useMemo(() => [styles.wrapper, { height }], [height]);
  return (
    <View style={wrapperStyle}>
      <MapView style={styles.map} initialRegion={INITIAL_REGION}>
        <ItemMarkers items={items} />
        {courier && <CourierMarker courier={courier} />}
      </MapView>
    </View>
  );
}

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
