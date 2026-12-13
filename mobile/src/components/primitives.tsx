import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { Text, View, type TextProps, type ViewProps, type ViewStyle } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useI18n, useMotion, useTheme } from "@/hooks";
import { motion, radius, spacing, typography, type Palette, type TypographyVariant } from "@/theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: keyof Palette | string }) {
  const { colors } = useTheme();
  const resolved = color ? (color in colors ? colors[color as keyof Palette] : color) : colors.text;
  return <Ionicons name={name} size={size} color={resolved} />;
}

/** Chevron that points toward "forward" in both LTR and RTL layouts. */
export function ForwardIcon({ size = 20, color = "textMuted" }: { size?: number; color?: keyof Palette }) {
  const { rtl } = useI18n();
  return <Icon name={rtl ? "chevron-back" : "chevron-forward"} size={size} color={color} />;
}
export function BackIcon({ size = 24 }: { size?: number }) {
  const { rtl } = useI18n();
  return <Icon name={rtl ? "arrow-forward" : "arrow-back"} size={size} />;
}

type TextColor = "text" | "textMuted" | "primary" | "danger" | "gold" | "onPrimary";
interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: TextColor;
  center?: boolean;
  /** Force left-to-right content (phone numbers, emails) while keeping RTL alignment. */
  ltr?: boolean;
}

export function AppText({ variant = "body", color = "text", center, ltr, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  const { rtl } = useI18n();
  return (
    <Text
      {...rest}
      style={[
        typography[variant],
        { color: colors[color], textAlign: center ? "center" : rtl ? "right" : "left", writingDirection: ltr ? "ltr" : rtl ? "rtl" : "ltr" },
        style,
      ]}
    />
  );
}

type CardVariant = "default" | "raised" | "tinted" | "flat" | "glow";

/**
 * Surface hierarchy: background < default < raised. In light mode depth comes from a soft shadow, in dark mode from
 * lighter layers and a visible hairline border. `tinted` is the emerald-soft highlight card, `flat` has no shadow.
 */
export function Card({ style, children, variant = "default", ...rest }: ViewProps & { children: ReactNode; variant?: CardVariant }) {
  const { colors, shadows, isDark, glow } = useTheme();
  const bg = variant === "raised" || variant === "glow" ? colors.surfaceRaised : variant === "tinted" ? colors.primarySoft : colors.surface;
  const border = variant === "tinted" || variant === "glow" ? (isDark ? colors.primary + "66" : colors.primary + "40") : colors.border;
  return (
    <View
      {...rest}
      style={[
        { backgroundColor: bg, borderRadius: radius.lg, borderWidth: 1, borderColor: border, padding: spacing.lg },
        variant === "glow" ? glow : variant === "raised" ? shadows.raised : variant === "flat" || variant === "tinted" ? null : shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Rounded icon container used for module and row icons. */
export function IconTile({ name, size = 40, tone = "primary", filled }: { name: IconName; size?: number; tone?: "primary" | "gold" | "danger" | "muted"; filled?: boolean }) {
  const { colors } = useTheme();
  const fg = tone === "gold" ? colors.gold : tone === "danger" ? colors.danger : tone === "muted" ? colors.textMuted : colors.primary;
  const bg = tone === "gold" ? colors.goldSoft : tone === "danger" ? colors.dangerSoft : tone === "muted" ? colors.surfaceAlt : colors.primarySoft;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.34, backgroundColor: filled ? fg : bg, alignItems: "center", justifyContent: "center" }}>
      <Ionicons name={name} size={size * 0.5} color={filled ? colors.onPrimary : fg} />
    </View>
  );
}

/** Small status label (completed / missed / pending). */
export function Pill({ label, tone = "muted" }: { label: string; tone?: "primary" | "danger" | "gold" | "muted" }) {
  const { colors } = useTheme();
  const fg = tone === "primary" ? colors.primary : tone === "danger" ? colors.danger : tone === "gold" ? colors.gold : colors.textMuted;
  const bg = tone === "primary" ? colors.primarySoft : tone === "danger" ? colors.dangerSoft : tone === "gold" ? colors.goldSoft : colors.surfaceAlt;
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: spacing.sm + 2, paddingVertical: 3 }}>
      <Text style={{ color: fg, fontSize: 12, lineHeight: 16, fontWeight: "600" }}>{label}</Text>
    </View>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border }} />;
}

/** Entrance: a short fade only (no movement, scale or spring). Skipped when the OS asks for reduced motion. */
export function Reveal({ delay = 0, style, children }: { delay?: number; style?: ViewStyle; children: ReactNode }) {
  const { reduced } = useMotion();
  return (
    <Animated.View entering={reduced ? undefined : FadeIn.delay(Math.min(delay, 120)).duration(motion.base)} style={style}>
      {children}
    </Animated.View>
  );
}

export function Banner({ tone = "error", message }: { tone?: "error" | "info" | "success"; message: string }) {
  const { colors } = useTheme();
  const bg = tone === "error" ? colors.dangerSoft : tone === "success" ? colors.primarySoft : colors.goldSoft;
  const fg = tone === "error" ? "danger" : tone === "success" ? "primary" : "gold";
  const icon: IconName = tone === "error" ? "alert-circle" : tone === "success" ? "checkmark-circle" : "information-circle";
  return (
    <View accessibilityRole="alert" style={{ flexDirection: "row", gap: spacing.sm, alignItems: "flex-start", backgroundColor: bg, borderRadius: radius.md, padding: spacing.md }}>
      <Icon name={icon} size={20} color={fg} />
      <AppText variant="caption" color={fg} style={{ flex: 1 }}>
        {message}
      </AppText>
    </View>
  );
}

export function Logo({ size = 88 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 3,
        borderColor: colors.gold,
      }}
    >
      <Ionicons name="moon" size={size * 0.46} color={colors.onPrimary} />
    </View>
  );
}
