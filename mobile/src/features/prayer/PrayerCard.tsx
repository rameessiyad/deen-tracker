import { useRouter } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { AppText, Banner, Button, Card, ForwardIcon, Icon, LoadingState, PressScale, ProgressBar, Reveal } from "@/components";
import { useI18n, useMotion, useTheme } from "@/hooks";
import { usePrayerStore } from "@/store/prayerStore";
import { motion, radius, spacing } from "@/theme";
import { OBLIGATORY, type DayTimes } from "@/types/prayer";
import type { Prayer } from "@/types/tracker";
import { formatDateKey } from "@/utils/date";
import { errorKey } from "@/utils/errors";
import { formatNumber } from "@/utils/format";
import { formatClock, formatClockParts, formatCountdown } from "@/utils/zoned";
import { usePrayerClock } from "./hooks";

/** Localized countdown: digits follow the language (e.g. Arabic-Indic), separators stay ":". */
export function useCountdownText(ms: number) {
  const { locale } = useI18n();
  return formatCountdown(ms).replace(/\d/g, (d) => formatNumber(Number(d), locale));
}

function Tile({ prayer, times, state }: { prayer: Prayer; times: DayTimes | null; state: "next" | "current" | "idle" }) {
  const { t, locale } = useI18n();
  const { colors, glowSoft } = useTheme();
  const { reduced } = useMotion();
  const p = useSharedValue(state === "next" ? 1 : 0);
  useEffect(() => {
    p.value = reduced ? (state === "next" ? 1 : 0) : withTiming(state === "next" ? 1 : 0, { duration: motion.slow });
  }, [state, p, reduced]);
  const bg = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.value, [0, 1], [colors.surfaceAlt, colors.primary]) }));
  const next = state === "next";
  const clock = times ? formatClockParts(times[prayer].local, locale) : { time: "–", period: "" };
  // Three fixed rows (name / time / AM-PM) keep every tile the same height and the text centred, whatever the width.
  return (
    <Animated.View
      style={[{ flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center", gap: 2, paddingVertical: spacing.md, paddingHorizontal: 2, borderRadius: radius.md, borderWidth: state === "current" ? 1.5 : 0, borderColor: colors.gold }, bg, next ? glowSoft : null]}
    >
      <AppText variant="caption" color={next ? "onPrimary" : "textMuted"} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} center style={{ fontSize: 12, lineHeight: 16, fontWeight: "600", alignSelf: "stretch" }}>
        {t(`salah.prayers.${prayer}`)}
      </AppText>
      <AppText variant="label" color={next ? "onPrimary" : "text"} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} center ltr style={{ fontSize: 15, lineHeight: 20, fontWeight: "700", fontVariant: ["tabular-nums"], alignSelf: "stretch" }}>
        {clock.time}
      </AppText>
      <AppText variant="caption" color={next ? "onPrimary" : "textMuted"} numberOfLines={1} center style={{ fontSize: 10, lineHeight: 13, minHeight: 13, alignSelf: "stretch" }}>
        {clock.period}
      </AppText>
    </Animated.View>
  );
}

export function PrayerSetupCard() {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <Card variant="glow" style={{ gap: spacing.md }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <Icon name="location" size={26} color="primary" />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="heading">{t("prayerTimes.setupTitle")}</AppText>
          <AppText variant="caption" color="textMuted">
            {t("prayerTimes.setupBody")}
          </AppText>
        </View>
      </View>
      <Button label={t("prayerTimes.detect")} icon="navigate" onPress={() => router.push("/(app)/location")} />
    </Card>
  );
}

/** Home dashboard prayer section: next prayer, live countdown, all five times, sunrise shown apart. */
export function PrayerCard() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const { location, days, ready, error } = usePrayerStore();
  const clock = usePrayerClock();
  const countdown = useCountdownText(clock.msToNext);

  if (!ready && days.length === 0) return <LoadingState />;
  if (ready && !location) return <PrayerSetupCard />;
  if (days.length === 0) {
    return (
      <View style={{ gap: spacing.sm }}>
        <Banner message={t(errorKey(error))} />
        <Button variant="secondary" icon="refresh" label={t("common.retry")} onPress={() => void usePrayerStore.getState().load()} />
      </View>
    );
  }

  const { next, current, todayTimes } = clock;
  const place = [location?.city, location?.country].filter(Boolean).join(", ") || t("location.unnamed");
  const activeTile = next?.prayer;
  const currentTile = current && current.date === clock.today ? current.prayer : undefined;

  return (
    <PressScale label={t("prayerTimes.title")} onPress={() => router.push("/(app)/prayer")}>
      <Card variant="glow" style={{ gap: spacing.lg }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <Icon name="location-outline" size={16} color="gold" />
          <AppText variant="caption" color="gold" numberOfLines={1} style={{ flex: 1 }}>
            {place} · {formatDateKey(clock.today, locale, "dayMonth")}
          </AppText>
          <ForwardIcon size={18} />
        </View>

        <Reveal>
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: spacing.md }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color="textMuted">
                {t("prayerTimes.next")}
              </AppText>
              <AppText variant="title" color="primary" numberOfLines={1}>
                {next ? t(`salah.prayers.${next.prayer}`) : "–"}
              </AppText>
              <AppText variant="label" color="textMuted">
                {next ? formatClock(next.local, locale) : ""}
              </AppText>
            </View>
            <View style={{ alignItems: "flex-end", gap: 2 }}>
              <AppText variant="caption" color="textMuted">
                {t("prayerTimes.in")}
              </AppText>
              <AppText variant="display" style={{ fontSize: 30, lineHeight: 36, fontVariant: ["tabular-nums"] }} ltr accessibilityLabel={countdown}>
                {next ? countdown : "–"}
              </AppText>
            </View>
          </View>
        </Reveal>

        <ProgressBar value={clock.progress} height={6} />

        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          {OBLIGATORY.map((p) => (
            <Tile key={p} prayer={p} times={todayTimes} state={p === activeTile && next?.date === clock.today ? "next" : p === currentTile ? "current" : "idle"} />
          ))}
        </View>

        {todayTimes ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <Icon name="sunny-outline" size={16} color={colors.gold} />
            <AppText variant="caption" color="textMuted" style={{ flex: 1 }}>
              {t("prayerTimes.sunrise")} · {formatClock(todayTimes.SUNRISE.local, locale)}
            </AppText>
          </View>
        ) : null}
      </Card>
    </PressScale>
  );
}
