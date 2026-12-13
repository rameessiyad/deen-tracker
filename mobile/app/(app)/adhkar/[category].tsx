import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText, Async, Banner, Button, Card, DateNavigator, EmptyState, Icon, IconButton, ProgressBar, Reveal, SavedNote, Screen } from "@/components";
import { useI18n, useQueuedSave, useResource, useSavedFlash, useSelectedDate, useTheme } from "@/hooks";
import { adhkarApi } from "@/services/endpoints";
import { radius, spacing } from "@/theme";
import type { AdhkarCategoryKey, AdhkarItem } from "@/types/tracker";
import { errorKey } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

function ItemCard({ item, onCount }: { item: AdhkarItem; onCount: (count: number) => void }) {
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const multi = item.repetitions > 1;
  return (
    <Card style={{ gap: spacing.md, borderColor: item.completed ? colors.primary : colors.border }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        <AppText variant="heading" style={{ flex: 1 }}>
          {item.title}
        </AppText>
        {multi && (
          <View style={{ backgroundColor: colors.goldSoft, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 2 }}>
            <AppText variant="caption" color="gold">
              {t("adhkar.repeat", { count: formatNumber(item.repetitions, locale) })}
            </AppText>
          </View>
        )}
      </View>

      <AppText style={{ writingDirection: "rtl", textAlign: "right", fontSize: 26, lineHeight: 46 }}>{item.arabic}</AppText>
      {item.transliteration ? (
        <View style={{ gap: 2 }}>
          <AppText variant="caption" color="textMuted">
            {t("adhkar.transliteration")}
          </AppText>
          <AppText ltr style={{ textAlign: "left", fontStyle: "italic" }}>
            {item.transliteration}
          </AppText>
        </View>
      ) : null}
      <View style={{ gap: 2 }}>
        <AppText variant="caption" color="textMuted">
          {t("adhkar.meaning")}
        </AppText>
        <AppText ltr style={{ textAlign: "left" }}>
          {item.translation}
        </AppText>
      </View>
      <AppText variant="caption" color="gold" ltr style={{ textAlign: "left" }}>
        {`${t("adhkar.reference")}: ${item.source}`}
      </AppText>

      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        {multi ? (
          <>
            <View style={{ flex: 1 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t("adhkar.tapToCount")}. ${formatNumber(item.count, locale)} / ${formatNumber(item.repetitions, locale)}`}
                disabled={item.completed}
                onPress={() => onCount(item.count + 1)}
                style={{ minHeight: 54, borderRadius: radius.pill, backgroundColor: item.completed ? colors.primarySoft : colors.primary, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: spacing.sm }}
              >
                <Icon name={item.completed ? "checkmark-circle" : "finger-print-outline"} size={22} color={item.completed ? "primary" : colors.onPrimary} />
                <AppText variant="label" style={{ fontSize: 16, color: item.completed ? colors.primary : colors.onPrimary }}>
                  {item.completed ? t("adhkar.done") : `${formatNumber(item.count, locale)} / ${formatNumber(item.repetitions, locale)}`}
                </AppText>
              </Pressable>
            </View>
            {!item.completed && <IconButton icon="checkmark-done" label={t("adhkar.markDone")} tone="primary" onPress={() => onCount(item.repetitions)} />}
            {item.count > 0 && <IconButton icon="arrow-undo-outline" label={t("adhkar.undo")} onPress={() => onCount(0)} />}
          </>
        ) : (
          <View style={{ flex: 1 }}>
            <Button variant={item.completed ? "secondary" : "primary"} icon={item.completed ? "checkmark-circle" : "checkmark"} label={item.completed ? t("adhkar.done") : t("adhkar.markDone")} onPress={() => onCount(item.completed ? 0 : 1)} />
          </View>
        )}
      </View>
    </Card>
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
