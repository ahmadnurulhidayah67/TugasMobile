// src/app/index.tsx
import { StyleSheet, View } from "react-native";
import { RedistributionMapDemoScreen } from "../screens/StorageDemoScreen";

export default function IndexPage() {
  return (
    <View style={styles.container}>
      <RedistributionMapDemoScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
});
