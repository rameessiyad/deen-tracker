import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { AppText, Async, Banner, Button, Card, DateNavigator, Divider, ForwardIcon, Icon, ProgressRing, Reveal, SavedNote, Screen, SectionTitle } from "@/components";
import { useI18n, useResource, useSavedFlash, useSelectedDate, useTheme, useToday } from "@/hooks";
import { salahApi } from "@/services/endpoints";
import { radius, spacing } from "@/theme";
import { PRAYERS, type Prayer, type SalahDay, type SalahHistory, type SalahStatus } from "@/types/tracker";
import { formatDateKey } from "@/utils/date";
import { errorKey } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

function StatusButton({ kind, active, label, onPress, disabled }: { kind: "COMPLETED" | "MISSED"; active: boolean; label: string; onPress: () => void; disabled?: boolean }) {
  const { colors } = useTheme();
  const done = kind === "COMPLETED";
  const bg = active ? (done ? colors.primary : colors.danger) : "transparent";
  const border = active ? bg : colors.border;
  const fg = active ? colors.onPrimary : done ? colors.primary : colors.danger;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={{ width: 46, height: 46, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: bg, borderWidth: 1.5, borderColor: border }}
    >
      <Icon name={done ? "checkmark" : "close"} size={22} color={fg} />
    </Pressable>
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

  useEffect(() => setError(null), [nav.date]);

  /** Optimistic: the tap shows instantly and rolls back if the server rejects it. Tapping the active state clears it to pending. */
  const choose = async (prayer: Prayer, target: Exclude<SalahStatus, "PENDING">) => {
    const day = res.data;
    if (!day || inFlight.current.has(prayer)) return;
    const current = day.prayers.find((p) => p.prayer === prayer)!.status;
    const status: SalahStatus = current === target ? "PENDING" : target;
    inFlight.current.add(prayer);
    setBusy(prayer);
    setError(null);
    const date = nav.date;
    res.setData((d) => recount({ ...d, prayers: d.prayers.map((p) => (p.prayer === prayer ? { ...p, status } : p)) }));
    try {
      await salahApi.setStatus(date, prayer, status);
      flash();
      setHistoryKey((k) => k + 1);
    } catch (e) {
      res.setData((d) => recount({ ...d, prayers: d.prayers.map((p) => (p.prayer === prayer ? { ...p, status: current } : p)) }));
      setError(errorKey(e));
    } finally {
      inFlight.current.delete(prayer);
      setBusy(null);
    }
  };

  return (
    <Screen back title={t("salah.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <DateNavigator date={nav.date} today={nav.today} onPrev={nav.prev} onNext={nav.next} onToday={nav.goToToday} />
        <AppText variant="caption" color="textMuted" center>
          {formatDateKey(nav.date, locale, "full")}
        </AppText>
        {error && <Banner message={t(error)} />}
        <Async res={res}>
          {(day) => (
            <View style={{ gap: spacing.lg }}>
              <Reveal>
                <Card style={{ alignItems: "center", gap: spacing.md }}>
                  <ProgressRing percent={day.percent} size={132}>
                    <AppText variant="title" color="primary">{`${formatNumber(day.completed, locale)}/${formatNumber(day.total, locale)}`}</AppText>
                  </ProgressRing>
                  <AppText color="textMuted" center>
                    {t(`salah.messages.${day.completed === 0 ? "none" : day.completed === day.total ? "all" : day.completed >= 3 ? "most" : "some"}`)}
                  </AppText>
                  <SavedNote visible={saved} />
                </Card>
              </Reveal>
              <Reveal delay={80}>
                <Card style={{ paddingVertical: spacing.xs }}>
                  {PRAYERS.map((prayer, i) => {
                    const status = day.prayers.find((p) => p.prayer === prayer)!.status;
                    const name = t(`salah.prayers.${prayer}`);
                    return (
                      <View key={prayer}>
                        {i > 0 && <Divider />}
                        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md }}>
                          <View style={{ flex: 1 }}>
                            <AppText variant="heading">{name}</AppText>
                            <AppText variant="caption" color={status === "COMPLETED" ? "primary" : status === "MISSED" ? "danger" : "textMuted"}>
                              {t(`salah.status.${status}`)}
                            </AppText>
                          </View>
                          <StatusButton kind="MISSED" active={status === "MISSED"} label={t("salah.markMissed", { prayer: name })} onPress={() => void choose(prayer, "MISSED")} disabled={busy === prayer} />
                          <StatusButton kind="COMPLETED" active={status === "COMPLETED"} label={t("salah.markPrayed", { prayer: name })} onPress={() => void choose(prayer, "COMPLETED")} disabled={busy === prayer} />
                        </View>
                      </View>
                    );
                  })}
                </Card>
              </Reveal>
            </View>
          )}
        </Async>
        <Button variant="secondary" icon="stats-chart-outline" label={t("salah.statistics")} onPress={() => router.push("/(app)/salah/stats")} />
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
