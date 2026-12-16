import { useRouter, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { AppText, Async, Card, ForwardIcon, Icon, IconButton, IconTile, PressScale, ProgressRing, Reveal, Screen } from "@/components";
import { HeaderBackdrop } from "@/features/home/HeaderBackdrop";
import { PrayerCard } from "@/features/prayer/PrayerCard";
import { useI18n, useResource, useTheme, useToday } from "@/hooks";
import { dashboardApi } from "@/services/endpoints";
import { useAuthStore } from "@/store/authStore";
import { radius, spacing } from "@/theme";
import type { Dashboard, SalahStatus } from "@/types/tracker";
import { formatDateKey } from "@/utils/date";
import { formatNumber } from "@/utils/format";

function PrayerDot({ name, status }: { name: string; status: SalahStatus }) {
  const { colors } = useTheme();
  const done = status === "COMPLETED";
  const missed = status === "MISSED";
  return (
    <View style={{ flex: 1, alignItems: "center", gap: 6 }}>
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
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
      <AppText variant="caption" color={done ? "primary" : "textMuted"} numberOfLines={1} center>
        {name}
      </AppText>
    </View>
  );
}

function MiniCard({ icon, title, value, caption, percent, tone, href }: { icon: Parameters<typeof IconTile>[0]["name"]; title: string; value: string; caption: string; percent: number; tone: "primary" | "gold"; href: Href }) {
  const router = useRouter();
  return (
    <View style={{ flex: 1 }}>
      <PressScale label={`${title}. ${caption}`} onPress={() => router.push(href)}>
        <Card style={{ gap: spacing.md, minHeight: 168 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <IconTile name={icon} size={36} tone={tone} />
            <ForwardIcon size={18} />
          </View>
          <View style={{ alignItems: "center" }}>
            <ProgressRing percent={percent} size={72} stroke={7} tone={tone}>
              <AppText variant="label">{value}</AppText>
            </ProgressRing>
          </View>
          <View style={{ gap: 2 }}>
            <AppText variant="label" numberOfLines={1}>
              {title}
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={2}>
              {caption}
            </AppText>
          </View>
        </Card>
      </PressScale>
    </View>
  );
}

function Summary({ data }: { data: Dashboard }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const n = (v: number) => formatNumber(v, locale);
  const { glowSoft: glow } = useTheme();
  const pct = (done: number, total: number) => (total > 0 ? (done / total) * 100 : 0);
  return (
    <View style={{ gap: spacing.lg }}>
      <Reveal>
        <PressScale label={t("home.salahTitle")} onPress={() => router.push("/(app)/salah")}>
          <Card variant="raised" style={{ gap: spacing.lg }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}>
              <ProgressRing percent={data.salah.percent} size={92} stroke={9}>
                <AppText variant="heading" color="primary">{`${n(data.salah.completed)}/${n(data.salah.total)}`}</AppText>
              </ProgressRing>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="heading">{t("home.salahTitle")}</AppText>
                <AppText color="textMuted">{t("home.salahCount", { done: n(data.salah.completed), total: n(data.salah.total) })}</AppText>
              </View>
              <ForwardIcon />
            </View>
            <View style={{ flexDirection: "row", gap: spacing.xs }}>
              {data.salah.prayers.map((p) => (
                <PrayerDot key={p.prayer} name={t(`salah.prayers.${p.prayer}`)} status={p.status} />
              ))}
            </View>
          </Card>
        </PressScale>
      </Reveal>

      <Reveal delay={70}>
        <PressScale label={t("home.dhikrTitle")} onPress={() => router.push("/(app)/dhikr")}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <View style={glow}>
              <IconTile name="radio-button-on" size={48} filled />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="label" color="textMuted">
                {t("home.dhikrTitle")} · {t("home.dhikrToday")}
              </AppText>
              <AppText variant="display" color="primary" style={{ fontSize: 34, lineHeight: 40 }}>
                {n(data.dhikr.totalCount)}
              </AppText>
            </View>
            <View style={{ alignItems: "flex-end", gap: 2 }}>
              <AppText variant="label" color="primary">
                {t("home.dhikrOpen")}
              </AppText>
            </View>
            <ForwardIcon />
          </Card>
        </PressScale>
      </Reveal>

      <Reveal delay={140} style={{ flexDirection: "row", gap: spacing.md }}>
        <MiniCard
          icon="book"
          title={t("home.adhkarTitle")}
          value={`${n(data.adhkar.completed)}/${n(data.adhkar.total)}`}
          caption={t("home.adhkarProgress", { done: n(data.adhkar.completed), total: n(data.adhkar.total) })}
          percent={pct(data.adhkar.completed, data.adhkar.total)}
          tone="primary"
          href="/(app)/adhkar"
        />
        <MiniCard
          icon="checkmark-done"
          title={t("home.habitsTitle")}
          value={`${n(data.habits.completed)}/${n(data.habits.total)}`}
          caption={t("home.habitsProgress", { done: n(data.habits.completed), total: n(data.habits.total) })}
          percent={data.habits.percent}
          tone="gold"
          href="/(app)/habits"
        />
      </Reveal>

      <Reveal delay={200}>
        <PressScale label={t("stats.open")} onPress={() => router.push("/(app)/stats")}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <IconTile name="stats-chart" size={40} tone="gold" />
            <View style={{ flex: 1 }}>
              <AppText variant="label">{t("stats.open")}</AppText>
              <AppText variant="caption" color="textMuted">{t("stats.openHint")}</AppText>
            </View>
            <ForwardIcon />
          </Card>
        </PressScale>
      </Reveal>
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const today = useToday();
  const res = useResource(() => dashboardApi.get(today), [today]);
  const firstName = user?.fullName.trim().split(/\s+/)[0] ?? "";
  const initial = Array.from(firstName)[0]?.toUpperCase() ?? "";

  const header: ReactNode = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="caption" color="gold">
          {formatDateKey(today, locale, "full")}
        </AppText>
        <AppText variant="title" numberOfLines={2}>
          {t("home.greeting", { name: firstName })}
        </AppText>
      </View>
      <IconButton icon="notifications-outline" label={t("reminders.title")} onPress={() => router.push("/(app)/notifications")} />
      <Pressable accessibilityRole="button" accessibilityLabel={t("profile.title")} onPress={() => router.push("/(app)/(tabs)/profile")} style={{ width: 46, height: 46, borderRadius: radius.pill, backgroundColor: colors.primarySoft, borderWidth: 1.5, borderColor: colors.gold, alignItems: "center", justifyContent: "center" }}>
        <AppText variant="heading" color="primary">
          {initial}
        </AppText>
      </Pressable>
    </View>
  );

  return (
    <Screen bottomInset={false} backdrop={<HeaderBackdrop />}>
      <View style={{ gap: spacing.xl, paddingTop: spacing.lg }}>
        {header}
        <Reveal>
          <PrayerCard />
        </Reveal>
        <Async res={res}>{(data) => <Summary data={data} />}</Async>
      </View>
    </Screen>
  );
}
