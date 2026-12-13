import { View } from "react-native";
import { AppText, Async, Card, EmptyState, ProgressBar, Reveal, Screen, SectionTitle } from "@/components";
import { useI18n, useResource, useTheme, useToday } from "@/hooks";
import { salahApi } from "@/services/endpoints";
import { radius, spacing } from "@/theme";
import type { SalahDayCount, SalahStats } from "@/types/tracker";
import { formatDateKey } from "@/utils/date";
import { formatNumber } from "@/utils/format";

function Bars({ days }: { days: SalahDayCount[] }) {
  const { colors } = useTheme();
  const { locale } = useI18n();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: spacing.sm, height: 96 }}>
      {days.map((d) => (
        <View key={d.date} style={{ flex: 1, alignItems: "center", gap: spacing.xs }}>
          <View style={{ flex: 1, width: "100%", justifyContent: "flex-end", borderRadius: radius.sm, backgroundColor: colors.surfaceAlt, overflow: "hidden" }}>
            <View style={{ height: `${(d.completed / 5) * 100}%`, backgroundColor: colors.primary }} />
          </View>
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {formatDateKey(d.date, locale, "weekday")}
          </AppText>
        </View>
      ))}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <AppText variant="title" color="primary">
        {value}
      </AppText>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
    </View>
  );
}

function Block({ title, completed, total, percent, children }: { title: string; completed: number; total: number; percent: number; children?: React.ReactNode }) {
  const { t, locale } = useI18n();
  const n = (v: number) => formatNumber(v, locale);
  return (
    <Card style={{ gap: spacing.md }}>
      <SectionTitle title={title} />
      <View style={{ flexDirection: "row" }}>
        <Stat label={t("salah.completedLabel")} value={`${n(completed)}/${n(total)}`} />
        <Stat label={t("salah.percentLabel")} value={`${n(percent)}%`} />
      </View>
      <ProgressBar value={percent} />
      {children}
    </Card>
  );
}

function Content({ s }: { s: SalahStats }) {
  const { t, locale } = useI18n();
  const n = (v: number) => formatNumber(v, locale);
  if (s.overall.completed === 0 && s.overall.missed === 0) return <EmptyState icon="stats-chart-outline" title={t("salah.statistics")} body={t("salah.noStats")} />;
  const monthDays = s.month.days.filter((d) => d.date <= s.date);
  return (
    <View style={{ gap: spacing.lg }}>
      <Reveal>
        <Block title={t("salah.statsDay")} completed={s.day.completed} total={s.day.total} percent={s.day.percent} />
      </Reveal>
      <Reveal delay={60}>
        <Block title={t("salah.statsWeek")} completed={s.week.completed} total={s.week.total} percent={s.week.percent}>
          <Bars days={s.week.days} />
        </Block>
      </Reveal>
      <Reveal delay={120}>
        <Block title={t("salah.statsMonth")} completed={s.month.completed} total={s.month.total} percent={s.month.percent}>
          <AppText variant="caption" color="textMuted">
            {formatDateKey(monthDays[0]?.date ?? s.date, locale, "dayMonth")} – {formatDateKey(s.date, locale, "dayMonth")}
          </AppText>
        </Block>
      </Reveal>
      <Reveal delay={180}>
        <Card style={{ gap: spacing.md }}>
          <SectionTitle title={t("salah.statsOverall")} />
          <View style={{ flexDirection: "row" }}>
            <Stat label={t("salah.completedLabel")} value={n(s.overall.completed)} />
            <Stat label={t("salah.missedLabel")} value={n(s.overall.missed)} />
            <Stat label={t("salah.percentLabel")} value={`${n(s.overall.percent)}%`} />
          </View>
          <AppText variant="caption" color="textMuted">
            {t("salah.basedOn", { days: n(s.overall.trackedDays) })}
          </AppText>
        </Card>
      </Reveal>
    </View>
  );
}

export default function SalahStatsScreen() {
  const { t } = useI18n();
  const today = useToday();
  const res = useResource(() => salahApi.stats(today), [today]);
  return (
    <Screen back title={t("salah.statistics")}>
      <View style={{ paddingTop: spacing.md }}>
        <Async res={res}>{(s) => <Content s={s} />}</Async>
      </View>
    </Screen>
  );
}
