import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText, Async, Banner, Button, Card, DateNavigator, Divider, EmptyState, Icon, IconButton, ProgressBar, ProgressRing, Reveal, SavedNote, Screen, SectionTitle } from "@/components";
import { habitDisplayName } from "@/features/tracker/habitName";
import { useI18n, useQueuedSave, useResource, useSavedFlash, useSelectedDate, useTheme } from "@/hooks";
import { habitsApi } from "@/services/endpoints";
import { radius, spacing } from "@/theme";
import type { HabitDay, HabitDayItem } from "@/types/tracker";
import { errorKey } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

type Progress = { completed?: boolean; count?: number };

function HabitRow({ h, onChange, onEdit }: { h: HabitDayItem; onChange: (p: Progress) => void; onEdit: () => void }) {
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const name = habitDisplayName(h, t);
  const n = (v: number) => formatNumber(v, locale);

  return (
    <View style={{ paddingVertical: spacing.md, gap: spacing.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        {h.trackingType === "SIMPLE" ? (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={t("habits.markDone", { name })}
            accessibilityState={{ checked: h.completed }}
            onPress={() => onChange({ completed: !h.completed })}
            hitSlop={8}
            style={{ width: 34, height: 34, borderRadius: radius.pill, borderWidth: 2, borderColor: h.completed ? colors.primary : colors.border, backgroundColor: h.completed ? colors.primary : "transparent", alignItems: "center", justifyContent: "center" }}
          >
            {h.completed && <Icon name="checkmark" size={20} color={colors.onPrimary} />}
          </Pressable>
        ) : (
          <View style={{ width: 34, height: 34, borderRadius: radius.pill, backgroundColor: h.completed ? colors.primary : colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
            <Icon name={h.completed ? "checkmark" : "stats-chart-outline"} size={18} color={h.completed ? colors.onPrimary : "primary"} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <AppText variant="heading" style={{ textDecorationLine: h.completed && h.trackingType === "SIMPLE" ? "line-through" : "none" }} color={h.completed ? "textMuted" : "text"}>
            {name}
          </AppText>
          {h.description ? (
            <AppText variant="caption" color="textMuted">
              {h.description}
            </AppText>
          ) : null}
        </View>
        <IconButton icon="create-outline" label={t("common.edit")} onPress={onEdit} />
      </View>
      {h.trackingType === "COUNT" && (
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <IconButton icon="remove" label={t("habits.decrease")} disabled={h.count <= 0} onPress={() => onChange({ count: Math.max(0, h.count - 1) })} />
            <View style={{ flex: 1, alignItems: "center" }}>
              <AppText variant="title" color="primary">
                {h.targetCount ? t("dhikr.ofTarget", { count: n(h.count), target: n(h.targetCount) }) : n(h.count)}
              </AppText>
            </View>
            <IconButton icon="add" label={t("habits.increase")} tone="onPrimary" filled onPress={() => onChange({ count: h.count + 1 })} />
          </View>
          {h.targetCount ? <ProgressBar value={Math.min(100, (h.count / h.targetCount) * 100)} tone="gold" /> : null}
        </View>
      )}
    </View>
  );
}

function Archived({ onRestored }: { onRestored: () => void }) {
  const { t } = useI18n();
  const res = useResource(() => habitsApi.archived(), []);
  const [error, setError] = useState<string | null>(null);
  return (
    <Async res={res}>
      {(d) => (
        <View style={{ gap: spacing.sm }}>
          {error && <Banner message={t(error)} />}
          <Card style={{ paddingVertical: spacing.xs }}>
            {d.habits.length === 0 && <AppText color="textMuted" style={{ paddingVertical: spacing.md }}>{t("habits.emptyTitle")}</AppText>}
            {d.habits.map((h, i) => (
              <View key={h.id}>
                {i > 0 && <Divider />}
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm }}>
                  <AppText style={{ flex: 1 }}>{habitDisplayName(h, t)}</AppText>
                  <Button
                    variant="ghost"
                    label={t("habits.restore")}
                    onPress={() =>
                      habitsApi
                        .restore(h.id)
                        .then(() => {
                          res.reload();
                          onRestored();
                        })
                        .catch((e: unknown) => setError(errorKey(e)))
                    }
                  />
                </View>
              </View>
            ))}
          </Card>
        </View>
      )}
    </Async>
  );
}

export default function HabitsScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const nav = useSelectedDate();
  const res = useResource(() => habitsApi.day(nav.date), [nav.date]);
  const { saved, flash } = useSavedFlash();
  const [error, setError] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const queue = useQueuedSave<Progress>(
    (id, p) => habitsApi.saveProgress(id, { date: nav.date, ...p }),
    (e) => {
      setError(errorKey(e));
      res.refresh();
    },
    flash,
  );

  const change = (h: HabitDayItem, p: Progress) => {
    setError(null);
    res.setData((d) => applyProgress(d, h.id, p));
    queue(h.id, p);
  };

  return (
    <Screen back title={t("habits.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <AppText color="textMuted">{t("habits.subtitle")}</AppText>
        <DateNavigator date={nav.date} today={nav.today} onPrev={nav.prev} onNext={nav.next} onToday={nav.goToToday} />
        {error && <Banner message={t(error)} />}
        <Async res={res}>
          {(day) => (
            <View style={{ gap: spacing.lg }}>
              {day.total > 0 && (
                <Reveal>
                  <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}>
                    <ProgressRing percent={day.percent} size={84} stroke={8} tone="gold">
                      <AppText variant="label" color="primary">{`${formatNumber(day.percent, locale)}%`}</AppText>
                    </ProgressRing>
                    <View style={{ flex: 1, gap: spacing.xs }}>
                      <AppText variant="heading">{t("habits.progress", { done: formatNumber(day.completed, locale), total: formatNumber(day.total, locale) })}</AppText>
                      <SavedNote visible={saved} />
                    </View>
                  </Card>
                </Reveal>
              )}
              {day.habits.length === 0 ? (
                <EmptyState icon="leaf-outline" title={t("habits.emptyTitle")} body={t("habits.emptyBody")} />
              ) : (
                <Reveal delay={60}>
                  <Card style={{ paddingVertical: spacing.xs }}>
                    {day.habits.map((h, i) => (
                      <View key={h.id}>
                        {i > 0 && <Divider />}
                        <HabitRow h={h} onChange={(p) => change(h, p)} onEdit={() => router.push({ pathname: "/(app)/habits/edit", params: { id: h.id } })} />
                      </View>
                    ))}
                  </Card>
                </Reveal>
              )}
            </View>
          )}
        </Async>
        <Button icon="add" label={t("habits.add")} onPress={() => router.push("/(app)/habits/edit")} />
        <View style={{ gap: spacing.sm }}>
          <SectionTitle title={t("habits.archived")} trailing={<IconButton icon={showArchived ? "chevron-up" : "chevron-down"} label={t("habits.archived")} onPress={() => setShowArchived((v) => !v)} />} />
          {showArchived && <Archived onRestored={res.refresh} />}
        </View>
      </View>
    </Screen>
  );
}

/** Mirrors the server rules: simple habits use `completed`, count habits are done at their target (or any count without one). */
function applyProgress(d: HabitDay, id: string, p: Progress): HabitDay {
  const habits = d.habits.map((h) => {
    if (h.id !== id) return h;
    if (h.trackingType === "SIMPLE") return { ...h, completed: !!p.completed, count: p.completed ? 1 : 0 };
    const count = p.count ?? h.count;
    return { ...h, count, completed: h.targetCount ? count >= h.targetCount : count > 0 };
  });
  const completed = habits.filter((h) => h.completed).length;
  return { ...d, habits, completed, percent: habits.length ? Math.round((completed / habits.length) * 100) : 0 };
}
