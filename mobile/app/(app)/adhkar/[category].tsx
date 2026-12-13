import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { AppText, Async, Banner, Button, CheckBadge, DateNavigator, EmptyState, Icon, IconButton, Pill, ProgressBar, Reveal, SavedNote, Screen } from "@/components";
import { useI18n, useQueuedSave, useResource, useSavedFlash, useSelectedDate, useTheme } from "@/hooks";
import { adhkarApi } from "@/services/endpoints";
import { motion, radius, spacing } from "@/theme";
import type { AdhkarCategoryKey, AdhkarItem } from "@/types/tracker";
import { errorKey } from "@/utils/errors";
import { formatNumber } from "@/utils/format";
import { haptic } from "@/utils/haptics";

/** One dhikr item. Arabic leads; meaning, transliteration and reference follow in descending emphasis. */
function ItemCard({ item, onCount }: { item: AdhkarItem; onCount: (count: number) => void }) {
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const multi = item.repetitions > 1;

  const done = useSharedValue(item.completed ? 1 : 0);
  const fill = useSharedValue(item.repetitions ? item.count / item.repetitions : 0);
  useEffect(() => {
    done.value = withTiming(item.completed ? 1 : 0, { duration: motion.slow });
    fill.value = withTiming(item.repetitions ? item.count / item.repetitions : 0, { duration: motion.base });
  }, [item.completed, item.count, item.repetitions, done, fill]);

  const cardStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(done.value, [0, 1], [colors.surface, colors.primarySoft]),
    borderColor: interpolateColor(done.value, [0, 1], [colors.border, colors.primary + "66"])
  }));
  const fillStyle = useAnimatedStyle(() => ({ width: `${Math.min(1, fill.value) * 100}%` }));

  const count = (n: number) => {
    if (n >= item.repetitions) haptic.success();
    else haptic.tap();
    onCount(n);
  };

  return (
    <Animated.View style={[{ borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, gap: spacing.md }, cardStyle]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        <AppText variant="heading" style={{ flex: 1 }}>
          {item.title}
        </AppText>
        {multi && <Pill tone="gold" label={t("adhkar.repeat", { count: formatNumber(item.repetitions, locale) })} />}
        <CheckBadge done={item.completed} size={28} />
      </View>

      <View style={{ backgroundColor: colors.surfaceAlt, borderRadius: radius.md, paddingVertical: spacing.lg, paddingHorizontal: spacing.lg }}>
        <AppText style={{ writingDirection: "rtl", textAlign: "right", fontSize: 28, lineHeight: 54, letterSpacing: 0 }}>{item.arabic}</AppText>
      </View>

      <View style={{ gap: spacing.xs }}>
        <AppText variant="caption" color="textMuted">
          {t("adhkar.meaning")}
        </AppText>
        <AppText ltr style={{ textAlign: "left" }}>
          {item.translation}
        </AppText>
      </View>
      {item.transliteration ? (
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color="textMuted">
            {t("adhkar.transliteration")}
          </AppText>
          <AppText variant="caption" color="textMuted" ltr style={{ textAlign: "left", fontStyle: "italic", fontSize: 14, lineHeight: 21 }}>
            {item.transliteration}
          </AppText>
        </View>
      ) : null}
      <AppText variant="caption" color="gold" ltr style={{ textAlign: "left" }}>
        {`${t("adhkar.reference")}: ${item.source}`}
      </AppText>

      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        {multi ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t("adhkar.tapToCount")}. ${formatNumber(item.count, locale)} / ${formatNumber(item.repetitions, locale)}`}
              disabled={item.completed}
              onPress={() => count(item.count + 1)}
              style={{ flex: 1, minHeight: 54, borderRadius: radius.pill, overflow: "hidden", backgroundColor: item.completed ? colors.primary : colors.surfaceAlt, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: spacing.sm }}
            >
              {!item.completed && <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, start: 0, backgroundColor: colors.primary + "30" }, fillStyle]} />}
              <Icon name={item.completed ? "checkmark-circle" : "finger-print-outline"} size={22} color={item.completed ? colors.onPrimary : "primary"} />
              <AppText variant="label" style={{ fontSize: 16, color: item.completed ? colors.onPrimary : colors.primary }} ltr>
                {item.completed ? t("adhkar.done") : `${formatNumber(item.count, locale)} / ${formatNumber(item.repetitions, locale)}`}
              </AppText>
            </Pressable>
            {!item.completed && <IconButton icon="checkmark-done" label={t("adhkar.markDone")} tone="primary" onPress={() => count(item.repetitions)} />}
            {item.count > 0 && <IconButton icon="arrow-undo-outline" label={t("adhkar.undo")} onPress={() => onCount(0)} />}
          </>
        ) : (
          <View style={{ flex: 1 }}>
            <Button variant={item.completed ? "secondary" : "primary"} icon={item.completed ? "checkmark-circle" : "checkmark"} label={item.completed ? t("adhkar.done") : t("adhkar.markDone")} onPress={() => (item.completed ? onCount(0) : count(1))} />
          </View>
        )}
      </View>
    </Animated.View>
  );
}

export default function AdhkarDetails() {
  const { t, locale } = useI18n();
  const params = useLocalSearchParams<{ category: AdhkarCategoryKey; date?: string }>();
  const nav = useSelectedDate(params.date);
  const res = useResource(() => adhkarApi.items(params.category, nav.date), [params.category, nav.date]);
  const { saved, flash } = useSavedFlash();
  const [error, setError] = useState<string | null>(null);

  const queue = useQueuedSave<number>(
    (itemId, count) => adhkarApi.setCompletion(itemId, nav.date, count),
    (e) => {
      setError(errorKey(e));
      res.refresh(); // resync with what the server actually has
    },
    flash,
  );

  const setCount = (item: AdhkarItem, count: number) => {
    const c = Math.max(0, Math.min(item.repetitions, count));
    setError(null);
    res.setData((d) => ({ ...d, items: d.items.map((i) => (i.id === item.id ? { ...i, count: c, completed: c >= i.repetitions } : i)) }));
    queue(item.id, c);
  };

  return (
    <Screen back title={t(`adhkar.categories.${params.category}`)}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <DateNavigator date={nav.date} today={nav.today} onPrev={nav.prev} onNext={nav.next} onToday={nav.goToToday} />
        {error && <Banner message={t(error)} />}
        <Async res={res}>
          {(data) => {
            const done = data.items.filter((i) => i.completed).length;
            const all = data.items.length > 0 && done === data.items.length;
            return (
              <View style={{ gap: spacing.lg }}>
                <View style={{ gap: spacing.sm }}>
                  <ProgressBar value={data.items.length ? (done / data.items.length) * 100 : 0} />
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <AppText variant="caption" color="textMuted">
                      {t("adhkar.progress", { done: formatNumber(done, locale), total: formatNumber(data.items.length, locale) })}
                    </AppText>
                    <SavedNote visible={saved} />
                  </View>
                </View>
                {all && <Banner tone="success" message={t("adhkar.allDone")} />}
                {data.items.length === 0 && <EmptyState icon="book-outline" title={t("adhkar.empty")} />}
                {data.items.map((item, i) => (
                  <Reveal key={item.id} delay={Math.min(i, 5) * 40}>
                    <ItemCard item={item} onCount={(c) => setCount(item, c)} />
                  </Reveal>
                ))}
                <AppText variant="caption" color="textMuted" center>
                  {t("adhkar.contentNote")}
                </AppText>
              </View>
            );
          }}
        </Async>
      </View>
    </Screen>
  );
}
