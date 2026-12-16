import { useState } from "react";
import { View } from "react-native";
import { AppText, Async, Card, Chip, Divider, ProgressBar, ProgressRing, Reveal, Screen, SectionTitle } from "@/components";
import { useI18n, useResource, useTheme, useToday } from "@/hooks";
import { statsApi } from "@/services/endpoints";
import { radius, spacing } from "@/theme";
import type { StatsOverview } from "@/types/tracker";
import { formatDateKey } from "@/utils/date";
import { formatNumber } from "@/utils/format";

/** Simple vertical bars: one per day, height = value / max. `stack` draws a second (missed) segment in the danger tone. */
function Bars({ values, max, labelFor, tone = "primary", stack }: { values: number[]; max: number; labelFor: (i: number) => string; tone?: "primary" | "gold"; stack?: number[] }) {
  const { colors } = useTheme();
  const H = 84;
  const many = values.length > 14;
  return (
    <View accessible accessibilityLabel={values.map((v, i) => `${labelFor(i)} ${v}`).join(", ")} style={{ flexDirection: "row", alignItems: "flex-end", height: H, gap: many ? 2 : spacing.xs }}>
      {values.map((v, i) => {
        const h = max > 0 ? Math.round((v / max) * H) : 0;
        const m = stack && max > 0 ? Math.round((stack[i]! / max) * H) : 0;
        return (
          <View key={i} style={{ flex: 1, height: H, justifyContent: "flex-end", backgroundColor: colors.track, borderRadius: radius.sm / 2, overflow: "hidden" }}>
            {m > 0 && <View style={{ height: m, backgroundColor: colors.danger, opacity: 0.8 }} />}
            {h > 0 && <View style={{ height: Math.max(h, 3), backgroundColor: tone === "gold" ? colors.gold : colors.primary }} />}
          </View>
        );
      })}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <AppText variant="caption" color="textMuted" numberOfLines={2}>{label}</AppText>
      <AppText variant="heading">{value}</AppText>
    </View>
  );
}

function Split({ title, rows }: { title: string; rows: { label: string; value: number; muted?: boolean }[] }) {
  const { locale } = useI18n();
  const total = rows.reduce((n, r) => n + r.value, 0);
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="label">{title}</AppText>
      {rows.filter((r) => r.value > 0 || !r.muted).map((r) => (
        <View key={r.label} style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <AppText variant="caption" color={r.muted ? "textMuted" : "text"}>{r.label}</AppText>
            <AppText variant="caption" color="textMuted">{formatNumber(r.value, locale)}</AppText>
          </View>
          <ProgressBar value={total > 0 ? (r.value / total) * 100 : 0} height={6} />
        </View>
      ))}
    </View>
  );
}

