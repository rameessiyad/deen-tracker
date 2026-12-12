import Constants from "expo-constants";

export const BRAND = {
  // Temporary placeholder; change via EXPO_PUBLIC_APP_NAME / APP_NAME only.
  appName: process.env.EXPO_PUBLIC_APP_NAME ?? "Deen Tracker",
};

export const LANGUAGES = [
  { code: "en", nativeName: "English", rtl: false, locale: "en" },
  { code: "ml", nativeName: "മലയാളം", rtl: false, locale: "ml-IN" },
  { code: "ar", nativeName: "العربية", rtl: true, locale: "ar" },
  { code: "hi", nativeName: "हिन्दी", rtl: false, locale: "hi-IN" },
  { code: "ur", nativeName: "اردو", rtl: true, locale: "ur-PK" },
] as const;
export type LanguageCode = (typeof LANGUAGES)[number]["code"];
export const DEFAULT_LANGUAGE: LanguageCode = "en";
export const isLanguage = (v: unknown): v is LanguageCode => LANGUAGES.some((l) => l.code === v);

export const DEFAULT_COUNTRY = "IN";

/** Explicit env URL, otherwise the Expo dev machine's LAN address on the backend port. */
export function getApiBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return `http://${host ?? "localhost"}:4000/api/v1`;
}

export const GOOGLE_CLIENT_IDS = {
  web: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? "",
  ios: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? "",
  android: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? "",
};
