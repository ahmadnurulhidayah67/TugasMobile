// src/screens/StorageDemoScreen.tsx
import { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { DonorMap } from "../components/DonorMap";
import { DONORS, type PickedLocation } from "../data/donors";
import {
  readFoodSurplusData,
  saveFoodSurplusData,
} from "../services/fileManager";
import { getSecureData, saveSecureData } from "../services/secureStorage";

// Alert.alert tidak menampilkan apa pun di web, jadi pakai window.alert di sana.
const notify = (title: string, message: string) => {
  if (Platform.OS === "web") {
    window.alert(`${title}\n${message}`);
    return;
  }
  Alert.alert(title, message);
};

const errorMessage = (e: unknown): string =>
  e instanceof Error ? e.message : String(e);

export function RedistributionMapDemoScreen() {
  const [foodItem, setFoodItem] = useState("");
  const [courierToken, setCourierToken] = useState("");
  const [savedDataInfo, setSavedDataInfo] = useState<string>(
    "Belum ada data tersimpan",
  );
  // Titik penjemputan sekarang dipilih pengguna dari peta (Minggu 9)
  const [selectedMapLocation, setSelectedMapLocation] =
    useState<PickedLocation>(DONORS[0]!);

  const handleSaveAllData = async () => {
    try {
      // 1. Simpan token kurir secara aman (Minggu 10 - Secure Storage)
      if (courierToken) {
        await saveSecureData("courier_token", courierToken);
      }

      // 2. Simpan surplus makanan + titik peta terpilih secara offline (Minggu 10 - File System)
      const payload = {
        item: foodItem || "Nasi Kotak Layak Konsumsi",
        category: "Surplus Makanan SDG 12",
        coordinate: {
          latitude: selectedMapLocation.latitude,
          longitude: selectedMapLocation.longitude,
          name: selectedMapLocation.name,
        },
        timestamp: new Date().toISOString(),
      };

      await saveFoodSurplusData(payload);
      setSavedDataInfo(JSON.stringify(payload, null, 2));
      notify(
        "Sukses",
        "Titik Peta & Inventaris Makanan Berhasil Disimpan Offline!",
      );
    } catch (e) {
      notify("Error", errorMessage(e));
    }
  };

  const handleReadOfflineData = async () => {
    try {
      const data = await readFoodSurplusData();
      const token = await getSecureData("courier_token");

      if (data) {
        setSavedDataInfo(JSON.stringify(data, null, 2));
        notify("Data Dimuat", `Token Kurir: ${token || "Tidak ada"}`);
      } else {
        notify("Info", "Belum ada cache file lokal.");
      }
    } catch (e) {
      notify("Error", `Gagal membaca data: ${errorMessage(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Zero-Waste Food Redistribution</Text>
      <Text style={styles.subtitle}>
        Integrasi Peta (M9) & Offline Storage (M10)
      </Text>

      {/* Peta interaktif (native) / daftar donor (web) */}
      <DonorMap
        selected={selectedMapLocation}
        onSelect={setSelectedMapLocation}
      />

      <View style={styles.mapCard}>
        <Text style={styles.cardTitle}>
          📍 Titik Penjemputan Terpilih (Peta)
        </Text>
        <Text style={styles.cardText}>{selectedMapLocation.name}</Text>
        <Text style={styles.cardSubText}>
          Lat: {selectedMapLocation.latitude.toFixed(5)}, Lng:{" "}
          {selectedMapLocation.longitude.toFixed(5)}
        </Text>
        <Text style={styles.cardHint}>
          Ketuk marker donor, atau ketuk sembarang titik di peta.
        </Text>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Nama Makanan Surplus (Contoh: Roti Layak Konsumsi)"
        placeholderTextColor="#888"
        value={foodItem}
        onChangeText={setFoodItem}
      />

      <TextInput
        style={styles.input}
        placeholder="Masukkan Token Kurir (Enkripsi SecureStore)"
        placeholderTextColor="#888"
        secureTextEntry
        value={courierToken}
        onChangeText={setCourierToken}
      />

      <TouchableOpacity
        style={styles.buttonPrimary}
        onPress={handleSaveAllData}
      >
        <Text style={styles.buttonText}>
          Simpan Rute & Inventaris (Offline)
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.buttonSecondary}
        onPress={handleReadOfflineData}
      >
        <Text style={styles.buttonText}>Muat Data Cache Lokal</Text>
      </TouchableOpacity>

      <Text style={styles.resultLabel}>Status / Cache Penyimpanan:</Text>
      <View style={styles.resultBox}>
        <Text style={styles.resultText}>{savedDataInfo}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: "#121212",
    flexGrow: 1,
  },
  title: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 5,
  },
  subtitle: {
    color: "#aaa",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 20,
  },
  mapCard: {
    backgroundColor: "#1e1e1e",
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#333",
    marginBottom: 15,
  },
  cardTitle: { color: "#4da6ff", fontWeight: "bold", marginBottom: 5 },
  cardText: { color: "#fff", fontSize: 14 },
  cardSubText: { color: "#888", fontSize: 12, marginTop: 3 },
  cardHint: { color: "#666", fontSize: 12, marginTop: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#555",
    padding: 12,
    marginBottom: 12,
    borderRadius: 8,
    color: "#fff",
    backgroundColor: "#1a1a1a",
  },
  buttonPrimary: {
    backgroundColor: "#28a745",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 10,
  },
  buttonSecondary: {
    backgroundColor: "#007BFF",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 15,
  },
  buttonText: { color: "#fff", fontWeight: "bold" },
  resultLabel: { color: "#bbb", marginBottom: 5, fontWeight: "bold" },
  resultBox: {
    backgroundColor: "#1a1a1a",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#333",
  },
  resultText: { color: "#28a745", fontFamily: "monospace", fontSize: 12 },
});
