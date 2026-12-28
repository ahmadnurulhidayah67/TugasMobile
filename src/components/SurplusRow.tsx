// src/components/SurplusRow.tsx  (diekstrak dari layar pada refactor P13)
import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, LinearTransition } from "react-native-reanimated";
import type { SurplusItem } from "../types/realtime";
import { PressableScale } from "./PressableScale";

interface Props {
  item: SurplusItem;
  onClaim: (id: string) => void;
}

export const SurplusRow = memo(function SurplusRow({ item, onClaim }: Props) {
  const claimed = item.status === "claimed";
  const label = item.pendingSync ? "Menunggu sinkron" : claimed ? "Sudah diklaim" : "Klaim";
  return (
    <Animated.View
      entering={FadeInDown.duration(250)}
      layout={LinearTransition.duration(200)}
      style={styles.row}
    >
      <View style={styles.info}>
        <Text style={styles.title}>{item.name}</Text>
        <Text style={styles.sub}>
          {item.donorName} · {item.portions} porsi
        </Text>
      </View>
      <PressableScale
        disabled={claimed}
        onPress={() => onClaim(item.id)}
        style={[styles.btn, claimed && styles.btnOff]}
        accessibilityRole="button"
        accessibilityState={{ disabled: claimed }}
        accessibilityLabel={`${label}: ${item.name}`}
      >
        <Text style={styles.btnText}>{label}</Text>
      </PressableScale>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "#333",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  info: { flex: 1 },
  title: { color: "#fff", fontSize: 14, fontWeight: "bold" },
  sub: { color: "#999", fontSize: 12, marginTop: 2 },
  btn: {
    backgroundColor: "#28a745",
    borderRadius: 8,
    minHeight: 44,
    minWidth: 92,
    paddingHorizontal: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  btnOff: { backgroundColor: "#444" },
  btnText: { color: "#fff", fontWeight: "bold", fontSize: 12 },
});
