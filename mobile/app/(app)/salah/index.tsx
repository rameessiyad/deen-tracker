import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { AppText, Async, Banner, Button, Card, DateNavigator, Divider, ForwardIcon, Icon, IconTile, Pill, ProgressRing, Reveal, SavedNote, Screen, SectionTitle, type IconName } from "@/components";
import { useI18n, useResource, useSavedFlash, useSelectedDate, useTheme, useToday } from "@/hooks";
import { SalahDetailSheet, type SalahDetails } from "@/features/salah/DetailSheet";
import { salahApi } from "@/services/endpoints";
import { motion, radius, spacing } from "@/theme";
import { haptic } from "@/utils/haptics";
import { PRAYERS, type Prayer, type SalahDay, type SalahHistory, type SalahDayPrayer, type SalahStatus } from "@/types/tracker";
import { formatDateKey } from "@/utils/date";
import { errorKey } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

const PRAYER_ICONS: Record<Prayer, IconName> = {
  FAJR: "cloudy-night-outline",
  DHUHR: "sunny-outline",
  ASR: "partly-sunny-outline",
  MAGHRIB: "contrast-outline",
  ISHA: "moon-outline",
};

function StatusButton({ kind, active, label, onPress, disabled }: { kind: "COMPLETED" | "MISSED"; active: boolean; label: string; onPress: () => void; disabled?: boolean }) {
  const { colors } = useTheme();
  const done = kind === "COMPLETED";
  const p = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(active ? 1 : 0, { duration: motion.base });
  }, [active, p]);
  const on = done ? colors.primary : colors.danger;
  const style = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], ["rgba(0,0,0,0)", on]),
    borderColor: interpolateColor(p.value, [0, 1], [colors.border, on])
  }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active, disabled }} disabled={disabled} onPress={onPress} hitSlop={6}>
      <Animated.View style={[{ width: 46, height: 46, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", borderWidth: 1.5 }, style]}>
        <Icon name={done ? "checkmark" : "close"} size={22} color={active ? colors.onPrimary : done ? colors.primary : colors.danger} />
      </Animated.View>
    </Pressable>
  );
}

/** One prayer. The row tint animates between pending / prayed / missed. */
function PrayerRow({ item, busy, male, onChoose, onEditDetails }: { item: SalahDayPrayer; busy: boolean; male: boolean; onChoose: (s: "COMPLETED" | "MISSED") => void; onEditDetails: () => void }) {
  const { prayer, status } = item;
  const { t } = useI18n();
  const { colors } = useTheme();
  const name = t(`salah.prayers.${prayer}`);
  const v = useSharedValue(status === "COMPLETED" ? 1 : status === "MISSED" ? 2 : 0);
  useEffect(() => {
    v.value = withTiming(status === "COMPLETED" ? 1 : status === "MISSED" ? 2 : 0, { duration: motion.base + 60 });
  }, [status, v]);
  const style = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(v.value, [0, 1, 2], [colors.surface, colors.primarySoft, colors.dangerSoft]),
    borderColor: interpolateColor(v.value, [0, 1, 2], [colors.border, colors.primary + "55", colors.danger + "55"]),
  }));
  return (
    <Animated.View style={[{ flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1 }, style]}>
      <IconTile name={PRAYER_ICONS[prayer]} size={44} tone={status === "COMPLETED" ? "primary" : status === "MISSED" ? "danger" : "muted"} />
      <View style={{ flex: 1, gap: 4, alignItems: "flex-start" }}>
        <AppText variant="heading">{name}</AppText>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs }}>
          <Pill label={t(`salah.status.${status}`)} tone={status === "COMPLETED" ? "primary" : status === "MISSED" ? "danger" : "muted"} />
          {male && status === "COMPLETED" && (
            <Pressable accessibilityRole="button" accessibilityLabel={t("salahDetail.edit")} onPress={onEditDetails} hitSlop={8} style={{ flexDirection: "row", alignItems: "center", gap: 4, minHeight: 28 }}>
              <AppText variant="caption" color="primary">
                {item.place || item.manner ? [item.place && t(`salahDetail.${item.place}`), item.manner && t(`salahDetail.${item.manner}`)].filter(Boolean).join(" · ") : t("salahDetail.addDetails")}
              </AppText>
              <Icon name="create-outline" size={14} color="primary" />
            </Pressable>
          )}
        </View>
      </View>
      <StatusButton kind="MISSED" active={status === "MISSED"} label={t("salah.markMissed", { prayer: name })} onPress={() => onChoose("MISSED")} disabled={busy} />
      <StatusButton kind="COMPLETED" active={status === "COMPLETED"} label={t("salah.markPrayed", { prayer: name })} onPress={() => onChoose("COMPLETED")} disabled={busy} />
    </Animated.View>
  );
}

