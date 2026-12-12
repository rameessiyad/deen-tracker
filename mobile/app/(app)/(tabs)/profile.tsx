import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { AppText, Banner, Button, Card, Divider, Reveal, Screen } from "@/components";
import { useLogout } from "@/features/profile/useLogout";
import { PreferencesCard } from "@/features/settings/Preferences";
import { useI18n, useTheme } from "@/hooks";
import { useAuthStore } from "@/store/authStore";
import { radius, spacing } from "@/theme";
import { formatDate, formatPhone } from "@/utils/format";

function Row({ label, value, ltr }: { label: string; value: string | null; ltr?: boolean }) {
  const { t } = useI18n();
  return (
    <View style={{ gap: 2, paddingVertical: spacing.md }}>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText ltr={ltr && !!value} color={value ? "text" : "textMuted"}>
        {value ?? t("common.notProvided")}
      </AppText>
    </View>
  );
}

export default function Profile() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const confirmLogout = useLogout();

  const load = useCallback(() => {
    setLoading(true);
    setFailed(false);
    useAuthStore
      .getState()
      .refreshUser()
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);
  useFocusEffect(load);

  return (
    <Screen bottomInset={false} title={t("profile.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        {failed && (
          <View style={{ gap: spacing.sm }}>
            <Banner message={t("profile.loadError")} />
            <Button variant="secondary" label={t("common.retry")} onPress={load} />
          </View>
        )}

        {!user ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            <Reveal style={{ alignItems: "center", gap: spacing.sm }}>
              <View style={{ width: 84, height: 84, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.gold }}>
                <AppText variant="title" color="primary">
                  {Array.from(user.fullName.trim())[0]?.toUpperCase()}
                </AppText>
              </View>
              <AppText variant="heading" center>
                {user.fullName}
              </AppText>
              <AppText variant="caption" color="textMuted">
                {t("profile.memberSince", { date: formatDate(user.createdAt, locale) })}
              </AppText>
              {loading && <ActivityIndicator size="small" color={colors.primary} />}
            </Reveal>

            <Reveal delay={80}>
              <Card style={{ paddingVertical: spacing.xs }}>
                <Row label={t("profile.mobile")} value={formatPhone(user.countryCode, user.mobileNumber)} ltr />
                <Divider />
                <Row label={t("profile.email")} value={user.email} ltr />
                <Divider />
                <Row label={t("profile.provider")} value={t(`profile.providers.${user.authProvider}`)} />
              </Card>
            </Reveal>

            <Button variant="secondary" icon="create-outline" label={t("profile.edit")} onPress={() => router.push("/(app)/edit-profile")} />
            <PreferencesCard />
            <Button variant="danger" icon="log-out-outline" label={t("settings.logout")} onPress={confirmLogout} />
          </>
        )}
      </View>
    </Screen>
  );
}
