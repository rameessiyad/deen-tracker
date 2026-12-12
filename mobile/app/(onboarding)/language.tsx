import { useRouter } from "expo-router";
import { View } from "react-native";
import { AppText, Button, Card, Reveal, Screen } from "@/components";
import { useI18n } from "@/hooks";
import { LanguageList } from "@/features/settings/Preferences";
import { usePrefsStore } from "@/store/prefsStore";
import { spacing } from "@/theme";

export default function LanguageScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { language, setLanguage } = usePrefsStore();

  return (
    <Screen>
      <View style={{ gap: spacing.lg, paddingTop: spacing.xl }}>
        <Reveal>
          <AppText variant="title">{t("language.title")}</AppText>
          <AppText color="textMuted">{t("language.subtitle")}</AppText>
        </Reveal>
        <Reveal delay={80}>
          <Card>
            {/* Selecting applies the language (and RTL for Arabic/Urdu) immediately. */}
            <LanguageList value={language} onSelect={(l) => void setLanguage(l)} />
          </Card>
        </Reveal>
        <Reveal delay={160}>
          <Card style={{ gap: spacing.xs }}>
            <AppText variant="caption" color="gold" style={{ fontWeight: "600" }}>
              {t("language.preview")}
            </AppText>
            <AppText variant="heading">{t("welcome.title")}</AppText>
            <AppText color="textMuted">{t("welcome.intro")}</AppText>
          </Card>
        </Reveal>
        <Button label={t("common.continue")} onPress={() => router.push("/(onboarding)/welcome")} />
      </View>
    </Screen>
  );
}
