import { Pressable, View } from "react-native";
import { AppText, Banner, Card, Divider, Icon } from "@/components";
import { LANGUAGES, type LanguageCode } from "@/constants";
import { useI18n, useTheme } from "@/hooks";
import { usePrefsStore } from "@/store/prefsStore";
import { radius, spacing } from "@/theme";
import type { ThemeMode } from "@/types";

/** Selectable list of languages in their native scripts. Shared by onboarding, profile and settings. */
export function LanguageList({ value, onSelect }: { value: LanguageCode; onSelect: (l: LanguageCode) => void }) {
  const { colors } = useTheme();
  return (
    <View>
      {LANGUAGES.map((l, i) => (
        <View key={l.code}>
          {i > 0 && <Divider />}
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected: value === l.code }}
            onPress={() => onSelect(l.code)}
            style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md }}
          >
            {/* Native names render in their own writing direction, independent of the active language. */}
            <AppText variant="heading" style={{ flex: 1, writingDirection: l.rtl ? "rtl" : "ltr" }}>
              {l.nativeName}
            </AppText>
            <Icon name={value === l.code ? "radio-button-on" : "radio-button-off"} size={22} color={value === l.code ? colors.primary : colors.textMuted} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const THEMES: { mode: ThemeMode; icon: "phone-portrait-outline" | "sunny-outline" | "moon-outline" }[] = [
  { mode: "SYSTEM", icon: "phone-portrait-outline" },
  { mode: "LIGHT", icon: "sunny-outline" },
  { mode: "DARK", icon: "moon-outline" },
];

export function ThemeSelector({ value, onSelect }: { value: ThemeMode; onSelect: (m: ThemeMode) => void }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: "row", gap: spacing.sm }}>
      {THEMES.map(({ mode, icon }) => {
        const selected = value === mode;
        return (
          <Pressable
            key={mode}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onSelect(mode)}
            style={{
              flex: 1,
              alignItems: "center",
              gap: spacing.xs,
              paddingVertical: spacing.md,
              borderRadius: radius.md,
              borderWidth: 1.5,
              borderColor: selected ? colors.primary : colors.border,
              backgroundColor: selected ? colors.primarySoft : "transparent",
            }}
          >
            <Icon name={icon} size={22} color={selected ? colors.primary : colors.textMuted} />
            <AppText variant="caption" color={selected ? "primary" : "textMuted"} style={{ fontWeight: "600" }}>
              {t(`settings.themes.${mode}`)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Language + theme controls that persist locally and sync to the account. */
export function PreferencesCard() {
  const { t } = useI18n();
  const { language, themeMode, syncError, setLanguage, setTheme } = usePrefsStore();
  return (
    <View style={{ gap: spacing.md }}>
      <Card style={{ gap: spacing.sm }}>
        <AppText variant="label" color="textMuted">
          {t("settings.language")}
        </AppText>
        <LanguageList value={language} onSelect={(l) => void setLanguage(l)} />
      </Card>
      <Card style={{ gap: spacing.md }}>
        <AppText variant="label" color="textMuted">
          {t("settings.theme")}
        </AppText>
        <ThemeSelector value={themeMode} onSelect={(m) => void setTheme(m)} />
      </Card>
      {syncError && <Banner tone="info" message={t("settings.syncFailed")} />}
    </View>
  );
}
