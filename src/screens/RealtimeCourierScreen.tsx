// src/screens/RealtimeCourierScreen.tsx
// P11 + P12: real-time, responsif (rotasi), animasi reanimated, keyboard & safe area, skeleton.
import { memo, useCallback, useMemo, useState, type ReactElement } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInDown, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ConnectionBanner } from "../components/ConnectionBanner";
import { CourierMap } from "../components/CourierMap";
import { PressableScale } from "../components/PressableScale";
import { CourierCardSkeleton, SurplusListSkeleton } from "../components/Skeleton";
import { useRealtimeSync } from "../hooks/useRealtimeSync";
import { useResponsiveLayout } from "../hooks/useResponsiveLayout";
import { useSurplusSearch } from "../hooks/useSurplusSearch";
import { useFoodStore } from "../store/useFoodStore";
import type { SurplusItem } from "../types/realtime";
import { formatDistance, haversineKm } from "../util/geo";

interface RowProps {
  item: SurplusItem;
  onClaim: (id: string) => void;
}

const SurplusRow = memo(function SurplusRow({ item, onClaim }: RowProps) {
  const claimed = item.status === "claimed";
  const label = item.pendingSync ? "Menunggu sinkron" : claimed ? "Sudah diklaim" : "Klaim";
  return (
    // entering: item baru dari event real-time meluncur masuk; layout: baris lain bergeser halus
    <Animated.View
      entering={FadeInDown.duration(250)}
      layout={LinearTransition.duration(200)}
      style={styles.row}
    >
      <View style={styles.rowInfo}>
        <Text style={styles.rowTitle}>{item.name}</Text>
        <Text style={styles.rowSub}>
          {item.donorName} · {item.portions} porsi
        </Text>
      </View>
      <PressableScale
        disabled={claimed}
        onPress={() => onClaim(item.id)}
        style={[styles.claimBtn, claimed && styles.claimBtnOff]}
        accessibilityRole="button"
        accessibilityState={{ disabled: claimed }}
        accessibilityLabel={`${label}: ${item.name}`}
      >
        <Text style={styles.claimText}>{label}</Text>
      </PressableScale>
    </Animated.View>
  );
});

