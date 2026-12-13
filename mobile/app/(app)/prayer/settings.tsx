import { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { AppText, Banner, Button, Card, Divider, OptionRow, Reveal, SavedNote, Screen, SectionTitle, Stepper } from "@/components";
import { useI18n, useSavedFlash } from "@/hooks";
import { prayerApi } from "@/services/endpoints";
import { usePrayerStore } from "@/store/prayerStore";
import { spacing } from "@/theme";
import { CALC_METHODS, type PrayerKey, type PrayerSettings, type PrayerSettingsPatch } from "@/types/prayer";
import { errorKey } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

const KEYS: PrayerKey[] = ["FAJR", "SUNRISE", "DHUHR", "ASR", "MAGHRIB", "ISHA"];

export default function PrayerSettingsScreen() {
  const { t, locale } = useI18n();
  const settings = usePrayerStore((s) => s.settings);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { saved, flash } = useSavedFlash();

  // Taps update the screen immediately; the server call is batched so rapid +/- presses make one request.
  const pending = useRef<PrayerSettingsPatch>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flush = useCallback(async () => {
    const patch = pending.current;
    pending.current = {};
    try {
      const next = await prayerApi.updateSettings(patch);
      usePrayerStore.setState({ settings: next });
      flash();
      // Times changed: refetch them; the store bump then reschedules every prayer alert.
      await usePrayerStore.getState().load();
    } catch (e) {
      setError(errorKey(e));
      await usePrayerStore.getState().load();
    }
  }, [flash]);
  const save = useCallback(
    async (patch: PrayerSettingsPatch) => {
      setError(null);
      const cur = usePrayerStore.getState().settings;
      if (cur) usePrayerStore.setState({ settings: { ...cur, ...(patch.method ? { fajrAngle: null, ishaAngle: null, ishaInterval: null } : {}), ...patch, adjustments: { ...cur.adjustments, ...patch.adjustments } } as PrayerSettings });
      const p = pending.current;
      pending.current = { ...p, ...patch, adjustments: { ...p.adjustments, ...patch.adjustments } };
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), 500);
    },
    [flush],
  );

  if (!settings) return <Screen back title={t("prayerSettings.title")}><View /></Screen>;
  const n = (v: number) => formatNumber(v, locale);
  const moon = settings.method === "MOONSIGHTING_COMMITTEE";
  const sign = (v: number) => (v > 0 ? `+${n(v)}` : n(v));

  return (
    <Screen back title={t("prayerSettings.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <AppText color="textMuted">{t("prayerSettings.intro")}</AppText>
        {error && <Banner message={t(error)} />}

        <Reveal style={{ gap: spacing.sm }}>
          <SectionTitle title={t("prayerSettings.methodTitle")} trailing={<SavedNote visible={saved} />} />
          {CALC_METHODS.map((m) => (
            <OptionRow key={m} title={t(`prayerSettings.methods.${m}`)} subtitle={t(`prayerSettings.methodHints.${m}`)} selected={settings.method === m} onPress={() => settings.method !== m && void save({ method: m })} />
          ))}
        </Reveal>

        <View style={{ gap: spacing.sm }}>
          <SectionTitle title={t("prayerSettings.madhabTitle")} />
          {(["SHAFI", "HANAFI"] as const).map((m) => (
            <OptionRow key={m} title={t(`prayerSettings.madhabs.${m}`)} subtitle={t(`prayerSettings.madhabHints.${m}`)} selected={settings.madhab === m} onPress={() => settings.madhab !== m && void save({ madhab: m })} />
          ))}
          <AppText variant="caption" color="textMuted">
            {t("prayerSettings.madhabHint")}
          </AppText>
        </View>

        <Button variant="outline" icon={showAdvanced ? "chevron-up" : "options-outline"} label={t("prayerSettings.advanced")} onPress={() => setShowAdvanced((v) => !v)} />
        {showAdvanced && (
          <Reveal style={{ gap: spacing.md }}>
            <AppText variant="caption" color="textMuted">
              {t("prayerSettings.advancedHint")}
            </AppText>
            <Card style={{ gap: spacing.xs }}>
              <AppText variant="label">{t("prayerSettings.adjustments")}</AppText>
              <AppText variant="caption" color="textMuted">
                {t("prayerSettings.adjustmentsHint")}
              </AppText>
              {KEYS.map((k, i) => (
                <View key={k}>
                  {i > 0 && <Divider />}
                  <Stepper label={t(k === "SUNRISE" ? "prayerTimes.sunrise" : `salah.prayers.${k}`)} value={settings.adjustments[k]} min={-30} max={30} format={(v) => t("pcommon.minutesShort", { n: sign(v) })} onChange={(v) => void save({ adjustments: { [k]: v } })} />
                </View>
              ))}
            </Card>
            {!moon && (
              <Card style={{ gap: spacing.xs }}>
                <AngleStepper label={t("prayerSettings.fajrAngle")} settings={settings} field="fajrAngle" min={10} max={22} step={0.5} unit="deg" onSave={save} />
                <Divider />
                <AngleStepper label={t("prayerSettings.ishaAngle")} settings={settings} field="ishaAngle" min={10} max={22} step={0.5} unit="deg" onSave={save} />
                <Divider />
                <AngleStepper label={t("prayerSettings.ishaInterval")} settings={settings} field="ishaInterval" min={0} max={150} step={5} unit="min" onSave={save} />
                <Button variant="ghost" label={t("prayerSettings.reset")} onPress={() => void save({ fajrAngle: null, ishaAngle: null, ishaInterval: null, adjustments: { FAJR: 0, SUNRISE: 0, DHUHR: 0, ASR: 0, MAGHRIB: 0, ISHA: 0 } })} />
              </Card>
            )}
          </Reveal>
        )}
      </View>
    </Screen>
  );
}

function AngleStepper({ label, settings, field, min, max, step, unit, onSave }: { label: string; settings: PrayerSettings; field: "fajrAngle" | "ishaAngle" | "ishaInterval"; min: number; max: number; step: number; unit: "deg" | "min"; onSave: (p: PrayerSettingsPatch) => Promise<void> }) {
  const { t, locale } = useI18n();
  const override = settings[field];
  const base = settings.defaults[field];
  const value = override ?? base;
  const fmt = (v: number) => (unit === "deg" ? t("prayerSettings.degrees", { n: formatNumber(v, locale) }) : t("pcommon.minutesShort", { n: formatNumber(v, locale) }));
  return <Stepper label={label} value={value} min={min} max={max} step={step} format={fmt} hint={override == null ? t("prayerSettings.usingDefault") : t("prayerSettings.default", { value: fmt(base) })} onChange={(v) => void onSave({ [field]: v })} />;
}
