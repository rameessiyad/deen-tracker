import type { ExpoConfig } from "expo/config";

// App name is configurable globally via APP_NAME (and EXPO_PUBLIC_APP_NAME for in-app branding).
const appName = process.env.APP_NAME ?? process.env.EXPO_PUBLIC_APP_NAME ?? "Deen Tracker";

// Cloud/EAS builds don't see the git-ignored .env, so the API URL must come from the EAS environment.
// Fail fast instead of shipping an APK that silently points at localhost.
if (process.env.EAS_BUILD_PROFILE && !process.env.EXPO_PUBLIC_API_URL) {
  throw new Error(
    "EXPO_PUBLIC_API_URL is not set for this EAS build. Run: eas env:create --name EXPO_PUBLIC_API_URL --value https://<your-api-host>/api/v1 --environment preview --visibility plaintext",
  );
}

const SPLASH_BG = "#063D2F"; // deep emerald; keep in sync with app/index.tsx

const config: ExpoConfig = {
  name: appName,
  slug: "deen-tracker",
  scheme: "deentracker",
  version: "1.0.0",
  runtimeVersion: { policy: "appVersion" },
  extra: { eas: { projectId: "8fbd1901-7cfa-4d56-b7a6-59e2ee5233d9" } },
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  ios: { supportsTablet: true, bundleIdentifier: "com.deentracker.app" },
  android: {
    package: "com.deentracker.app",
    versionCode: 1, // bump for every build uploaded to the Play Store
    blockedPermissions: [
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.RECORD_AUDIO",
    ],
    // Location is only read on demand (one fixed fix when the user taps "Detect"), never in the background.
    // SCHEDULE_EXACT_ALARM lets prayer alerts fire on the minute; the user can revoke it in system settings.
    permissions: ["android.permission.SCHEDULE_EXACT_ALARM", "android.permission.POST_NOTIFICATIONS"],
    adaptiveIcon: {
      backgroundColor: "#0B6B52",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
  },
  plugins: [
    [
      "expo-splash-screen",
      { image: "./assets/splash-icon.png", imageWidth: 200, resizeMode: "contain", backgroundColor: SPLASH_BG },
    ],
    "expo-router", "expo-secure-store", "expo-localization", "expo-web-browser",
    ["expo-location", { locationWhenInUsePermission: "Deen Tracker uses your location once to work out accurate prayer times for where you are." }],
    ["expo-notifications", { icon: "./assets/android-icon-monochrome.png", color: "#0B7358" }],
  ],
};

export default config;
