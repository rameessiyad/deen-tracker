import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { AppText, Button, Card, Divider, ForwardIcon, Icon, LinkRow, Reveal, Screen } from "@/components";
import { useLogout } from "@/features/profile/useLogout";
import { PreferencesCard } from "@/features/settings/Preferences";
import { useI18n } from "@/hooks";
import { usePrayerStore } from "@/store/prayerStore";
import { spacing } from "@/theme";

export default function Settings() {
  const router = useRouter();
  const { t } = useI18n();
  const confirmLogout = useLogout();
  const location = usePrayerStore((s) => s.location);
  const settings = usePrayerStore((s) => s.settings);

  return (
    <Screen bottomInset={false} title={t("settings.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <Reveal style={{ gap: spacing.md }}>
          <AppText variant="label" color="textMuted">
            {t("settingsHub.prayerSection")}
          </AppText>
          <Card style={{ paddingVertical: spacing.xs }}>
            <LinkRow icon="location-outline" title={t("settingsHub.location")} value={location ? [location.city, location.country].filter(Boolean).join(", ") || t("location.unnamed") : t("location.none")} onPress={() => router.push("/(app)/location")} />
            <Divider />
            <LinkRow icon="time-outline" title={t("settingsHub.prayerTimes")} value={settings ? t(`prayerSettings.methods.${settings.method}`) : undefined} onPress={() => router.push("/(app)/prayer/settings")} />
            <Divider />
            <LinkRow icon="notifications-outline" title={t("settingsHub.notifications")} onPress={() => router.push("/(app)/notifications")} />
            <Divider />
            <LinkRow icon="alarm-outline" tone="gold" title={t("settingsHub.reminders")} onPress={() => router.push("/(app)/reminders")} />
          </Card>
        </Reveal>
        <Reveal delay={40}>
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