export function RealtimeCourierScreen() {
  const { claim, mode, simulator } = useRealtimeSync();
  const { query, setQuery, results, loading, error } = useSurplusSearch();
  const layout = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  // Selector presisi: hanya berlangganan field yang dipakai.
  const items = useFoodStore((s) => s.items);
  const courier = useFoodStore((s) => s.courier);
  const connection = useFoodStore((s) => s.connection);
  const lastSyncAt = useFoodStore((s) => s.lastSyncAt);
  const pendingCount = useFoodStore((s) => s.pendingClaimIds.length);

  const [networkUp, setNetworkUp] = useState(true);
  const toggleNetwork = useCallback(() => {
    if (!simulator) return;
    const next = !simulator.isNetworkUp();
    simulator.setNetworkUp(next);
    setNetworkUp(next);
  }, [simulator]);

  const nearest = useMemo(() => {
    if (!courier) return null;
    let best: { item: SurplusItem; km: number } | null = null;
    for (const item of items) {
      if (item.status !== "available") continue;
      const km = haversineKm(courier, item);
      if (!best || km < best.km) best = { item, km };
    }
    return best;
  }, [items, courier]);

  // Skeleton hanya pada pemuatan pertama (belum pernah sinkron dan sedang menyambung).
  const initialLoading = lastSyncAt === null && connection === "connecting";
  const waitingCourier = courier === null && (connection === "online" || connection === "connecting");

  const keyExtractor = useCallback((item: SurplusItem) => item.id, []);
  const renderItem = useCallback(
    ({ item }: { item: SurplusItem }) => <SurplusRow item={item} onClaim={claim} />,
    [claim],
  );

  // Safe area: padding mengikuti notch / gesture bar / sisi saat landscape.
  const rootStyle = useMemo(
    () => ({
      paddingTop: insets.top + 12,
      paddingLeft: Math.max(insets.left, layout.horizontalPadding),
      paddingRight: Math.max(insets.right, layout.horizontalPadding),
    }),
    [insets.top, insets.left, insets.right, layout.horizontalPadding],
  );
  const bottomPad = insets.bottom + 100; // ruang untuk tab bar

  const statusPanel = (
    <View>
      <Text style={styles.title} accessibilityRole="header">
        Tracking Kurir Real-Time
      </Text>
      <Text style={styles.subtitle}>
        Sumber data: {mode === "websocket" ? "WebSocket" : "simulasi (tanpa backend)"}
      </Text>

      <ConnectionBanner connection={connection} lastSyncAt={lastSyncAt} pendingCount={pendingCount} />

      {simulator && (
        <PressableScale
          style={styles.demoBtn}
          onPress={toggleNetwork}
          accessibilityRole="button"
          accessibilityLabel={networkUp ? "Putuskan koneksi simulasi" : "Sambungkan lagi koneksi simulasi"}
        >
          <Text style={styles.demoText}>
            {networkUp ? "Simulasi: putuskan koneksi" : "Simulasi: sambungkan lagi"}
          </Text>
        </PressableScale>
      )}

      <CourierMap items={items} courier={courier} height={layout.mapHeight} />

      <View style={styles.card}>
        <Text style={styles.cardTitle}>🛵 Kurir</Text>
        {waitingCourier ? (
          <CourierCardSkeleton />
        ) : (
          <Text style={styles.cardText}>
            {nearest
              ? `Donor terdekat: ${nearest.item.donorName} (${formatDistance(nearest.km)})`
              : courier
                ? "Tidak ada surplus tersedia."
                : "Menunggu posisi kurir…"}
          </Text>
        )}
      </View>
    </View>
  );

  const searchBox = (
    <View>
      <TextInput
        style={styles.input}
        placeholder="Cari makanan atau donor…"
        placeholderTextColor="#888"
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        accessibilityLabel="Cari makanan atau donor"
      />
      <Text style={styles.status} accessibilityLiveRegion="polite">
        {error ?? (loading ? "Mencari…" : `${results.length} hasil`)}
      </Text>
    </View>
  );

  const renderList = (header: ReactElement, style: object) => (
    <FlatList
      style={style}
      contentContainerStyle={{ paddingBottom: bottomPad }}
      data={initialLoading ? [] : results}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={initialLoading ? <SurplusListSkeleton /> : <Text style={styles.empty}>Tidak ada hasil.</Text>}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={7}
      removeClippedSubviews={Platform.OS === "android"}
    />
  );

  return (
    // KeyboardAvoidingView: kolom pencarian tidak tertutup keyboard.
    <KeyboardAvoidingView
      style={[styles.root, rootStyle]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {layout.twoPane ? (
        <View style={styles.panes}>
          <ScrollView
            style={styles.pane}
            contentContainerStyle={{ paddingBottom: bottomPad }}
            keyboardShouldPersistTaps="handled"
          >
            {statusPanel}
          </ScrollView>
          {renderList(searchBox, styles.pane)}
        </View>
      ) : (
        renderList(
          <View>
            {statusPanel}
            {searchBox}
          </View>,
          styles.flex,
        )
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#121212" },
  flex: { flex: 1 },
  panes: { flex: 1, flexDirection: "row", gap: 16 },
  pane: { flex: 1 },
  title: { color: "#fff", fontSize: 22, fontWeight: "bold", textAlign: "center" },
  subtitle: { color: "#aaa", fontSize: 13, textAlign: "center", marginBottom: 16 },
  demoBtn: {
    borderWidth: 1,
    borderColor: "#e8a33d",
    borderRadius: 8,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  demoText: { color: "#e8a33d", fontWeight: "bold" },
  card: {
    backgroundColor: "#1e1e1e",
    borderWidth: 1,
    borderColor: "#333",
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
  },
  cardTitle: { color: "#4da6ff", fontWeight: "bold", marginBottom: 4 },
  cardText: { color: "#fff", fontSize: 14 },
  input: {
    borderWidth: 1,
    borderColor: "#555",
    borderRadius: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    color: "#fff",
    backgroundColor: "#1a1a1a",
  },
  status: { color: "#888", fontSize: 12, marginTop: 6, marginBottom: 10 },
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
  rowInfo: { flex: 1 },
  rowTitle: { color: "#fff", fontSize: 14, fontWeight: "bold" },
  rowSub: { color: "#999", fontSize: 12, marginTop: 2 },
  claimBtn: {
    backgroundColor: "#28a745",
    borderRadius: 8,
    minHeight: 44,
    minWidth: 92,
    paddingHorizontal: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  claimBtnOff: { backgroundColor: "#444" },
  claimText: { color: "#fff", fontWeight: "bold", fontSize: 12 },
  empty: { color: "#888", textAlign: "center", marginTop: 20 },
});
