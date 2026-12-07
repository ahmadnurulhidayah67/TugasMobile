// src/services/fileManager.ts
import * as FileSystem from "expo-file-system/legacy";

/**
 * Menyimpan data inventaris surplus makanan beserta koordinat peta secara offline-first untuk SDG 12
 */
export const saveFoodSurplusData = async (
  jsonContent: object,
): Promise<string | null> => {
  try {
    const fileUri = `${FileSystem.documentDirectory}food_surplus_cache.json`;
    const stringData = JSON.stringify(jsonContent);

    await FileSystem.writeAsStringAsync(fileUri, stringData, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    console.log("Cache surplus makanan & lokasi disimpan di:", fileUri);
    return fileUri;
  } catch (error) {
    console.error("Gagal menyimpan cache surplus makanan:", error);
    throw error;
  }
};

/**
 * Membaca kembali cache inventaris surplus makanan lokal
 */
export const readFoodSurplusData = async (): Promise<any | null> => {
  try {
    const fileUri = `${FileSystem.documentDirectory}food_surplus_cache.json`;
    const fileInfo = await FileSystem.getInfoAsync(fileUri);

    if (!fileInfo.exists) return null;

    const content = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    return JSON.parse(content);
  } catch (error) {
    console.error("Gagal membaca cache surplus makanan:", error);
    return null;
  }
};
