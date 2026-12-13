import { useRouter } from "expo-router";
import { View } from "react-native";
import { AppText, Banner, Button, Card, Divider, Icon, OptionRow, Pill, Reveal, Screen, SectionTitle } from "@/components";
import { useDetectLocation } from "@/features/prayer/useDetectLocation";
import { useI18n } from "@/hooks";
import { usePrayerStore } from "@/store/prayerStore";
import { spacing } from "@/theme";
import { formatDate } from "@/utils/format";
import { offsetLabel } from "@/utils/zoned";

export default function LocationScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const location = usePrayerStore((s) => s.location);
  const { state, detect, openSettings } = useDetectLocation();
  const working = state.status === "working";
  const place = location ? [location.city, location.region, location.country].filter(Boolean).join(", ") || t("location.unnamed") : t("location.none");

  return (
    <Screen back title={t("location.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <Reveal>
          <Card variant={location ? "glow" : "default"} style={{ gap: spacing.md }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
              <Icon name="location" size={22} color="primary" />
              <AppText variant="label" color="textMuted" style={{ flex: 1 }}>
                {t("location.current")}
              </AppText>
              {location && <Pill tone="primary" label={t(location.mode === "AUTO" ? "location.auto" : "location.manual")} />}
            </View>
            <AppText variant="title">{place}</AppText>
            {location && (
              <View style={{ gap: spacing.sm }}>
                <Divider />
                <Row label={t("location.timezone")} value={`${location.timezone} (${offsetLabel(Date.now(), location.timezone)})`} />
                <Row label={t("location.lastUpdated")} value={formatDate(location.updatedAt, locale)} />
              </View>
            )}
          </Card>
        </Reveal>

        <View style={{ gap: spacing.sm }}>
          <SectionTitle title={t("location.mode")} />
          <OptionRow title={t("location.auto")} subtitle={t("location.autoHint")} selected={location?.mode === "AUTO"} onPress={() => void detect()} />
          <OptionRow title={t("location.manual")} subtitle={t("location.manualHint")} selected={location?.mode === "MANUAL"} onPress={() => router.push("/(app)/location/search")} />
        </View>

        {state.status === "denied" && (
          <View style={{ gap: spacing.sm }}>
            <Banner tone="info" message={state.canAskAgain ? t("location.deniedBody") : t("location.blockedBody")} />
            {state.canAskAgain ? <Button variant="secondary" icon="refresh" label={t("location.retry")} onPress={() => void detect()} /> : <Button variant="secondary" icon="settings-outline" label={t("location.openSettings")} onPress={openSettings} />}
            <Button variant="outline" label={t("location.useManual")} onPress={() => router.push("/(app)/location/search")} />
          </View>
        )}
        {state.status === "servicesOff" && <Banner tone="info" message={t("location.servicesOff")} />}
        {state.status === "failed" && <Banner message={state.message ? t(state.message) : t("location.failed")} />}
        {state.status === "ok" && <Banner tone="success" message={t("location.saved")} />}

        <View style={{ gap: spacing.sm }}>
          <Button icon="navigate" label={working ? t("location.detecting") : location?.mode === "AUTO" ? t("location.update") : t("location.detect")} loading={working} onPress={() => void detect()} />
          <Button variant="outline" icon="search" label={t("location.changeCity")} onPress={() => router.push("/(app)/location/search")} />
        </View>
      </View>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.md }}>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText variant="caption" style={{ flexShrink: 1 }} ltr>
        {value}
      </AppText>
    </View>
  );
}
