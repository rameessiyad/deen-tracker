import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { AppText, Async, Banner, Button, Card, Chip, EmptyState, Icon, Pill, Reveal, SavedNote, Screen, TextField } from "@/components";
import { CounterDial } from "@/features/dhikr/CounterDial";
import { toTarget } from "@/features/tracker/schemas";
import { useI18n, useMotion, useResource, useSavedFlash, useTheme } from "@/hooks";
import { ApiError } from "@/services/api";
import { dhikrApi } from "@/services/endpoints";
import { useDhikrStore } from "@/store/dhikrStore";
import { radius, spacing } from "@/theme";
import type { Dhikr } from "@/types/tracker";
import { errorKey } from "@/utils/errors";
import { formatNumber, toAsciiDigits } from "@/utils/format";
import { haptic } from "@/utils/haptics";

const PRESETS = [33, 100];

/** Sends queued rounds to the server one at a time. Safe to call repeatedly; a retry reuses the same clientId. */
let flushing = false;
async function flushPending(): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    for (;;) {
      const p = useDhikrStore.getState().pending[0];
      if (!p) return;
      try {
        await dhikrApi.saveSession({ dhikrId: p.dhikrId, count: p.count, targetCount: p.targetCount, date: p.date, clientId: p.clientId });
      } catch (e) {
        // A dhikr that no longer exists can never be saved; drop it so it doesn't block the queue.
        if (e instanceof ApiError && e.code === "NOT_FOUND") {
          useDhikrStore.getState().removePending(p.clientId);
          continue;
        }
        throw e;
      }
      useDhikrStore.getState().removePending(p.clientId);
    }
  } finally {
    flushing = false;
  }
}

