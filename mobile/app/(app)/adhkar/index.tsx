import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { AppText, Async, Card, DateNavigator, EmptyState, ForwardIcon, Icon, ProgressBar, Reveal, Screen } from "@/components";
import { useI18n, useResource, useSelectedDate, useTheme } from "@/hooks";
import { adhkarApi } from "@/services/endpoints";
import { radius, spacing } from "@/theme";
import type { AdhkarCategoryKey } from "@/types/tracker";
import { formatNumber } from "@/utils/format";
import type { IconName } from "@/components";

const ICONS: Record<AdhkarCategoryKey, IconName> = {
  morning: "sunny-outline",
  evening: "partly-sunny-outline",
  dailyDuas: "hand-left-outline",
  beforeSleep: "bed-outline",
  afterWaking: "alarm-outline",
  general: "infinite-outline",
};

export default function AdhkarCategories() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const nav = useSelectedDate();
  const res = useResource(() => adhkarApi.categories(nav.date), [nav.date]);

  return (
    <Screen back title={t("adhkar.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <AppText color="textMuted">{t("adhkar.subtitle")}</AppText>
        <DateNavigator date={nav.date} today={nav.today} onPrev={nav.prev} onNext={nav.next} onToday={nav.goToToday} />
        <Async res={res}>
          {(data) =>
            data.categories.length === 0 ? (
              <EmptyState icon="book-outline" title={t("adhkar.empty")} />
            ) : (
              <View style={{ gap: spacing.md }}>
                {data.categories.map((c, i) => {
                  const done = c.total > 0 && c.completed >= c.total;
                  return (
                    <Reveal key={c.key} delay={i * 50}>
                      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/(app)/adhkar/[category]", params: { category: c.key, date: nav.date } })}>
                        <Card style={{ gap: spacing.md }}>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                            <View style={{ width: 40, height: 40, borderRadius: radius.pill, backgroundColor: done ? colors.primary : colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
                              <Icon name={done ? "checkmark" : ICONS[c.key]} size={20} color={done ? colors.onPrimary : "primary"} />
                            </View>
                            <AppText variant="heading" style={{ flex: 1 }}>
                              {t(`adhkar.categories.${c.key}`)}
                            </AppText>
                            <AppText variant="label" color="textMuted">
                              {t("adhkar.progress", { done: formatNumber(c.completed, locale), total: formatNumber(c.total, locale) })}
                            </AppText>
                            <ForwardIcon />
                          </View>
                          <ProgressBar value={c.total ? (c.completed / c.total) * 100 : 0} />
                        </Card>
                      </Pressable>
                    </Reveal>
                  );
                })}
              </View>
            )
          }
        </Async>
      </View>
    </Screen>
  );
}
