import type { ExpoConfig } from "expo/config";

// App name is configurable globally via APP_NAME (and EXPO_PUBLIC_APP_NAME for in-app branding).
const appName = process.env.APP_NAME ?? process.env.EXPO_PUBLIC_APP_NAME ?? "Deen Tracker";

const config: ExpoConfig = {
  name: appName,
  slug: "deen-tracker",
  scheme: "deentracker",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  ios: { supportsTablet: true, bundleIdentifier: "com.deentracker.app" },
  android: {
    package: "com.deentracker.app",
    adaptiveIcon: {
      backgroundColor: "#0F7B5F",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
  },
  plugins: ["expo-router", "expo-secure-store", "expo-localization", "expo-web-browser"],
};

export default config;
