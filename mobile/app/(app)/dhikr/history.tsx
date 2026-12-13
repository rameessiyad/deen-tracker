import { useState } from "react";
import { View } from "react-native";
import { AppText, Banner, Button, Card, Chip, Divider, EmptyState, LoadingState, Screen } from "@/components";
import { useI18n, usePaged } from "@/hooks";
import { dhikrApi } from "@/services/endpoints";
import { spacing } from "@/theme";
import { formatDateKey, formatTime } from "@/utils/date";
import { errorKey } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

function Sessions() {
  const { t, locale } = useI18n();
  const p = usePaged((cursor: string | null) => dhikrApi.sessions(cursor).then((r) => ({ items: r.items, next: r.nextCursor })), []);
  if (p.loading && p.items.length === 0) return <LoadingState />;
  if (p.error && p.items.length === 0) return <Banner message={t(errorKey(p.error))} />;
  if (p.items.length === 0) return <EmptyState icon="time-outline" title={t("dhikr.emptyTitle")} body={t("dhikr.emptyBody")} />;
  return (
    <View style={{ gap: spacing.sm }}>
      <Card style={{ paddingVertical: spacing.xs }}>
        {p.items.map((s, i) => (
          <View key={s.id}>
            {i > 0 && <Divider />}
            <View style={{ paddingVertical: spacing.md, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <AppText variant="heading" style={{ flex: 1 }}>
                  {s.dhikrId ? s.name : `${s.name} (${t("dhikr.deleted")})`}
                </AppText>
                <AppText variant="label" color="primary">
                  {s.targetCount ? t("dhikr.ofTarget", { count: formatNumber(s.count, locale), target: formatNumber(s.targetCount, locale) }) : t("dhikr.times", { count: formatNumber(s.count, locale) })}
                </AppText>
              </View>
              <AppText variant="caption" color="textMuted">
                {`${formatDateKey(s.date, locale, "full")} · ${formatTime(s.completedAt, locale)}`}
              </AppText>
            </View>
          </View>
        ))}
      </Card>
      {p.error ? <Banner message={t(errorKey(p.error))} /> : null}
      {p.hasMore && <Button variant="ghost" label={t("common.loadMore")} loading={p.loading} onPress={() => void p.loadMore()} />}
    </View>
  );
}

function Daily() {
  const { t, locale } = useI18n();
  const p = usePaged((cursor: string | null) => dhikrApi.daily(cursor, 14).then((r) => ({ items: r.days, next: r.nextBefore })), []);
  if (p.loading && p.items.length === 0) return <LoadingState />;
  if (p.error && p.items.length === 0) return <Banner message={t(errorKey(p.error))} />;
  if (p.items.length === 0) return <EmptyState icon="calendar-outline" title={t("dhikr.emptyTitle")} body={t("dhikr.emptyBody")} />;
  return (
    <View style={{ gap: spacing.sm }}>
      <Card style={{ paddingVertical: spacing.xs }}>
        {p.items.map((d, i) => (
          <View key={d.date}>
            {i > 0 && <Divider />}
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md }}>
              <View style={{ flex: 1 }}>
                <AppText variant="label">{formatDateKey(d.date, locale, "full")}</AppText>
                <AppText variant="caption" color="textMuted">
                  {t("dhikr.sessionsCount", { count: formatNumber(d.sessionCount, locale) })}
                </AppText>
              </View>
              <AppText variant="title" color="primary">
                {formatNumber(d.totalCount, locale)}
              </AppText>
            </View>
          </View>
        ))}
      </Card>
      {p.hasMore && <Button variant="ghost" label={t("common.loadMore")} loading={p.loading} onPress={() => void p.loadMore()} />}
    </View>
  );
}

export default function DhikrHistory() {
  const { t } = useI18n();
  const [tab, setTab] = useState<"sessions" | "daily">("daily");
  return (
    <Screen back title={t("dhikr.historyTitle")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Chip label={t("dhikr.tabDaily")} selected={tab === "daily"} onPress={() => setTab("daily")} />
          <Chip label={t("dhikr.tabSessions")} selected={tab === "sessions"} onPress={() => setTab("sessions")} />
        </View>
        {tab === "daily" ? <Daily /> : <Sessions />}
      </View>
    </Screen>
  );
}