function Recent({ onSelect, refreshKey, date }: { onSelect: (d: string) => void; refreshKey: number; date: string }) {
  const { t, locale } = useI18n();
  const [pages, setPages] = useState<SalahHistory["days"]>([]);
  const [next, setNext] = useState<string | null | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const today = useToday();

  const load = useCallback(
    async (before: string | undefined, replace: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const r = await salahApi.history(before ?? today, 7);
        setPages((p) => (replace ? r.days : [...p, ...r.days]));
        setNext(r.nextBefore);
      } catch (e) {
        setError(e);
      } finally {
        setLoading(false);
      }
    },
    [today],
  );

  useEffect(() => {
    void load(undefined, true);
  }, [load, refreshKey]);

  return (
    <View style={{ gap: spacing.sm }}>
      <SectionTitle title={t("salah.recent")} />
      {error ? <Banner message={t(errorKey(error))} /> : null}
      <Card style={{ paddingVertical: spacing.xs }}>
        {pages.map((d, i) => (
          <View key={d.date}>
            {i > 0 && <Divider />}
            <Pressable accessibilityRole="button" onPress={() => onSelect(d.date)} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md }}>
              <View style={{ flex: 1 }}>
                <AppText variant="label" color={d.date === date ? "primary" : "text"}>
                  {formatDateKey(d.date, locale, "full")}
                </AppText>
              </View>
              <AppText color="textMuted">{`${formatNumber(d.completed, locale)}/${formatNumber(d.total, locale)}`}</AppText>
              <ForwardIcon />
            </Pressable>
          </View>
        ))}
        {pages.length === 0 && !loading && !error && (
          <AppText color="textMuted" style={{ paddingVertical: spacing.md }}>
            {t("salah.recentEmpty")}
          </AppText>
        )}
      </Card>
      {next ? <Button variant="ghost" label={t("common.loadMore")} loading={loading} onPress={() => void load(next, false)} /> : null}
    </View>
  );
}

