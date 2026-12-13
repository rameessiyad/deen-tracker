import { useEffect, type ReactNode } from "react";
import { ActivityIndicator, Pressable, View, type ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { useI18n, useTheme } from "@/hooks";
import { radius, spacing } from "@/theme";
import { formatDateKey } from "@/utils/date";
import { errorKey } from "@/utils/errors";
import { Button } from "./Button";
import { AppText, Banner, Icon, type IconName } from "./primitives";

/** Thin animated progress bar. `value` is 0–100. */
export function ProgressBar({ value, height = 8, tone = "primary" }: { value: number; height?: number; tone?: "primary" | "gold" }) {
  const { colors } = useTheme();
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(Math.max(0, Math.min(100, value)), { duration: 450, easing: Easing.out(Easing.cubic) });
  }, [value, w]);
  const style = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value) }} style={{ height, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, overflow: "hidden" }}>
      <Animated.View style={[{ height: "100%", borderRadius: radius.pill, backgroundColor: tone === "gold" ? colors.gold : colors.primary }, style]} />
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Circular progress with centered content. */
export function ProgressRing({ percent, size = 120, stroke = 10, tone = "primary", children }: { percent: number; size?: number; stroke?: number; tone?: "primary" | "gold"; children?: ReactNode }) {
  const { colors } = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(Math.max(0, Math.min(100, percent)) / 100, { duration: 500, easing: Easing.out(Easing.cubic) });
  }, [percent, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceAlt} strokeWidth={stroke} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={tone === "gold" ? colors.gold : colors.primary} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${c} ${c}`} animatedProps={props} />
      </Svg>
      {children}
    </View>
  );
}

export function IconButton({ icon, onPress, label, size = 22, disabled, tone = "text", filled }: { icon: IconName; onPress: () => void; label: string; size?: number; disabled?: boolean; tone?: "text" | "primary" | "danger" | "onPrimary"; filled?: boolean }) {
  const { colors } = useTheme();
  const color = tone === "onPrimary" ? colors.onPrimary : disabled ? colors.textMuted : colors[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: filled ? colors.primary : pressed ? colors.surfaceAlt : "transparent", opacity: disabled ? 0.45 : 1 })}
    >
      <Icon name={icon} size={size} color={color} />
    </Pressable>
  );
}

/** Previous / next day switcher. The next day is disabled once it would be in the future. */
export function DateNavigator({ date, today, onPrev, onNext, onToday }: { date: string; today: string; onPrev: () => void; onNext: () => void; onToday: () => void }) {
  const { t, locale, rtl } = useI18n();
  const isToday = date === today;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
      <IconButton icon={rtl ? "chevron-forward" : "chevron-back"} label={t("common.previousDay")} onPress={onPrev} />
      <Pressable onPress={onToday} disabled={isToday} accessibilityRole="button" accessibilityLabel={isToday ? undefined : t("common.goToToday")} style={{ flex: 1, alignItems: "center", paddingVertical: spacing.xs }}>
        <AppText variant="label" center>
          {isToday ? t("common.today") : formatDateKey(date, locale, "weekday")}
        </AppText>
        <AppText variant="caption" color={isToday ? "primary" : "textMuted"} center>
          {formatDateKey(date, locale, "dayMonth")}
        </AppText>
      </Pressable>
      <IconButton icon={rtl ? "chevron-back" : "chevron-forward"} label={t("common.nextDay")} onPress={onNext} disabled={date >= today} />
    </View>
  );
}

export function LoadingState() {
  const { colors } = useTheme();
  return (
    <View style={{ paddingVertical: spacing.xxxl, alignItems: "center" }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <View style={{ gap: spacing.md, paddingVertical: spacing.lg }}>
      <Banner message={t(errorKey(error))} />
      <Button variant="secondary" label={t("common.retry")} onPress={onRetry} />
    </View>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg }}>
      <View style={{ width: 64, height: 64, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={28} color="primary" />
      </View>
      <AppText variant="heading" center>
        {title}
      </AppText>
      {body && (
        <AppText color="textMuted" center>
          {body}
        </AppText>
      )}
      {action}
    </View>
  );
}

/** Renders loading / error / content for a `useResource` result. */
export function Async<T>({ res, children }: { res: { data?: T; error?: unknown; loading: boolean; reload: () => void }; children: (data: T) => ReactNode }) {
  if (res.data !== undefined) return <>{children(res.data)}</>;
  if (res.error) return <ErrorState error={res.error} onRetry={res.reload} />;
  return <LoadingState />;
}

export function Chip({ label, selected, onPress, icon, style }: { label: string; selected?: boolean; onPress: () => void; icon?: IconName; style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={[
        { flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.md, minHeight: 40, borderRadius: radius.pill, borderWidth: 1, borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primarySoft : colors.surface },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={16} color={selected ? "primary" : "textMuted"} />}
      <AppText variant="label" color={selected ? "primary" : "text"}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** Small confirmation that fades in after a successful save. */
export function SavedNote({ visible }: { visible: boolean }) {
  const { t } = useI18n();
  const o = useSharedValue(0);
  useEffect(() => {
    o.value = withTiming(visible ? 1 : 0, { duration: 220 });
  }, [visible, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View pointerEvents="none" style={[{ flexDirection: "row", alignItems: "center", gap: spacing.xs, alignSelf: "center" }, style]}>
      <Icon name="checkmark-circle" size={16} color="primary" />
      <AppText variant="caption" color="primary">
        {t("common.saved")}
      </AppText>
    </Animated.View>
  );
}

export function SectionTitle({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 32 }}>
      <AppText variant="heading">{title}</AppText>
      {trailing}
    </View>
  );
}
