import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, Switch, View } from "react-native";
import { AppText, Async, Banner, Button, Card, Divider, EmptyState, ForwardIcon, IconTile, Reveal, Screen } from "@/components";
import { useNotificationPermission } from "@/features/notifications/Sync";
import { buildPlan } from "@/features/notifications/plan";
import { recurrenceText, reminderTime } from "@/features/notifications/reminderText";
import { requestReschedule } from "@/features/notifications/scheduler";
import { useI18n, useResource, useTheme } from "@/hooks";
import { remindersApi } from "@/services/endpoints";
import { usePrayerStore } from "@/store/prayerStore";
import { spacing } from "@/theme";
import type { Reminder } from "@/types/prayer";
import { dateKeyIn } from "@/utils/zoned";
import * as Localization from "expo-localization";

const ICONS = { DHIKR: "radio-button-on", ADHKAR: "book", HABIT: "checkmark-done", CUSTOM: "alarm" } as const;

function NextUp({ reminders }: { reminders: Reminder[] }) {
  const { t, locale } = useI18n();
  const tz = usePrayerStore((s) => s.location?.timezone) ?? Localization.getCalendars()[0]?.timeZone ?? "UTC";
  const next = useMemo(() => {
    const now = Date.now();
    return buildPlan({ now, timezone: tz, today: dateKeyIn(now, tz), horizonDays: 8, days: [], city: null, prayerPrefs: [], reminders, cap: 1, t })[0];
  }, [reminders, tz, t]);
  return (
    <Card variant={next ? "glow" : "default"} style={{ gap: 2 }}>
      <AppText variant="caption" color="gold">
        {t("reminders.nextUp")}
      </AppText>
      {next ? (
        <>
          <AppText variant="heading" numberOfLines={1}>
            {next.title}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {new Intl.DateTimeFormat(locale, { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: tz }).format(next.at)}
          </AppText>
        </>
      ) : (
        <AppText color="textMuted">{t("reminders.nextNone")}</AppText>
      )}
    </Card>
  );
}

export default function RemindersScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const perm = useNotificationPermission();
  const res = useResource(() => remindersApi.list(), []);

  const toggle = (r: Reminder, enabled: boolean) => {
    res.setData((d) => ({ reminders: d.reminders.map((x) => (x.id === r.id ? { ...x, enabled } : x)) }));
    remindersApi
      .update(r.id, { enabled })
      .then(() => requestReschedule())
      .catch(() => res.reload());
  };
  const add = () => router.push("/(app)/reminders/edit");

  return (
    <Screen back title={t("reminders.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        {perm.state !== "granted" && perm.state !== "unknown" && (
          <View style={{ gap: spacing.sm }}>
            <Banner tone="info" message={t("notifications.permissionOffBody")} />
            <Button variant="secondary" icon="notifications-outline" label={t("notifications.allow")} onPress={() => void (perm.canAskAgain ? perm.request() : router.push("/(app)/notifications"))} />
          </View>
        )}
        <Async res={res}>
          {({ reminders }) =>
            reminders.length === 0 ? (
              <EmptyState icon="alarm-outline" title={t("reminders.emptyTitle")} body={t("reminders.emptyBody")} action={<Button icon="add" label={t("reminders.add")} onPress={add} />} />
            ) : (
              <View style={{ gap: spacing.lg }}>
                <NextUp reminders={reminders} />
                <Reveal>
                  <Card style={{ paddingVertical: spacing.xs }}>
                    {reminders.map((r, i) => (
                      <View key={r.id}>
                        {i > 0 && <Divider />}
                        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 68, opacity: r.enabled ? 1 : 0.6 }}>
                          <Pressable accessibilityRole="button" accessibilityLabel={`${r.title}, ${reminderTime(r, locale)}`} onPress={() => router.push({ pathname: "/(app)/reminders/edit", params: { id: r.id } })} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm }}>
                            <IconTile name={ICONS[r.type]} size={40} tone={r.type === "ADHKAR" ? "gold" : "primary"} />
                            <View style={{ flex: 1, gap: 1 }}>
                              <AppText variant="label" numberOfLines={1}>
                                {r.title}
                              </AppText>
                              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                                {reminderTime(r, locale)} · {recurrenceText(r, t)}
                              </AppText>
                            </View>
                            <ForwardIcon size={16} />
                          </Pressable>
                          <Switch value={r.enabled} onValueChange={(v) => toggle(r, v)} accessibilityLabel={`${t("reminders.enable")} ${r.title}`} trackColor={{ false: colors.track, true: colors.primary }} thumbColor={r.enabled ? colors.onPrimary : colors.surfaceRaised} />
                        </View>
                      </View>
                    ))}
                  </Card>
                </Reveal>
                <Button icon="add" label={t("reminders.add")} onPress={add} />
              </View>
            )
          }
        </Async>
      </View>
    </Screen>
  );
}
