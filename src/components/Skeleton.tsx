// src/components/Skeleton.tsx
// Deliverable P12 #3: Skeleton Loader (juga memenuhi Audit Check 2: Graceful Fallbacks).
import { memo, useEffect, type ReactNode } from "react";
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

/** Satu animasi denyut untuk SELURUH grup (bukan satu animasi per kotak) agar ringan. */
export function SkeletonGroup({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const pulse = useSharedValue(0.45);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
    return () => cancelAnimation(pulse); // Zero Memory Leak: hentikan animasi saat unmount
  }, [pulse]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.View
      accessible
      accessibilityLabel="Memuat data"
      accessibilityRole="progressbar"
      style={[style, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}

interface BlockProps {
  width?: DimensionValue;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

export const SkeletonBlock = memo(function SkeletonBlock({ width = "100%", height, radius = 6, style }: BlockProps) {
  return <View style={[{ width, height, borderRadius: radius, backgroundColor: "#2c2c2c" }, style]} />;
});

/** Bentuk sama dengan baris asli supaya layout tidak melompat saat data tiba. */
export const SurplusListSkeleton = memo(function SurplusListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <SkeletonGroup>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.row}>
          <View style={styles.info}>
            <SkeletonBlock width="60%" height={16} />
            <SkeletonBlock width="85%" height={12} style={styles.gap} />
          </View>
          <SkeletonBlock width={92} height={44} radius={8} />
        </View>
      ))}
    </SkeletonGroup>
  );
});

export const CourierCardSkeleton = memo(function CourierCardSkeleton() {
  return (
    <SkeletonGroup>
      <SkeletonBlock width="30%" height={14} />
      <SkeletonBlock width="80%" height={16} style={styles.gap} />
    </SkeletonGroup>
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
  gap: { marginTop: 8 },
});
