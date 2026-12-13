import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Linking, Platform, View } from "react-native";
import { AppText, Async, Banner, Button, Card, Chip, Divider, Icon, LinkRow, Reveal, Screen, SectionTitle, ToggleRow } from "@/components";
import { useNotificationPermission } from "@/features/notifications/Sync";
import { ensureChannels, requestReschedule } from "@/features/notifications/scheduler";
import { useI18n, useResource, useTheme } from "@/hooks";
import { notificationsApi } from "@/services/endpoints";
import { usePrayerStore } from "@/store/prayerStore";
import { radius, spacing } from "@/theme";
import type { PrayerNotifSetting } from "@/types/prayer";
import { formatNumber } from "@/utils/format";
import { formatClock } from "@/utils/zoned";

const BEFORE_OPTIONS = [null, 5, 10, 15, 30, 45, 60];

function PermissionCard() {
  const { t } = useI18n();
  const { state, canAskAgain, request } = useNotificationPermission();
  const [busy, setBusy] = useState(false);
  if (state === "unknown") return null;
  const on = state === "granted";
  return (
    <Reveal>
      <Card variant={on ? "glow" : "default"} style={{ gap: spacing.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <Icon name={on ? "notifications" : "notifications-off-outline"} size={26} color={on ? "primary" : "textMuted"} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="heading">{t(on ? "notifications.permissionOn" : "notifications.permissionOff")}</AppText>
            <AppText variant="caption" color="textMuted">
              {t(on ? "notifications.permissionOnBody" : state === "denied" && !canAskAgain ? "notifications.permissionBlocked" : "notifications.permissionOffBody")}
            </AppText>
          </View>
        </View>
        {!on && (state === "denied" && !canAskAgain ? (
          <Button icon="settings-outline" label={t("notifications.openSettings")} onPress={() => void Linking.openSettings()} />
        ) : (
          <Button icon="notifications-outline" label={t("notifications.allow")} loading={busy} onPress={() => { setBusy(true); void request().finally(() => setBusy(false)); }} />
        ))}
        {on && Platform.OS === "android" && (
          <LinkRow icon="alarm-outline" tone="gold" title={t("notifications.exactTitle")} value={t("notifications.exactBody")} onPress={() => void Linking.openSettings()} />
        )}
      </Card>
    </Reveal>
  );
}

function PrayerPref({ pref, time, onChange }: { pref: PrayerNotifSetting; time?: string; onChange: (patch: Partial<PrayerNotifSetting>) => void }) {
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const name = t(`salah.prayers.${pref.prayer}`);
  return (
    <Card style={{ gap: spacing.xs }}>
      <ToggleRow label={name} hint={time ? formatClock(time, locale) : undefined} value={pref.enabled} onChange={(v) => onChange({ enabled: v })} />
      {pref.enabled && (
        <View style={{ gap: spacing.sm }}>
          <Divider />
          <ToggleRow label={t("notifications.atTime")} value={pref.atPrayerTime} onChange={(v) => onChange({ atPrayerTime: v })} />
          <AppText variant="label">{t("notifications.before")}</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            {BEFORE_OPTIONS.map((m) => (
              <Chip key={String(m)} label={m === null ? t("notifications.beforeOff") : t("pcommon.minutesShort", { n: formatNumber(m, locale) })} selected={pref.minutesBefore === m} onPress={() => onChange({ minutesBefore: m })} />
            ))}
          </View>
          <Divider />
          <ToggleRow label={t("notifications.sound")} hint={t(pref.sound === "DEFAULT" ? "notifications.soundOn" : "notifications.soundOff")} value={pref.sound === "DEFAULT"} onChange={(v) => onChange({ sound: v ? "DEFAULT" : "SILENT" })} />
          {/* Preview of what will arrive */}
          <View style={{ backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md, flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
            <Icon name="notifications" size={18} color="primary" />
            <View style={{ flex: 1 }}>
              <AppText variant="label">{pref.atPrayerTime || !pref.minutesBefore ? t("notif.prayerNow", { prayer: name }) : t("notif.prayerSoon", { prayer: name, minutes: formatNumber(pref.minutesBefore, locale) })}</AppText>
              <AppText variant="caption" color="textMuted">{t("notif.prayerNowBody")}</AppText>
            </View>
          </View>
        </View>
      )}
    </Card>
  );
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const location = usePrayerStore((s) => s.location);
  const today = usePrayerStore((s) => s.days.find((d) => d.date === s.days[1]?.date)?.times);
  const res = useResource(() => notificationsApi.prayers(), []);
  const [error, setError] = useState(false);
  const [testSent, setTestSent] = useState(false);

  const change = useCallback(
    (prayer: PrayerNotifSetting["prayer"], patch: Partial<PrayerNotifSetting>) => {
      setError(false);
      res.setData((list) => list.map((p) => (p.prayer === prayer ? { ...p, ...patch } : p)));
      const { prayer: _p, ...body } = patch;
      notificationsApi
        .updatePrayer(prayer, body)
        .then(() => requestReschedule())
        .catch(() => {
          setError(true);
          res.reload();
        });
    },
    [res],
  );

  const sendTest = async () => {
    await ensureChannels();
    await Notifications.scheduleNotificationAsync({
      content: { title: t("notif.test"), body: t("notif.testBody") },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: "reminders" },
    });
    setTestSent(true);
  };

  return (
    <Screen back title={t("notifications.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <PermissionCard />
        {!location && (
          <Banner tone="info" message={t("notifications.needLocation")} />
        )}
        {!location && <Button variant="secondary" icon="location-outline" label={t("notifications.setLocation")} onPress={() => router.push("/(app)/location")} />}

        <View style={{ gap: spacing.sm }}>
          <SectionTitle title={t("notifications.prayerSection")} />
          <AppText variant="caption" color="textMuted">
            {t("notifications.prayerSectionHint")}
          </AppText>
          {error && <Banner message={t("errors.generic")} />}
          <Async res={res}>
            {(list) => (
              <View style={{ gap: spacing.md }}>
                {list.map((p) => (
                  <PrayerPref key={p.prayer} pref={p} time={today?.[p.prayer].local} onChange={(patch) => change(p.prayer, patch)} />
                ))}
              </View>
            )}
          </Async>
        </View>

        <Card style={{ paddingVertical: spacing.xs }}>
          <LinkRow icon="alarm-outline" title={t("notifications.openReminders")} onPress={() => router.push("/(app)/reminders")} />
        </Card>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="caption" color="textMuted">
            {t("notifications.scheduleNote")}
          </AppText>
          <Button variant="outline" icon="paper-plane-outline" label={t("notifications.sendTest")} onPress={() => void sendTest()} />
          {testSent && <Banner tone="success" message={t("notifications.testSent")} />}
        </View>
      </View>
    </Screen>
  );
}
