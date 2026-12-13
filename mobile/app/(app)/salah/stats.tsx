import { View } from "react-native";
import { AppText, Async, Card, EmptyState, ProgressBar, Reveal, Screen, SectionTitle } from "@/components";
import { useI18n, useResource, useTheme, useToday } from "@/hooks";
import { salahApi } from "@/services/endpoints";
import { radius, spacing } from "@/theme";
import type { SalahDayCount, SalahStats } from "@/types/tracker";
import { formatDateKey } from "@/utils/date";
import { formatNumber } from "@/utils/format";

function Bars({ days, today }: { days: SalahDayCount[]; today: string }) {
  const { colors } = useTheme();
  const { locale } = useI18n();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: spacing.sm, height: 120 }}>
      {days.map((d) => {
        const isToday = d.date === today;
        return (
          <View key={d.date} style={{ flex: 1, alignItems: "center", gap: 4, height: "100%" }}>
            <AppText variant="caption" color={d.completed > 0 ? "primary" : "textMuted"}>
              {formatNumber(d.completed, locale)}
            </AppText>
            <View style={{ flex: 1, width: "100%", justifyContent: "flex-end", borderRadius: radius.sm, backgroundColor: colors.track, overflow: "hidden" }}>
              <View style={{ height: `${(d.completed / 5) * 100}%`, backgroundColor: isToday ? colors.gold : colors.primary, borderRadius: radius.sm }} />
            </View>
            <AppText variant="caption" color={isToday ? "primary" : "textMuted"} numberOfLines={1}>
              {formatDateKey(d.date, locale, "weekday")}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

/** Month at a glance: one square per day, darker = more prayers completed. */
function Heatmap({ days, upTo }: { days: SalahDayCount[]; upTo: string }) {
  const { colors } = useTheme();
  const offset = new Date(`${days[0]!.date}T00:00:00Z`).getUTCDay();
  const cells: (SalahDayCount | null)[] = [...Array<null>(offset).fill(null), ...days];
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {cells.map((d, i) => (
        <View key={d?.date ?? `pad${i}`} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}>
          {d && (
            <View
              style={{
                flex: 1,
                borderRadius: 8,
                backgroundColor: d.date > upTo ? "transparent" : d.completed > 0 ? colors.primary : colors.track,
                opacity: d.date > upTo ? 1 : d.completed > 0 ? 0.25 + 0.75 * (d.completed / 5) : 1,
                borderWidth: d.date > upTo ? 1 : 0,
                borderColor: colors.border,
                borderStyle: "dashed",
              }}
            />
          )}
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
  return (
    <View style={{ gap: spacing.lg }}>
      <Reveal>
        <Block title={t("salah.statsDay")} completed={s.day.completed} total={s.day.total} percent={s.day.percent} />
      </Reveal>
      <Reveal delay={60}>
        <Block title={t("salah.statsWeek")} completed={s.week.completed} total={s.week.total} percent={s.week.percent}>
          <Bars days={s.week.days} today={s.date} />
        </Block>
      </Reveal>
      <Reveal delay={120}>
        <Block title={t("salah.statsMonth")} completed={s.month.completed} total={s.month.total} percent={s.month.percent}>
          <Heatmap days={s.month.days} upTo={s.date} />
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
