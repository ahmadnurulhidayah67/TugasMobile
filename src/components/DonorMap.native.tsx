// src/components/DonorMap.native.tsx
// Dipakai otomatis oleh Metro di Android & iOS (ekstensi .native).
import { StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import {
    CUSTOM_POINT_NAME,
    DONORS,
    INITIAL_REGION,
    isSameLocation,
} from "../data/donors";
import type { DonorMapProps } from "./DonorMap.types";

export function DonorMap({ selected, onSelect }: DonorMapProps) {
  const isCustomPoint = selected.name === CUSTOM_POINT_NAME;

  return (
    <View style={styles.wrapper}>
      <MapView
        style={styles.map}
        initialRegion={INITIAL_REGION}
        // Ketuk sembarang tempat di peta -> pilih titik bebas
        onPress={(e) =>
          onSelect({
            latitude: e.nativeEvent.coordinate.latitude,
            longitude: e.nativeEvent.coordinate.longitude,
            name: CUSTOM_POINT_NAME,
          })
        }
      >
        {DONORS.map((donor) => (
          <Marker
            key={donor.name}
            coordinate={{
              latitude: donor.latitude,
              longitude: donor.longitude,
            }}
            title={donor.name}
            pinColor={isSameLocation(donor, selected) ? "green" : "red"}
            // Ketuk marker donor -> pilih donor tersebut
            onPress={(e) => {
              e.stopPropagation();
              onSelect(donor);
            }}
          />
        ))}
        {isCustomPoint && (
          <Marker
            coordinate={{
              latitude: selected.latitude,
              longitude: selected.longitude,
            }}
            title={selected.name}
            pinColor="blue"
          />
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: 280,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#333",
    marginBottom: 15,
  },
  map: { flex: 1 },
});
