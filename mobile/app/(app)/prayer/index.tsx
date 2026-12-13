import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { AppText, Async, Card, DateNavigator, Divider, ForwardIcon, Icon, LinkRow, PressScale, ProgressBar, Reveal, Screen } from "@/components";
import { usePrayerClock } from "@/features/prayer/hooks";
import { PrayerSetupCard, useCountdownText } from "@/features/prayer/PrayerCard";
import { useI18n, useResource, useTheme } from "@/hooks";
import { prayerApi } from "@/services/endpoints";
import { usePrayerStore } from "@/store/prayerStore";
import { spacing } from "@/theme";
import { OBLIGATORY } from "@/types/prayer";
import { addDays, formatDateKey } from "@/utils/date";
import { formatClock } from "@/utils/zoned";

function Hero() {
  const { t, locale } = useI18n();
  const clock = usePrayerClock();
  const countdown = useCountdownText(clock.msToNext);
  const { next } = clock;
  return (
    <Card variant="glow" style={{ gap: spacing.md }}>
      <AppText variant="caption" color="gold">
        {t("prayerTimes.next")}
      </AppText>
      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <AppText variant="display" color="primary" numberOfLines={1}>
            {next ? t(`salah.prayers.${next.prayer}`) : "–"}
          </AppText>
          <AppText variant="heading" color="textMuted">
            {next ? formatClock(next.local, locale) : ""}
          </AppText>
        </View>
        <AppText variant="title" ltr style={{ fontVariant: ["tabular-nums"] }}>
          {next ? countdown : "–"}
        </AppText>
      </View>
      <ProgressBar value={clock.progress} height={6} />
    </Card>
  );
}

export default function PrayerTimesScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const { location, settings, version } = usePrayerStore();
  const clock = usePrayerClock();
  const [offset, setOffset] = useState(0);
  const date = addDays(clock.today, offset);
  const res = useResource(() => prayerApi.day(date), [date, version]);
  const isToday = offset === 0;

  return (
    <Screen back title={t("prayerTimes.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        {!location ? (
          <PrayerSetupCard />
        ) : (
          <>
            <PressScale label={t("location.title")} onPress={() => router.push("/(app)/location")}>
              <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md }}>
                <Icon name="location" size={22} color="primary" />
                <View style={{ flex: 1 }}>
                  <AppText variant="label" numberOfLines={1}>
                    {[location.city, location.country].filter(Boolean).join(", ") || t("location.unnamed")}
                  </AppText>
                  <AppText variant="caption" color="textMuted" numberOfLines={1} ltr>
                    {location.timezone}
                  </AppText>
                </View>
                <AppText variant="label" color="primary">
                  {t("pcommon.change")}
                </AppText>
              </Card>
            </PressScale>

            <DateNavigator date={date} today={clock.today} allowFuture onPrev={() => setOffset((o) => o - 1)} onNext={() => setOffset((o) => o + 1)} onToday={() => setOffset(0)} />

            {isToday && <Hero />}

            <Async res={res}>
              {(data) => (
                <Reveal>
                  <Card style={{ paddingVertical: spacing.xs }}>
                    <AppText variant="caption" color="textMuted" style={{ paddingTop: spacing.sm }}>
                      {formatDateKey(date, locale, "full")}
                    </AppText>
                    {OBLIGATORY.map((p, i) => {
                      const active = isToday && clock.next?.prayer === p && clock.next.date === date;
                      return (
                        <View key={p}>
                          {i > 0 && <Divider />}
                          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 56, paddingHorizontal: active ? spacing.sm : 0, marginHorizontal: active ? -spacing.sm : 0, borderRadius: 12, backgroundColor: active ? colors.primarySoft : "transparent" }}>
                            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: active ? colors.primary : colors.border }} />
                            <AppText variant="heading" color={active ? "primary" : "text"} style={{ flex: 1 }}>
                              {t(`salah.prayers.${p}`)}
                            </AppText>
                            <AppText variant="heading" color={active ? "primary" : "text"}>
                              {formatClock(data.times[p].local, locale)}
                            </AppText>
                          </View>
                        </View>
                      );
                    })}
                    <Divider />
                    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 52 }}>
                      <Icon name="sunny-outline" size={18} color="gold" />
                      <View style={{ flex: 1 }}>
                        <AppText variant="label" color="textMuted">
                          {t("prayerTimes.sunrise")}
                        </AppText>
                        <AppText variant="caption" color="textMuted">
                          {t("prayerTimes.sunriseNote")}
                        </AppText>
                      </View>
                      <AppText variant="label" color="textMuted">
                        {formatClock(data.times.SUNRISE.local, locale)}
                      </AppText>
                    </View>
                  </Card>
                </Reveal>
              )}
            </Async>

            <Card style={{ paddingVertical: spacing.xs }}>
              <LinkRow icon="calculator-outline" title={t("prayerTimes.calcMethod")} value={settings ? t(`prayerSettings.methods.${settings.method}`) : undefined} onPress={() => router.push("/(app)/prayer/settings")} />
              <Divider />
              <LinkRow icon="moon-outline" tone="gold" title={t("prayerTimes.asrMethod")} value={settings ? t(`prayerSettings.madhabs.${settings.madhab}`) : undefined} onPress={() => router.push("/(app)/prayer/settings")} />
              <Divider />
              <LinkRow icon="notifications-outline" title={t("settingsHub.notifications")} onPress={() => router.push("/(app)/notifications")} />
            </Card>
          </>
        )}
      </View>
    </Screen>
  );
}
