// src/screens/RealtimeCourierScreen.tsx
// P11 + P12 + refactor P13: layar hanya merangkai komponen. Setiap bagian berlangganan
// state-nya sendiri (selector presisi), sehingga event kurir tidak merender ulang daftar.
import { useCallback, useMemo, type ReactElement } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ConnectionStatus } from "../components/ConnectionStatus";
import { CourierPanel } from "../components/CourierPanel";
import { SearchBox } from "../components/SearchBox";
import { SimulationToggle } from "../components/SimulationToggle";
import { SurplusListSkeleton } from "../components/Skeleton";
import { SurplusRow } from "../components/SurplusRow";
import { useRealtimeSync } from "../hooks/useRealtimeSync";
import { useResponsiveLayout } from "../hooks/useResponsiveLayout";
import { useSurplusSearch } from "../hooks/useSurplusSearch";
import { selectIsInitialLoading } from "../store/selectors";
import { useFoodStore } from "../store/useFoodStore";
import type { SurplusItem } from "../types/realtime";

const keyExtractor = (item: SurplusItem) => item.id;

export function RealtimeCourierScreen() {
  const { claim, mode, simulator } = useRealtimeSync();
  const { query, setQuery, results, loading, error } = useSurplusSearch();
  const layout = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  // Boolean: layar hanya render ulang saat nilainya berbalik (sekali), bukan tiap event.
  const initialLoading = useFoodStore(selectIsInitialLoading);

  const renderItem = useCallback(
    ({ item }: { item: SurplusItem }) => <SurplusRow item={item} onClaim={claim} />,
    [claim],
  );

  const rootStyle = useMemo(
    () => [
      styles.root,
      {
        paddingTop: insets.top + 12,
        paddingLeft: Math.max(insets.left, layout.horizontalPadding),
        paddingRight: Math.max(insets.right, layout.horizontalPadding),
      },
    ],
    [insets.top, insets.left, insets.right, layout.horizontalPadding],
  );
  const contentStyle = useMemo(() => ({ paddingBottom: insets.bottom + 100 }), [insets.bottom]);

  const statusText = error ?? (loading ? "Mencari…" : `${results.length} hasil`);

  const statusPanel = (
    <View>
      <Text style={styles.title} accessibilityRole="header">
        Tracking Kurir Real-Time
      </Text>
      <Text style={styles.subtitle}>
        Sumber data: {mode === "websocket" ? "WebSocket" : "simulasi (tanpa backend)"}
      </Text>
      <ConnectionStatus />
      {simulator && <SimulationToggle simulator={simulator} />}
      <CourierPanel mapHeight={layout.mapHeight} />
    </View>
  );

  const searchBox = <SearchBox query={query} onChangeQuery={setQuery} statusText={statusText} />;

  const renderList = (header: ReactElement, style: object) => (
    <FlatList
      style={style}
      contentContainerStyle={contentStyle}
      data={initialLoading ? [] : results}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={
        initialLoading ? <SurplusListSkeleton /> : <Text style={styles.empty}>Tidak ada hasil.</Text>
      }
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={7}
      removeClippedSubviews={Platform.OS === "android"}
    />
  );

  return (
    <KeyboardAvoidingView style={rootStyle} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {layout.twoPane ? (
        <View style={styles.panes}>
          <ScrollView style={styles.pane} contentContainerStyle={contentStyle} keyboardShouldPersistTaps="handled">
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
  empty: { color: "#888", textAlign: "center", marginTop: 20 },
});
