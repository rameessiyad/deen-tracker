import { useRouter, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { AppText, Async, Card, ForwardIcon, Icon, ProgressBar, Reveal, Screen, type IconName } from "@/components";
import { useI18n, useResource, useTheme, useToday } from "@/hooks";
import { dashboardApi } from "@/services/endpoints";
import { useAuthStore } from "@/store/authStore";
import { radius, spacing } from "@/theme";
import type { Dashboard, SalahStatus } from "@/types/tracker";
import { formatNumber } from "@/utils/format";

function SummaryCard({ icon, title, href, children }: { icon: IconName; title: string; href: Href; children: ReactNode }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${t("common.open")}`} onPress={() => router.push(href)}>
      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <View style={{ width: 36, height: 36, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
            <Icon name={icon} size={20} color="primary" />
          </View>
          <AppText variant="heading" style={{ flex: 1 }}>
            {title}
          </AppText>
          <ForwardIcon />
        </View>
        {children}
      </Card>
    </Pressable>
  );
}

function PrayerDot({ name, status }: { name: string; status: SalahStatus }) {
  const { colors } = useTheme();
  const done = status === "COMPLETED";
  const missed = status === "MISSED";
  return (
    <View style={{ flex: 1, alignItems: "center", gap: spacing.xs }}>
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: radius.pill,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: done ? colors.primary : missed ? colors.dangerSoft : "transparent",
          borderWidth: done ? 0 : 1.5,
          borderColor: missed ? colors.danger : colors.border,
        }}
      >
        {done && <Icon name="checkmark" size={18} color={colors.onPrimary} />}
        {missed && <Icon name="close" size={16} color="danger" />}
      </View>
      <AppText variant="caption" color="textMuted" numberOfLines={1} center>
        {name}
      </AppText>
    </View>
  );
}

function Summary({ data }: { data: Dashboard }) {
  const { t, locale } = useI18n();
  const n = (v: number) => formatNumber(v, locale);
  const pct = (done: number, total: number) => (total > 0 ? (done / total) * 100 : 0);
  return (
    <View style={{ gap: spacing.lg }}>
      <Reveal>
        <SummaryCard icon="moon-outline" title={t("home.salahTitle")} href="/(app)/salah">
          <View style={{ flexDirection: "row", gap: spacing.xs }}>
            {data.salah.prayers.map((p) => (
              <PrayerDot key={p.prayer} name={t(`salah.prayers.${p.prayer}`)} status={p.status} />
            ))}
          </View>
          <ProgressBar value={data.salah.percent} />
          <AppText color="textMuted">{t("home.salahCount", { done: n(data.salah.completed), total: n(data.salah.total) })}</AppText>
        </SummaryCard>
      </Reveal>
      <Reveal delay={60}>
        <SummaryCard icon="radio-button-on-outline" title={t("home.dhikrTitle")} href="/(app)/dhikr">
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: spacing.sm }}>
            <AppText variant="display" color="primary">
              {n(data.dhikr.totalCount)}
            </AppText>
            <AppText color="textMuted">{t("home.dhikrToday")}</AppText>
          </View>
          <AppText variant="label" color="primary">
            {t("home.dhikrOpen")}
          </AppText>
        </SummaryCard>
      </Reveal>
      <Reveal delay={120}>
        <SummaryCard icon="book-outline" title={t("home.adhkarTitle")} href="/(app)/adhkar">
          <ProgressBar value={pct(data.adhkar.completed, data.adhkar.total)} />
          <AppText color="textMuted">{t("home.adhkarProgress", { done: n(data.adhkar.completed), total: n(data.adhkar.total) })}</AppText>
        </SummaryCard>
      </Reveal>
      <Reveal delay={180}>
        <SummaryCard icon="checkmark-done-outline" title={t("home.habitsTitle")} href="/(app)/habits">
          <ProgressBar value={data.habits.percent} tone="gold" />
          <AppText color="textMuted">{t("home.habitsProgress", { done: n(data.habits.completed), total: n(data.habits.total) })}</AppText>
        </SummaryCard>
      </Reveal>
    </View>
  );
}

export default function Home() {
  const { t } = useI18n();
  const user = useAuthStore((s) => s.user);
  const today = useToday();
  const res = useResource(() => dashboardApi.get(today), [today]);
  const firstName = user?.fullName.trim().split(/\s+/)[0] ?? "";

  return (
    <Screen bottomInset={false}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="title">{t("home.greeting", { name: firstName })}</AppText>
          <AppText color="textMuted">{t("home.subtitle")}</AppText>
        </View>
        <Async res={res}>{(data) => <Summary data={data} />}</Async>
      </View>
    </Screen>
  );
}
