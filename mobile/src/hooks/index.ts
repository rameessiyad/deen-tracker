import { useCallback, useMemo } from "react";
import { useColorScheme } from "react-native";
import { getLanguageMeta, translate } from "@/i18n";
import { usePrefsStore } from "@/store/prefsStore";
import { useReducedMotion } from "react-native-reanimated";
import { getGlow, getShadows, palettes, type ThemeScheme } from "@/theme";

export function useI18n() {
  const language = usePrefsStore((s) => s.language);
  const meta = getLanguageMeta(language);
  const t = useCallback((key: string, params?: Record<string, string | number>) => translate(language, key, params), [language]);
  return { t, language, locale: meta.locale, rtl: meta.rtl };
}

export function useTheme() {
  const system = useColorScheme();
  const mode = usePrefsStore((s) => s.themeMode);
  const scheme: ThemeScheme = mode === "SYSTEM" ? (system === "dark" ? "dark" : "light") : mode === "DARK" ? "dark" : "light";
  return useMemo(() => ({ scheme, isDark: scheme === "dark", colors: palettes[scheme], shadows: getShadows(scheme), glow: getGlow(scheme, "medium"), glowSoft: getGlow(scheme, "soft") }), [scheme]);
}

export { useResource } from "./useResource";
export { useSelectedDate, useToday } from "./useSelectedDate";
export { useSavedFlash } from "./useSavedFlash";
export { usePaged } from "./usePaged";
export { useQueuedSave } from "./useQueuedSave";

/** `reduced` follows the OS "reduce motion" setting; animated components skip movement when it is on. */
export function useMotion() {
  return { reduced: useReducedMotion() };
}