function Counter({ dhikr }: { dhikr: Dhikr }) {
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const { reduced } = useMotion();
  const hydrated = useDhikrStore((s) => s.hydrated);
  const count = useDhikrStore((s) => s.progress[dhikr.id]?.count ?? 0);
  const storedTarget = useDhikrStore((s) => s.targets[dhikr.id]);
  const queued = useDhikrStore((s) => s.pending.length);
  const target = storedTarget !== undefined ? storedTarget : dhikr.targetCount;

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [celebrate, setCelebrate] = useState(0);
  const [resets, setResets] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [showDone, setShowDone] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customText, setCustomText] = useState("");
  const { saved, flash } = useSavedFlash(2200);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentTarget = () => {
    const s = useDhikrStore.getState().targets[dhikr.id];
    return s !== undefined ? s : dhikr.targetCount;
  };

  const sync = async () => {
    setSaving(true);
    setError(null);
    try {
      await flushPending();
      flash();
    } catch (e) {
      setError(errorKey(e)); // the rounds stay queued on the device; "Save session" retries them
    } finally {
      setSaving(false);
    }
  };

  const finishRound = (targetCount: number | null, announce: boolean) => {
    if (!useDhikrStore.getState().complete(dhikr.id, targetCount)) return;
    if (announce) {
      haptic.success();
      setCelebrate((k) => k + 1);
      setRounds((r) => r + 1);
      setShowDone(true);
      if (doneTimer.current) clearTimeout(doneTimer.current);
      doneTimer.current = setTimeout(() => setShowDone(false), 2600);
    }
    void sync();
  };

  // Counting is a synchronous store update; nothing below can delay or drop a tap.
  const tap = () => {
    haptic.tap();
    const next = useDhikrStore.getState().increment(dhikr.id);
    const goal = currentTarget();
    if (goal !== null && next >= goal) finishRound(goal, true);
  };

  const reset = () =>
    Alert.alert(t("dhikr.resetTitle"), t("dhikr.resetBody"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("dhikr.reset"),
        style: "destructive",
        onPress: () => {
          useDhikrStore.getState().clear(dhikr.id);
          setResets((k) => k + 1);
          setShowDone(false);
        },
      },
    ]);

  const chooseTarget = (v: number | null) => {
    useDhikrStore.getState().setTarget(dhikr.id, v);
    setCustomOpen(false);
    const c = useDhikrStore.getState().progress[dhikr.id]?.count ?? 0;
    if (v !== null && c >= v) finishRound(v, true);
  };

  const customValue = toTarget(customText);
  const customValid = customText.trim() !== "" && /^\d{1,7}$/.test(toAsciiDigits(customText.trim())) && customValue !== null && customValue >= 1 && customValue <= 1_000_000;

  useEffect(() => {
    setError(null);
    if (useDhikrStore.getState().pending.length > 0) void sync(); // retry anything left from an earlier failure
    return () => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
    };
  }, [dhikr.id]);

  if (!hydrated) return null;
  const hasUnsaved = count > 0 || queued > 0;

  return (
    <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
      <Reveal>
        <Card variant="raised" style={{ gap: spacing.sm, alignItems: "center", paddingVertical: spacing.xl }}>
          {dhikr.arabic ? (
            <AppText center style={{ writingDirection: "rtl", fontSize: 36, lineHeight: 62, fontWeight: "600" }}>
              {dhikr.arabic}
            </AppText>
          ) : null}
          <AppText variant="heading" center color="primary">
            {dhikr.transliteration}
          </AppText>
          {dhikr.translation ? (
            <AppText color="textMuted" center>
              {dhikr.translation}
            </AppText>
          ) : null}
          {dhikr.source ? (
            <View style={{ marginTop: spacing.xs }}>
              <Pill tone="gold" label={`${t("dhikr.source")}: ${dhikr.source}`} />
            </View>
          ) : null}
        </Card>
      </Reveal>

      {error && <Banner message={t(error)} />}

      <Reveal delay={80} style={{ alignItems: "center", gap: spacing.md }}>
        <CounterDial count={count} target={target} celebrateKey={celebrate} resetKey={resets} onTap={tap} tapLabel={t("dhikr.tapToCount")} captionDone={t("dhikr.target")} />
        <View style={{ minHeight: 34, alignItems: "center", justifyContent: "center" }}>
          {showDone ? (
            <Animated.View entering={reduced ? undefined : FadeIn.duration(220)} exiting={reduced ? undefined : FadeOut.duration(220)} style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.goldSoft, borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
              <Icon name="sparkles" size={18} color="gold" />
              <AppText variant="label" color="gold">
                {t("dhikr.targetReached")}
                {rounds > 1 ? ` · ×${formatNumber(rounds, locale)}` : ""}
              </AppText>
            </Animated.View>
          ) : saved ? (
            <AppText variant="caption" color="primary" center>
              {t("dhikr.sessionSaved")}
            </AppText>
          ) : (
            <SavedNote visible={false} />
          )}
        </View>
      </Reveal>

      <Reveal delay={140}>
        <Card style={{ gap: spacing.md }}>
          <AppText variant="label" color="textMuted">
            {t("dhikr.setTarget")}
          </AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            {PRESETS.map((p) => (
              <Chip key={p} label={formatNumber(p, locale)} selected={target === p} onPress={() => chooseTarget(p)} />
            ))}
            <Chip label={t("dhikr.customTarget")} selected={customOpen || (target !== null && !PRESETS.includes(target))} onPress={() => setCustomOpen((o) => !o)} />
            <Chip label={t("dhikr.noTargetOption")} selected={target === null} onPress={() => chooseTarget(null)} />
          </View>
          {customOpen && (
            <View style={{ gap: spacing.sm }}>
              <TextField label={t("dhikr.target")} ltr keyboardType="number-pad" value={customText} onChangeText={setCustomText} maxLength={7} error={customText && !customValid ? t("form.targetInvalid") : undefined} />
              <Button variant="secondary" label={t("common.save")} disabled={!customValid} onPress={() => chooseTarget(customValue)} />
            </View>
          )}
        </Card>
      </Reveal>

      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Button variant="outline" icon="refresh" label={t("dhikr.reset")} disabled={count === 0} onPress={reset} />
        </View>
        <View style={{ flex: 1 }}>
          <Button icon="save-outline" label={t("dhikr.saveSession")} disabled={!hasUnsaved} loading={saving} onPress={() => (count > 0 ? finishRound(currentTarget(), false) : void sync())} />
        </View>
      </View>
    </View>
  );
}

export default function DhikrCounterScreen() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const list = useResource(() => dhikrApi.list(), []);
  return (
    <Screen back title={t("dhikr.title")}>
      <Async res={list}>
        {(data) => {
          const d = [...data.builtIn, ...data.custom].find((x) => x.id === id);
          return d ? <Counter dhikr={d} /> : <EmptyState icon="alert-circle-outline" title={t("errors.NOT_FOUND")} />;
        }}
      </Async>
    </Screen>
  );
}
