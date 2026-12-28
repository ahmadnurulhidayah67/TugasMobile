// Setup tes: mock modul native yang tidak tersedia di lingkungan Node.
import { setUpTests } from "react-native-reanimated";

setUpTests();

jest.mock("react-native-safe-area-context", () =>
  require("react-native-safe-area-context/jest/mock").default,
);

// react-native-maps butuh modul native: ganti dengan komponen sederhana
// yang menampilkan props-nya agar bisa diperiksa di tes.
jest.mock("react-native-maps", () => {
  const React = require("react");
  const { View, Text } = require("react-native");
  const MapView = ({ children }: { children?: React.ReactNode }) =>
    React.createElement(View, { testID: "map-view" }, children);
  const Marker = ({ title, pinColor }: { title?: string; pinColor?: string }) =>
    React.createElement(Text, { testID: `marker-${pinColor}` }, title);
  return { __esModule: true, default: MapView, Marker };
});
