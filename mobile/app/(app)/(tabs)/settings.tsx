import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { AppText, Button, Card, ForwardIcon, Icon, Reveal, Screen } from "@/components";
import { useLogout } from "@/features/profile/useLogout";
import { PreferencesCard } from "@/features/settings/Preferences";
import { useI18n } from "@/hooks";
import { spacing } from "@/theme";

export default function Settings() {
  const router = useRouter();
  const { t } = useI18n();
  const confirmLogout = useLogout();

  return (
    <Screen bottomInset={false} title={t("settings.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <Reveal>
          <PreferencesCard />
        </Reveal>
        <Reveal delay={80} style={{ gap: spacing.md }}>
          <AppText variant="label" color="textMuted">
            {t("settings.account")}
          </AppText>
          <Card style={{ padding: 0 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/(app)/edit-profile")}
              style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg }}
            >
              <Icon name="person-circle-outline" size={24} color="primary" />
              <AppText style={{ flex: 1 }}>{t("settings.profile")}</AppText>
              <ForwardIcon />
            </Pressable>
          </Card>
          <Button variant="danger" icon="log-out-outline" label={t("settings.logout")} onPress={confirmLogout} />
        </Reveal>
      </View>
    </Screen>
  );
}
