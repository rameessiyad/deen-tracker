import { useRouter } from "expo-router";
import { View } from "react-native";
import { AppText, Async, Card, DateNavigator, EmptyState, ForwardIcon, IconTile, PressScale, ProgressBar, Reveal, Screen } from "@/components";
import { useI18n, useResource, useSelectedDate } from "@/hooks";
import { adhkarApi } from "@/services/endpoints";
import { spacing } from "@/theme";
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
                      <PressScale label={t(`adhkar.categories.${c.key}`)} onPress={() => router.push({ pathname: "/(app)/adhkar/[category]", params: { category: c.key, date: nav.date } })}>
                        <Card style={{ gap: spacing.md }}>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                            <IconTile name={done ? "checkmark" : ICONS[c.key]} size={46} filled={done} />
                            <View style={{ flex: 1, gap: 2 }}>
                              <AppText variant="heading">{t(`adhkar.categories.${c.key}`)}</AppText>
                              <AppText variant="caption" color={done ? "primary" : "textMuted"}>
                                {t("adhkar.progress", { done: formatNumber(c.completed, locale), total: formatNumber(c.total, locale) })}
                              </AppText>
                            </View>
                            <ForwardIcon />
                          </View>
                          <ProgressBar value={c.total ? (c.completed / c.total) * 100 : 0} />
                        </Card>
                      </PressScale>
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
