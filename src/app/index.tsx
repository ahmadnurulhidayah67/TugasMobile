// src/app/index.tsx
import { StyleSheet, View } from "react-native";
import { FoodRescueMap } from "../screens/FoodRescueMap";

export default function Page() {
  return (
    <View style={styles.container}>
      <FoodRescueMap />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
