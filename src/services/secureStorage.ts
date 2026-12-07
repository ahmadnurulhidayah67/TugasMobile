// src/services/secureStorage.ts
import * as SecureStore from "expo-secure-store";

export const saveSecureData = async (
  key: string,
  value: string,
): Promise<void> => {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (error) {
    console.error("Gagal menyimpan data ke SecureStore:", error);
    throw error;
  }
};

export const getSecureData = async (key: string): Promise<string | null> => {
  try {
    const value = await SecureStore.getItemAsync(key);
    return value;
  } catch (error) {
    console.error("Gagal membaca data dari SecureStore:", error);
    return null;
  }
};
