// src/components/ConnectionBanner.tsx  (diperbarui di P12: transisi + indikator denyut)
import { memo, useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  LinearTransition,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import type { ConnectionState } from "../types/realtime";

interface Props {
  connection: ConnectionState;
  lastSyncAt: number | null;
  pendingCount: number;
}

const formatTime = (ms: number) =>
  new Date(ms).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

/** Titik berdenyut hanya saat online (tanda "live"); berhenti total saat tidak. */
const PulseDot = memo(function PulseDot({ active, color }: { active: boolean; color: string }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (active) {
      progress.value = withRepeat(
        withTiming(1, { duration: 1200, easing: Easing.out(Easing.ease) }),
        -1,
        false,
      );
    } else {
      cancelAnimation(progress);
      progress.value = 0;
    }
    return () => cancelAnimation(progress);
  }, [active, progress]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: active ? 0.6 * (1 - progress.value) : 0,
    transform: [{ scale: 1 + progress.value * 1.8 }],
  }));

  return (
    <View style={styles.dotWrap}>
      <Animated.View style={[styles.ring, { backgroundColor: color }, ringStyle]} />
      <View style={[styles.dot, { backgroundColor: color }]} />
    </View>
  );
});

function ConnectionBannerBase({ connection, lastSyncAt, pendingCount }: Props) {
  const lastSync = lastSyncAt ? `Data terakhir: ${formatTime(lastSyncAt)}` : "Belum ada sinkronisasi";

  let tone = styles.online;
  let dotColor = "#28a745";
  let title = "Terhubung · data real-time";
  let detail: string | null = null;

  if (connection === "connecting") {
    tone = styles.warn;
    dotColor = "#e8a33d";
    title = "Menyambungkan…";
  } else if (connection === "reconnecting") {
    tone = styles.warn;
    dotColor = "#e8a33d";
    title = "Koneksi terputus, mencoba lagi…";
    detail = `Menampilkan data tersimpan. ${lastSync}`;
  } else if (connection === "offline") {
    tone = styles.off;
    dotColor = "#888";
    title = "Offline";
    detail = `Menampilkan data tersimpan. ${lastSync}`;
  }

  if (pendingCount > 0) {
    const pending = `${pendingCount} klaim menunggu sinkronisasi`;
    detail = detail ? `${detail} · ${pending}` : pending;
  }

  return (
    <Animated.View
      layout={LinearTransition.duration(200)}
      style={[styles.box, tone]}
      // accessible: judul + detail dibaca pembaca layar sebagai SATU pengumuman.
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      {/* key=connection: konten di-mount ulang dan memudar masuk setiap status berganti */}
      <Animated.View key={connection} entering={FadeIn.duration(220)} style={styles.content}>
        <PulseDot active={connection === "online"} color={dotColor} />
        <View style={styles.texts}>
          <Text style={styles.title}>{title}</Text>
          {detail ? <Text style={styles.detail}>{detail}</Text> : null}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

export const ConnectionBanner = memo(ConnectionBannerBase);

const styles = StyleSheet.create({
  box: { borderRadius: 8, padding: 12, marginBottom: 12 },
  content: { flexDirection: "row", alignItems: "center", gap: 12 },
  texts: { flex: 1 },
  online: { backgroundColor: "#14301f", borderWidth: 1, borderColor: "#28a745" },
  warn: { backgroundColor: "#3a2c0a", borderWidth: 1, borderColor: "#e8a33d" },
  off: { backgroundColor: "#2a2a2a", borderWidth: 1, borderColor: "#666" },
  title: { color: "#fff", fontWeight: "bold", fontSize: 14 },
  detail: { color: "#ccc", fontSize: 12, marginTop: 3 },
  dotWrap: { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  dot: { width: 10, height: 10, borderRadius: 5 },
  ring: { position: "absolute", width: 10, height: 10, borderRadius: 5 },
});