export default function SalahScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const nav = useSelectedDate();
  const res = useResource(() => salahApi.day(nav.date), [nav.date]);
  const { saved, flash } = useSavedFlash();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Prayer | null>(null);
  const [historyKey, setHistoryKey] = useState(0);
  const inFlight = useRef(new Set<Prayer>());
  const [sheet, setSheet] = useState<{ prayer: Prayer; mode: "new" | "edit" } | null>(null);

  useEffect(() => setError(null), [nav.date]);

  /** Optimistic: the change shows instantly and rolls back if the server rejects it. */
  const apply = async (prayer: Prayer, status: SalahStatus, details?: SalahDetails) => {
    const day = res.data;
    if (!day || inFlight.current.has(prayer)) return;
    const before = day.prayers.find((p) => p.prayer === prayer)!;
    if (status === "COMPLETED") haptic.success();
    else haptic.tap();
    inFlight.current.add(prayer);
    setBusy(prayer);
    setError(null);
    const date = nav.date;
    const next: SalahDayPrayer = { prayer, status, place: status === "COMPLETED" ? (details ? details.place : before.place) : null, manner: status === "COMPLETED" ? (details ? details.manner : before.manner) : null };
    res.setData((d) => recount({ ...d, prayers: d.prayers.map((p) => (p.prayer === prayer ? next : p)) }));
    try {
      await salahApi.setStatus(date, prayer, status, details && status === "COMPLETED" ? details : undefined);
      flash();
      setHistoryKey((k) => k + 1);
    } catch (e) {
      res.setData((d) => recount({ ...d, prayers: d.prayers.map((p) => (p.prayer === prayer ? before : p)) }));
      setError(errorKey(e));
    } finally {
      inFlight.current.delete(prayer);
      setBusy(null);
    }
  };

  /** Tapping the active state clears it to pending. Male users get the details sheet when marking a prayer as prayed. */
  const choose = (prayer: Prayer, target: Exclude<SalahStatus, "PENDING">) => {
    const day = res.data;
    if (!day) return;
    const current = day.prayers.find((p) => p.prayer === prayer)!.status;
    if (target === "COMPLETED" && current !== "COMPLETED" && day.gender === "MALE") return setSheet({ prayer, mode: "new" });
    void apply(prayer, current === target ? "PENDING" : target);
  };

  return (
    <Screen back title={t("salah.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <DateNavigator date={nav.date} today={nav.today} onPrev={nav.prev} onNext={nav.next} onToday={nav.goToToday} />
        {error && <Banner message={t(error)} />}
        <Async res={res}>
          {(day) => (
            <View style={{ gap: spacing.lg }}>
              <Reveal>
                <Card variant="raised" style={{ alignItems: "center", gap: spacing.md, paddingVertical: spacing.xl }}>
                  <ProgressRing percent={day.percent} size={150} stroke={13} tone={day.completed === day.total ? "gold" : "primary"}>
                    <AppText variant="display" color={day.completed === day.total ? "gold" : "primary"} ltr>{`${formatNumber(day.completed, locale)}/${formatNumber(day.total, locale)}`}</AppText>
                    <AppText variant="caption" color="textMuted">
                      {t("salah.completedLabel")}
                    </AppText>
                  </ProgressRing>
                  <AppText color="textMuted" center style={{ paddingHorizontal: spacing.md }}>
                    {t(`salah.messages.${day.completed === 0 ? "none" : day.completed === day.total ? "all" : day.completed >= 3 ? "most" : "some"}`)}
                  </AppText>
                  <SavedNote visible={saved} />
                </Card>
              </Reveal>
              <View style={{ gap: spacing.sm }}>
                {PRAYERS.map((prayer, i) => (
                  <Reveal key={prayer} delay={60 + i * 45}>
                    <PrayerRow item={day.prayers.find((p) => p.prayer === prayer)!} male={day.gender === "MALE"} busy={busy === prayer} onChoose={(st) => choose(prayer, st)} onEditDetails={() => setSheet({ prayer, mode: "edit" })} />
                  </Reveal>
                ))}
              </View>
            </View>
          )}
        </Async>
        <Button variant="secondary" icon="stats-chart-outline" label={t("salah.statistics")} onPress={() => router.push("/(app)/salah/stats")} />
        <SalahDetailSheet
          visible={!!sheet}
          mode={sheet?.mode ?? "new"}
          prayerName={sheet ? t(`salah.prayers.${sheet.prayer}`) : ""}
          initial={{ place: res.data?.prayers.find((p) => p.prayer === sheet?.prayer)?.place ?? null, manner: res.data?.prayers.find((p) => p.prayer === sheet?.prayer)?.manner ?? null }}
          onClose={() => setSheet(null)}
          onConfirm={(d) => {
            const s = sheet;
            setSheet(null);
            if (s) void apply(s.prayer, "COMPLETED", d);
          }}
        />
        <Recent date={nav.date} refreshKey={historyKey} onSelect={nav.setDate} />
      </View>
    </Screen>
  );
}

function recount(d: SalahDay): SalahDay {
  const completed = d.prayers.filter((p) => p.status === "COMPLETED").length;
  const missed = d.prayers.filter((p) => p.status === "MISSED").length;
  return { ...d, completed, missed, percent: Math.round((completed / d.total) * 100) };
}
