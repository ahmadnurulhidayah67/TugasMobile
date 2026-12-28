// src/components/SimulationToggle.tsx
// Tombol demo putus/sambung koneksi. State "networkUp" milik komponen ini saja.
import { memo, useCallback, useState } from "react";
import { StyleSheet, Text } from "react-native";
import type { SimulatedClient } from "../services/realtime/simulatedClient";
import { PressableScale } from "./PressableScale";

function SimulationToggleBase({ simulator }: { simulator: SimulatedClient }) {
  const [networkUp, setNetworkUp] = useState(() => simulator.isNetworkUp());
  const toggle = useCallback(() => {
    const next = !simulator.isNetworkUp();
    simulator.setNetworkUp(next);
    setNetworkUp(next);
  }, [simulator]);

  return (
    <PressableScale
      style={styles.btn}
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel={networkUp ? "Putuskan koneksi simulasi" : "Sambungkan lagi koneksi simulasi"}
    >
      <Text style={styles.text}>
        {networkUp ? "Simulasi: putuskan koneksi" : "Simulasi: sambungkan lagi"}
      </Text>
    </PressableScale>
  );
}

export const SimulationToggle = memo(SimulationToggleBase);

const styles = StyleSheet.create({
  btn: {
    borderWidth: 1,
    borderColor: "#e8a33d",
    borderRadius: 8,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  text: { color: "#e8a33d", fontWeight: "bold" },
});
