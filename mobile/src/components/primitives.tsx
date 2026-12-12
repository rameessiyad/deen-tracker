import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { Text, View, type TextProps, type ViewProps, type ViewStyle } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useI18n, useTheme } from "@/hooks";
import { radius, shadows, spacing, typography, type Palette, type TypographyVariant } from "@/theme";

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

export function Card({ style, children, ...rest }: ViewProps & { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View
      {...rest}
      style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg }, shadows.card, style]}
    >
      {children}
    </View>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border }} />;
}

/** Subtle staggered entrance. */
export function Reveal({ delay = 0, style, children }: { delay?: number; style?: ViewStyle; children: ReactNode }) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(380)} style={style}>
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