function Body({ d }: { d: StatsOverview }) {
  const { t, locale } = useI18n();
  const n = (v: number) => formatNumber(v, locale);
  const dayLabel = (key: string) => formatDateKey(key, locale, "dayMonth");
  const s = d.salah;
  const det = s.details;
  const dh = d.dhikr;
  const h = d.habits;
  return (
    <View style={{ gap: spacing.lg }}>
      <Reveal>
        <Card variant="raised" style={{ gap: spacing.lg }}>
          <SectionTitle title={t("stats.salah")} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}>
            <ProgressRing percent={s.percent} size={96} stroke={9}>
              <AppText variant="heading" color="primary">{`${n(s.percent)}%`}</AppText>
            </ProgressRing>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <AppText>{t("stats.completedOfTotal", { done: n(s.completed), total: n(s.total) })}</AppText>
              <AppText variant="caption" color="textMuted">{`${t("stats.missed")}: ${n(s.missed)} · ${t("stats.pending")}: ${n(s.pending)}`}</AppText>
            </View>
          </View>
          <Bars values={s.daily.map((x) => x.completed)} stack={s.daily.map((x) => x.missed)} max={5} labelFor={(i) => dayLabel(s.daily[i]!.date)} />
          {det && (
            <>
              <Divider />
              <Split title={t("stats.jamaahVsSolo")} rows={[{ label: t("salahDetail.JAMAAH"), value: det.manner.JAMAAH }, { label: t("salahDetail.SOLO"), value: det.manner.SOLO }, { label: t("stats.notSpecified"), value: det.manner.unspecified, muted: true }]} />
              <Split title={t("stats.masjidVsHome")} rows={[{ label: t("salahDetail.MASJID"), value: det.place.MASJID }, { label: t("salahDetail.HOME"), value: det.place.HOME }, { label: t("stats.notSpecified"), value: det.place.unspecified, muted: true }]} />
            </>
          )}
        </Card>
      </Reveal>

      <Reveal delay={60}>
        <Card style={{ gap: spacing.lg }}>
          <SectionTitle title={t("stats.dhikr")} />
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Stat label={t("stats.totalDhikr")} value={n(dh.allTimeCount)} />
            <Stat label={t("stats.today")} value={n(dh.todayCount)} />
            <Stat label={t("stats.dailyAverage")} value={n(dh.dailyAverage)} />
          </View>
          <Bars tone="gold" values={dh.daily.map((x) => x.count)} max={Math.max(...dh.daily.map((x) => x.count), 0)} labelFor={(i) => dayLabel(dh.daily[i]!.date)} />
          <Divider />
          <AppText variant="label">{t("stats.mostFrequent")}</AppText>
          {dh.top.length === 0 ? (
            <AppText color="textMuted">{t("stats.noData")}</AppText>
          ) : (
            dh.top.map((x) => (
              <View key={x.name} style={{ gap: 4 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.md }}>
                  <AppText variant="caption" numberOfLines={1} style={{ flex: 1 }}>{x.name}</AppText>
                  <AppText variant="caption" color="textMuted">{n(x.count)}</AppText>
                </View>
                <ProgressBar tone="gold" value={(x.count / dh.top[0]!.count) * 100} height={6} />
              </View>
            ))
          )}
          <Divider />
          <View style={{ gap: 4 }}>
            <AppText variant="label">{t("stats.targets")}</AppText>
            <AppText variant="caption" color="textMuted">{dh.target.sessionsWithTarget > 0 ? t("stats.targetsBody", { reached: n(dh.target.reached), total: n(dh.target.sessionsWithTarget) }) : t("stats.noTargets")}</AppText>
            <ProgressBar value={dh.target.percent} height={8} />
          </View>
        </Card>
      </Reveal>

      <Reveal delay={120}>
        <Card style={{ gap: spacing.lg }}>
          <SectionTitle title={t("stats.habits")} />
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Stat label={t("stats.today")} value={`${n(h.todayPercent)}%`} />
            <Stat label={t("stats.consistency")} value={`${n(h.consistencyPercent)}%`} />
            <Stat label={t("stats.perfectDays")} value={n(h.perfectDays)} />
          </View>
          <AppText variant="caption" color="textMuted">{t("stats.habitTrend")}</AppText>
          <Bars values={h.daily.map((x) => x.percent)} max={100} labelFor={(i) => `${dayLabel(h.daily[i]!.date)} ${h.daily[i]!.percent}%`} />
        </Card>
      </Reveal>
    </View>
  );
}

export default function StatsScreen() {
  const { t } = useI18n();
  const today = useToday();
  const [days, setDays] = useState<7 | 30>(7);
  const res = useResource(() => statsApi.overview(today, days), [today, days]);
  return (
    <Screen back title={t("stats.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Chip label={t("stats.range7")} selected={days === 7} onPress={() => setDays(7)} />
          <Chip label={t("stats.range30")} selected={days === 30} onPress={() => setDays(30)} />
        </View>
        <Async res={res}>{(d) => <Body d={d} />}</Async>
      </View>
    </Screen>
  );
}
