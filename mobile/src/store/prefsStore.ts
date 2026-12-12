import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Localization from "expo-localization";
import { create } from "zustand";
import { DEFAULT_LANGUAGE, isLanguage, type LanguageCode } from "@/constants";
import { userApi } from "@/services/endpoints";
import { tokenStorage } from "@/services/tokenStorage";
import type { RemoteSettings, ThemeMode } from "@/types";

// Non-sensitive preferences only; tokens live in SecureStore.
const KEY = "deen.prefs.v1";

interface PrefsState {
  language: LanguageCode;
  themeMode: ThemeMode;
  hydrated: boolean;
  hasChosenLanguage: boolean;
  syncError: boolean;
  hydrate: () => Promise<void>;
  setLanguage: (l: LanguageCode) => Promise<void>;
  setTheme: (m: ThemeMode) => Promise<void>;
  applyRemote: (s: RemoteSettings | null) => void;
}

const persist = (s: PrefsState) =>
  AsyncStorage.setItem(KEY, JSON.stringify({ language: s.language, themeMode: s.themeMode, hasChosenLanguage: s.hasChosenLanguage }));

export const usePrefsStore = create<PrefsState>((set, get) => {
  const sync = async (patch: Partial<RemoteSettings>) => {
    if (!tokenStorage.get()) return; // not signed in: language is sent with register/google instead
    try {
      await userApi.updateSettings({ ...patch, timezone: Localization.getCalendars()[0]?.timeZone ?? undefined });
      set({ syncError: false });
    } catch {
      set({ syncError: true });
    }
  };

  return {
    language: DEFAULT_LANGUAGE,
    themeMode: "SYSTEM",
    hydrated: false,
    hasChosenLanguage: false,
    syncError: false,

    hydrate: async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const p = JSON.parse(raw) as Partial<PrefsState>;
          set({
            language: isLanguage(p.language) ? p.language : DEFAULT_LANGUAGE,
            themeMode: p.themeMode === "LIGHT" || p.themeMode === "DARK" ? p.themeMode : "SYSTEM",
            hasChosenLanguage: p.hasChosenLanguage === true,
          });
        }
      } finally {
        set({ hydrated: true });
      }
    },

    setLanguage: async (language) => {
      set({ language, hasChosenLanguage: true });
      await persist(get());
      await sync({ language });
    },

    setTheme: async (themeMode) => {
      set({ themeMode });
      await persist(get());
      await sync({ theme: themeMode });
    },

    // Server values win after sign-in so preferences follow the account across devices.
    applyRemote: (s) => {
      if (!s) return;
      set({ language: isLanguage(s.language) ? s.language : get().language, themeMode: s.theme, hasChosenLanguage: true });
      void persist(get());
    },
  };
});
