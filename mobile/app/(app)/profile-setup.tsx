import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { AppText, Banner, Button, OptionRow, Reveal, Screen, SectionTitle } from "@/components";
import { useI18n } from "@/hooks";
import { prayerApi, userApi } from "@/services/endpoints";
import { useAuthStore } from "@/store/authStore";
import { usePrayerStore } from "@/store/prayerStore";
import { spacing } from "@/theme";
import type { Gender } from "@/types";
import type { Madhab } from "@/types/prayer";
import { errorKey } from "@/utils/errors";

/**
 * Shown once after registration, and once to existing users who have no gender / never chose a madhab.
 * Only the missing parts are asked and saved, so nothing already stored is ever overwritten.
 */
export default function ProfileSetup() {
  const router = useRouter();
  const { t } = useI18n();
  const user = useAuthStore((s) => s.user)!;
  const needGender = !user.gender;
  const needMadhab = !user.madhabSet;
  const [gender, setGender] = useState<Gender | null>(null);
  const [madhab, setMadhab] = useState<Madhab | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ready = (!needGender || gender) && (!needMadhab || madhab);

  const submit = async () => {
    if (!ready) return setError("setup.required");
    setBusy(true);
    setError(null);
    try {
      if (needGender && gender) useAuthStore.getState().setUser({ ...user, ...(await userApi.updateMe({ gender })) });
      if (needMadhab && madhab) {
        await prayerApi.updateSettings({ madhab });
        useAuthStore.getState().setUser({ ...useAuthStore.getState().user!, madhabSet: true });
        void usePrayerStore.getState().load(); // times, next prayer and alerts follow the madhab
      }
      router.replace("/(app)/(tabs)/home");
    } catch (e) {
      setError(errorKey(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={{ gap: spacing.xl, paddingTop: spacing.xl }}>
        <Reveal style={{ gap: spacing.xs }}>
          <AppText variant="title">{t("setup.title")}</AppText>
          <AppText color="textMuted">{t("setup.subtitle")}</AppText>
        </Reveal>
        {error && <Banner message={t(error)} />}
        {needGender && (
          <Reveal delay={60} style={{ gap: spacing.sm }}>
            <SectionTitle title={t("setup.genderTitle")} />
            <OptionRow title={t("setup.male")} selected={gender === "MALE"} onPress={() => setGender("MALE")} />
            <OptionRow title={t("setup.female")} selected={gender === "FEMALE"} onPress={() => setGender("FEMALE")} />
            <AppText variant="caption" color="textMuted">{t("setup.genderHint")}</AppText>
          </Reveal>
        )}
        {needMadhab && (
          <Reveal delay={120} style={{ gap: spacing.sm }}>
            <SectionTitle title={t("setup.madhabTitle")} />
            {(["HANAFI", "SHAFI"] as const).map((m) => (
              <OptionRow key={m} title={t(`prayerSettings.madhabs.${m}`)} subtitle={t(`prayerSettings.madhabHints.${m}`)} selected={madhab === m} onPress={() => setMadhab(m)} />
            ))}
            <AppText variant="caption" color="textMuted">{t("setup.madhabHint")}</AppText>
          </Reveal>
        )}
        <Button label={t("setup.continue")} loading={busy} disabled={!ready} onPress={() => void submit()} />
      </View>
    </Screen>
  );
}
