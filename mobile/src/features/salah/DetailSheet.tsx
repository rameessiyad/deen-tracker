import { useEffect, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { AppText, Button, Chip } from "@/components";
import { useI18n, useTheme } from "@/hooks";
import { radius, spacing } from "@/theme";
import type { SalahManner, SalahPlace } from "@/types/tracker";

export interface SalahDetails {
  place: SalahPlace | null;
  manner: SalahManner | null;
}

interface Props {
  visible: boolean;
  prayerName: string;
  /** "new" = marking a prayer as prayed, "edit" = changing details of an already completed one. */
  mode: "new" | "edit";
  initial: SalahDetails;
  onConfirm: (d: SalahDetails) => void;
  onClose: () => void;
}

const PLACES: SalahPlace[] = ["MASJID", "HOME"];
const MANNERS: SalahManner[] = ["JAMAAH", "SOLO"];

/** Bottom sheet for male users. Both questions are independent and optional; tapping a selected chip clears it. */
export function SalahDetailSheet({ visible, prayerName, mode, initial, onConfirm, onClose }: Props) {
  const { t, rtl } = useI18n();
  const { colors } = useTheme();
  const [place, setPlace] = useState<SalahPlace | null>(initial.place);
  const [manner, setManner] = useState<SalahManner | null>(initial.manner);

  useEffect(() => {
    if (visible) {
      setPlace(initial.place);
      setManner(initial.manner);
    }
  }, [visible, initial.place, initial.manner]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable accessibilityLabel={t("salahDetail.close")} onPress={onClose} style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" }}>
        {/* Inner Pressable swallows taps so only the dimmed area closes the sheet. */}
        <Pressable
          accessible={false}
          style={{ backgroundColor: colors.surfaceRaised, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.lg, direction: rtl ? "rtl" : "ltr" }}
        >
          <View style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          <View style={{ gap: 2 }}>
            <AppText variant="title">{t(mode === "new" ? "salahDetail.title" : "salahDetail.editTitle", { prayer: prayerName })}</AppText>
            <AppText color="textMuted">{t("salahDetail.subtitle")}</AppText>
          </View>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="label">{t("salahDetail.where")}</AppText>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              {PLACES.map((p) => (
                <Chip key={p} label={t(`salahDetail.${p}`)} selected={place === p} onPress={() => setPlace(place === p ? null : p)} style={{ flex: 1, justifyContent: "center", minHeight: 48 }} />
              ))}
            </View>
          </View>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="label">{t("salahDetail.how")}</AppText>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              {MANNERS.map((m) => (
                <Chip key={m} label={t(`salahDetail.${m}`)} selected={manner === m} onPress={() => setManner(manner === m ? null : m)} style={{ flex: 1, justifyContent: "center", minHeight: 48 }} />
              ))}
            </View>
          </View>
          <View style={{ gap: spacing.xs }}>
            <Button label={t(mode === "new" ? "salahDetail.confirm" : "salahDetail.saveChanges")} onPress={() => onConfirm({ place, manner })} />
            {mode === "new" && <Button variant="ghost" label={t("salahDetail.skip")} onPress={() => onConfirm({ place: null, manner: null })} />}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

