// src/screens/FoodRescueMap.tsx
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import MapView, { Callout, Marker } from "react-native-maps";
import { useLocationTracking } from "../hooks/useLocationTracking"; // Naik 1 tingkat ke src/hooks
import { calculateHaversineDistance } from "../util/haversine"; // Naik 1 tingkat ke src/util (sesuaikan nama folder util/utils)

// Data Mock Dummy untuk Lokasi Surplus Makanan & Penerima
const MOCK_DONATIONS = [
  {
    id: "1",
    title: "Restoran Bebek Palembang",
    type: "DONOR",
    latitude: -7.9523,
    longitude: 112.6145,
    items: "20 Porsi Nasi Kotak",
  },
  {
    id: "2",
    title: "Panti Asuhan Kasih Ibu",
    type: "RECIPIENT",
    latitude: -7.958,
    longitude: 112.62,
    items: "Membutuhkan 30 Porsi",
  },
];

export const FoodRescueMap = () => {
  const { location, errorMsg } = useLocationTracking(10);

  if (errorMsg) {
    return (
      <View style={styles.center}>
        <Text>{errorMsg}</Text>
      </View>
    );
  }

  if (!location) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#008000" />
        <Text style={{ marginTop: 10 }}>Mendapatkan Lokasi GPS...</Text>
      </View>
    );
  }

  const userCoords = {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
  };

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: userCoords.latitude,
          longitude: userCoords.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        showsUserLocation={true}
      >
        {MOCK_DONATIONS.map((spot) => {
          const distance = calculateHaversineDistance(userCoords, {
            latitude: spot.latitude,
            longitude: spot.longitude,
          });

          return (
            <Marker
              key={spot.id}
              coordinate={{
                latitude: spot.latitude,
                longitude: spot.longitude,
              }}
              pinColor={spot.type === "DONOR" ? "green" : "orange"}
            >
              <Callout>
                <View style={styles.callout}>
                  <Text style={styles.calloutTitle}>{spot.title}</Text>
                  <Text>{spot.items}</Text>
                  <Text style={styles.distanceText}>
                    Jarak: {distance} km dari Anda
                  </Text>
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: "100%", height: "100%" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  callout: { padding: 5, width: 180 },
  calloutTitle: { fontWeight: "bold", marginBottom: 2 },
  distanceText: { marginTop: 4, color: "#008000", fontWeight: "600" },
});
