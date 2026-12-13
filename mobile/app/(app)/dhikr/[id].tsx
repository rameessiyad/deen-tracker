import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { AppText, Async, Banner, Button, Card, Chip, EmptyState, ProgressRing, SavedNote, Screen, TextField } from "@/components";
import { useI18n, useResource, useSavedFlash, useTheme } from "@/hooks";
import { toTarget } from "@/features/tracker/schemas";
import { dhikrApi } from "@/services/endpoints";
import { useDhikrStore } from "@/store/dhikrStore";
import { radius, spacing } from "@/theme";
import type { Dhikr } from "@/types/tracker";
import { errorKey } from "@/utils/errors";
import { formatNumber, toAsciiDigits } from "@/utils/format";

const PRESETS = [33, 100];

function Counter({ dhikr }: { dhikr: Dhikr }) {
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const hydrated = useDhikrStore((s) => s.hydrated);
  const progress = useDhikrStore((s) => s.progress[dhikr.id]);
  const storedTarget = useDhikrStore((s) => s.targets[dhikr.id]);
  const target = storedTarget !== undefined ? storedTarget : dhikr.targetCount;
  const count = progress?.count ?? 0;
  const reached = target !== null && count >= target;

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [customText, setCustomText] = useState("");
  const { saved, flash } = useSavedFlash(2200);
  const scale = useSharedValue(1);
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const save = async (p = useDhikrStore.getState().progress[dhikr.id], t0 = target) => {
    if (!p || p.count < 1 || saving) return;
    setSaving(true);
    setError(null);
    try {
      await dhikrApi.saveSession({ dhikrId: dhikr.id, count: p.count, targetCount: t0, date: p.date, clientId: p.clientId });
      useDhikrStore.getState().clear(dhikr.id);
      flash();
    } catch (e) {
      setError(errorKey(e)); // the count and clientId are kept, so "Save session" can safely retry
    } finally {
      setSaving(false);
    }
  };

  const tap = () => {
    if (saving || reached) return;
    scale.value = withSequence(withTiming(0.94, { duration: 70 }), withTiming(1, { duration: 120 }));
    const next = useDhikrStore.getState().increment(dhikr.id);
    if (target !== null && next >= target) void save();
  };

  const reset = () =>
    Alert.alert(t("dhikr.resetTitle"), t("dhikr.resetBody"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("dhikr.reset"), style: "destructive", onPress: () => useDhikrStore.getState().clear(dhikr.id) },
    ]);

  const chooseTarget = (v: number | null) => {
    useDhikrStore.getState().setTarget(dhikr.id, v);
    setCustomOpen(false);
    if (v !== null && count >= v) void save(useDhikrStore.getState().progress[dhikr.id], v);
  };

  const customValue = toTarget(customText);
  const customValid = customText.trim() !== "" && /^\d{1,7}$/.test(toAsciiDigits(customText.trim())) && customValue !== null && customValue >= 1 && customValue <= 1_000_000;

  useEffect(() => setError(null), [dhikr.id]);

  if (!hydrated) return null;
  const percent = target ? Math.min(100, (count / target) * 100) : count > 0 ? 100 : 0;

  return (
    <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
      <Card style={{ gap: spacing.sm, alignItems: "center" }}>
        {dhikr.arabic ? (
          <AppText variant="display" center style={{ writingDirection: "rtl", fontSize: 34, lineHeight: 56 }}>
            {dhikr.arabic}
          </AppText>
        ) : null}
        <AppText variant="heading" center>
          {dhikr.transliteration}
        </AppText>
        {dhikr.translation ? (
          <AppText color="textMuted" center>
            {dhikr.translation}
          </AppText>
        ) : null}
        {dhikr.source ? (
          <AppText variant="caption" color="gold" center>
            {`${t("dhikr.source")}: ${dhikr.source}`}
          </AppText>
        ) : null}
      </Card>

      {error && <Banner message={t(error)} />}

      <View style={{ alignItems: "center", gap: spacing.md }}>
        <ProgressRing percent={percent} size={248} stroke={12} tone={reached ? "gold" : "primary"}>
          <Animated.View style={pulse}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t("dhikr.tapToCount")}. ${formatNumber(count, locale)}`}
              onPress={tap}
              style={{ width: 200, height: 200, borderRadius: radius.pill, backgroundColor: reached ? colors.goldSoft : colors.primarySoft, alignItems: "center", justifyContent: "center", gap: spacing.xs }}
            >
              <AppText variant="display" color="primary" style={{ fontSize: 56, lineHeight: 64 }}>
                {formatNumber(count, locale)}
              </AppText>
              <AppText variant="caption" color="textMuted">
                {reached ? t("dhikr.targetReached") : target ? `${t("dhikr.target")}: ${formatNumber(target, locale)}` : t("dhikr.tapToCount")}
              </AppText>
            </Pressable>
          </Animated.View>
        </ProgressRing>
        <SavedNote visible={saved} />
        {saved && (
          <AppText variant="caption" color="primary" center>
            {t("dhikr.sessionSaved")}
          </AppText>
        )}
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="label">{t("dhikr.setTarget")}</AppText>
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
      </View>

      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Button variant="outline" icon="refresh" label={t("dhikr.reset")} disabled={count === 0 || saving} onPress={reset} />
        </View>
        <View style={{ flex: 1 }}>
          <Button icon="save-outline" label={t("dhikr.saveSession")} disabled={count === 0} loading={saving} onPress={() => void save()} />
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
