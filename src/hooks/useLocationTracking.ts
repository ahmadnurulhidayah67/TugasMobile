// src/hooks/useLocationTracking.ts
import * as Location from "expo-location";
import { useEffect, useState } from "react";

export const useLocationTracking = (distanceInterval = 10) => {
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let subscriber: Location.LocationSubscription | null = null;

    const startTracking = async () => {
      // 1. Request Izin Akses Lokasi
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Izin akses lokasi ditolak.");
        return;
      }

      // 2. Dapatkan Lokasi Awal
      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);

      // 3. Waktu Nyata Pelacakan dengan distanceInterval Adaptif
      subscriber = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000, // Update tiap 5 detik
          distanceInterval: distanceInterval, // Update jika berpindah sejauh 'x' meter
        },
        (newLocation) => {
          setLocation(newLocation);
        },
      );
    };

    startTracking();

    // Cleanup subscription saat unmount (Zero Memory Leak)
    return () => {
      if (subscriber) {
        subscriber.remove();
      }
    };
  }, [distanceInterval]);

  return { location, errorMsg };
};
