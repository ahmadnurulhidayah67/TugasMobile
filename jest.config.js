module.exports = {
  preset: "jest-expo",
  // Reanimated 4 berjalan di JS saat tes (tanpa modul native).
  resolver: "react-native-reanimated/jest/resolver",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  testMatch: ["<rootDir>/__tests__/**/*.test.{ts,tsx}"],
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.types.ts",
    "!src/types/**",
  ],
};
