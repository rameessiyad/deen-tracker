import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { AppText, Async, Banner, Button, Card, CheckBadge, DateNavigator, Divider, EmptyState, IconButton, IconTile, ProgressBar, ProgressRing, Reveal, SavedNote, Screen, SectionTitle, type IconName } from "@/components";
import { habitDisplayName } from "@/features/tracker/habitName";
import { useI18n, useQueuedSave, useResource, useSavedFlash, useSelectedDate, useTheme } from "@/hooks";
import { habitsApi } from "@/services/endpoints";
import { motion, radius, spacing } from "@/theme";
import type { HabitCategory, HabitDay, HabitDayItem } from "@/types/tracker";
import { errorKey } from "@/utils/errors";
import { formatNumber } from "@/utils/format";
import { haptic } from "@/utils/haptics";

type Progress = { completed?: boolean; count?: number };

const CATEGORY_ICONS: Record<HabitCategory, IconName> = {
  DHIKR: "radio-button-on-outline",
  DUA: "hand-left-outline",
  KNOWLEDGE: "book-outline",
  CHARITY: "heart-outline",
  SUNNAH: "leaf-outline",
  OTHER: "sparkles-outline",
};

function HabitCard({ h, onChange, onEdit }: { h: HabitDayItem; onChange: (p: Progress) => void; onEdit: () => void }) {
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const name = habitDisplayName(h, t);
  const n = (v: number) => formatNumber(v, locale);
  const simple = h.trackingType === "SIMPLE";

  const done = useSharedValue(h.completed ? 1 : 0);
  useEffect(() => {
    done.value = withTiming(h.completed ? 1 : 0, { duration: motion.slow });
  }, [h.completed, done]);
  const style = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(done.value, [0, 1], [colors.surface, colors.primarySoft]),
    borderColor: interpolateColor(done.value, [0, 1], [colors.border, colors.primary + "55"])
  }));

  const change = (p: Progress) => {
    const willComplete = simple ? !!p.completed : h.targetCount ? (p.count ?? 0) >= h.targetCount : (p.count ?? 0) > 0;
    if (willComplete && !h.completed) haptic.success();
    else haptic.tap();
    onChange(p);
  };

  return (
    <Animated.View style={[{ borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, gap: spacing.md }, style]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        {simple ? (
          <Pressable accessibilityRole="checkbox" accessibilityLabel={t("habits.markDone", { name })} accessibilityState={{ checked: h.completed }} onPress={() => change({ completed: !h.completed })} hitSlop={10}>
            <CheckBadge done={h.completed} size={38} />
          </Pressable>
        ) : (
          <IconTile name={h.completed ? "checkmark" : CATEGORY_ICONS[h.category]} size={38} filled={h.completed} />
        )}
        <Pressable style={{ flex: 1 }} onPress={simple ? () => change({ completed: !h.completed }) : onEdit} accessibilityRole="button" accessibilityLabel={name}>
          <AppText variant="heading" color={h.completed && simple ? "textMuted" : "text"} style={{ textDecorationLine: h.completed && simple ? "line-through" : "none" }}>
            {name}
          </AppText>
          {h.description ? (
            <AppText variant="caption" color="textMuted" numberOfLines={2}>
              {h.description}
            </AppText>
          ) : (
            <AppText variant="caption" color="textMuted">
              {t(`habits.categories.${h.category}`)}
            </AppText>
          )}
        </Pressable>
        <IconButton icon="ellipsis-horizontal" label={t("common.edit")} onPress={onEdit} />
      </View>
      {!simple && (
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <IconButton icon="remove" label={t("habits.decrease")} disabled={h.count <= 0} onPress={() => change({ count: Math.max(0, h.count - 1) })} />
            <View style={{ flex: 1, alignItems: "center" }}>
              <AppText variant="title" color="primary" ltr>
                {h.targetCount ? t("dhikr.ofTarget", { count: n(h.count), target: n(h.targetCount) }) : n(h.count)}
              </AppText>
            </View>
            <IconButton icon="add" label={t("habits.increase")} tone="onPrimary" filled onPress={() => change({ count: h.count + 1 })} />
          </View>
          {h.targetCount ? <ProgressBar value={Math.min(100, (h.count / h.targetCount) * 100)} tone={h.completed ? "primary" : "gold"} /> : null}
        </View>
      )}
    </Animated.View>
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
                  <Card variant="raised" style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}>
                    <ProgressRing percent={day.percent} size={88} stroke={9} tone={day.percent === 100 ? "gold" : "primary"}>
                      <AppText variant="heading" color="primary" ltr>{`${formatNumber(day.percent, locale)}%`}</AppText>
                    </ProgressRing>
                    <View style={{ flex: 1, gap: spacing.xs }}>
                      <AppText variant="heading">{t("habits.progress", { done: formatNumber(day.completed, locale), total: formatNumber(day.total, locale) })}</AppText>
                      <SavedNote visible={saved} />
                    </View>
                  </Card>
                </Reveal>
              )}
              {day.habits.length === 0 ? (
                <EmptyState icon="leaf-outline" title={t("habits.emptyTitle")} body={t("habits.emptyBody")} action={<View style={{ marginTop: spacing.md }}><Button icon="add" label={t("habits.add")} onPress={() => router.push("/(app)/habits/edit")} /></View>} />
              ) : (
                <View style={{ gap: spacing.sm }}>
                  {day.habits.map((h, i) => (
                    <Reveal key={h.id} delay={60 + Math.min(i, 6) * 40}>
                      <HabitCard h={h} onChange={(p) => change(h, p)} onEdit={() => router.push({ pathname: "/(app)/habits/edit", params: { id: h.id } })} />
                    </Reveal>
                  ))}
                </View>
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
