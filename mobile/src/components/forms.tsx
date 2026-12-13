import type { ReactNode } from "react";
import { Pressable, Switch, View } from "react-native";
import { useI18n, useTheme } from "@/hooks";
import { radius, spacing } from "@/theme";
import { haptic } from "@/utils/haptics";
import { AppText, ForwardIcon, Icon, IconTile, type IconName } from "./primitives";
import { IconButton } from "./tracker";

/** Label (+ optional hint) with a themed switch. The whole row toggles, so the target is large. */
export function ToggleRow({ label, hint, value, onChange, disabled }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => {
        haptic.select();
        onChange(!value);
      }}
      style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 52, opacity: disabled ? 0.5 : 1 }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <AppText>{label}</AppText>
        {hint ? (
          <AppText variant="caption" color="textMuted">
            {hint}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: colors.track, true: colors.primary }}
        thumbColor={value ? colors.onPrimary : colors.surfaceRaised}
        ios_backgroundColor={colors.track}
      />
    </Pressable>
  );
}

/** Tappable settings row: icon, title, current value, chevron. */
export function LinkRow({ icon, title, value, onPress, tone = "primary" }: { icon: IconName; title: string; value?: string; onPress: () => void; tone?: "primary" | "gold" }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${title}, ${value}` : title} onPress={onPress} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md, opacity: pressed ? 0.7 : 1 })}>
      <IconTile name={icon} size={38} tone={tone} />
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="label">{title}</AppText>
        {value ? (
          <AppText variant="caption" color="textMuted" numberOfLines={2}>
            {value}
          </AppText>
        ) : null}
      </View>
      <ForwardIcon />
    </Pressable>
  );
}

/** Single-choice row with a calm glow on the selected option. */
export function OptionRow({ title, subtitle, selected, onPress, trailing }: { title: string; subtitle?: string; selected: boolean; onPress: () => void; trailing?: ReactNode }) {
  const { colors, glowSoft } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={() => {
        if (!selected) haptic.select();
        onPress();
      }}
      style={[
        { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, minHeight: 56, borderRadius: radius.md, borderWidth: 1.5, borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primarySoft : colors.surface },
        selected ? glowSoft : null,
      ]}
    >
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="label" color={selected ? "primary" : "text"}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color="textMuted">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
      <Icon name={selected ? "radio-button-on" : "radio-button-off"} size={22} color={selected ? "primary" : "textMuted"} />
    </Pressable>
  );
}

/** − value + control for small whole-number settings (minutes, angles). */
export function Stepper({ label, value, onChange, min, max, step = 1, format, hint }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; format?: (v: number) => string; hint?: string }) {
  const { t } = useI18n();
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 10) / 10));
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 52 }}>
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="label">{label}</AppText>
        {hint ? (
          <AppText variant="caption" color="textMuted">
            {hint}
          </AppText>
        ) : null}
      </View>
      <IconButton icon="remove-circle-outline" label={`${t("pcommon.decrease")} ${label}`} onPress={() => onChange(clamp(value - step))} disabled={value <= min} tone="primary" />
      <AppText variant="label" style={{ minWidth: 52, textAlign: "center" }} center>
        {format ? format(value) : String(value)}
      </AppText>
      <IconButton icon="add-circle-outline" label={`${t("pcommon.increase")} ${label}`} onPress={() => onChange(clamp(value + step))} disabled={value >= max} tone="primary" />
    </View>
  );
}
