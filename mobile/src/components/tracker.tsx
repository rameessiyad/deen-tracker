import { useEffect, type ReactNode } from "react";
import { Pressable, View, type ViewStyle } from "react-native";
import Animated, { Easing, interpolateColor, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { useI18n, useMotion, useTheme } from "@/hooks";
import { motion, radius, spacing } from "@/theme";
import { formatDateKey } from "@/utils/date";
import { errorKey } from "@/utils/errors";
import { haptic } from "@/utils/haptics";
import { Button } from "./Button";
import { AppText, Banner, Icon, type IconName } from "./primitives";

const ease = Easing.out(Easing.cubic);

/** Thin animated progress bar. `value` is 0–100. */
export function ProgressBar({ value, height = 8, tone = "primary" }: { value: number; height?: number; tone?: "primary" | "gold" }) {
  const { colors } = useTheme();
  const { reduced } = useMotion();
  const w = useSharedValue(0);
  useEffect(() => {
    const v = Math.max(0, Math.min(100, value));
    w.value = reduced ? v : withTiming(v, { duration: motion.ring, easing: ease });
  }, [value, w, reduced]);
  const style = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value) }} style={{ height, borderRadius: radius.pill, backgroundColor: colors.track, overflow: "hidden" }}>
      <Animated.View style={[{ height: "100%", borderRadius: radius.pill, backgroundColor: tone === "gold" ? colors.gold : colors.primary }, style]} />
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Circular progress with centered content. Purely visual: it only reflects `percent`. */
export function ProgressRing({ percent, size = 120, stroke = 10, tone = "primary", children }: { percent: number; size?: number; stroke?: number; tone?: "primary" | "gold"; children?: ReactNode }) {
  const { colors } = useTheme();
  const { reduced } = useMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = useSharedValue(0);
  useEffect(() => {
    const v = Math.max(0, Math.min(100, percent)) / 100;
    p.value = reduced ? v : withTiming(v, { duration: motion.ring, easing: ease });
  }, [percent, p, reduced]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={tone === "gold" ? colors.gold : colors.primary} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${c} ${c}`} animatedProps={props} />
      </Svg>
      {children}
    </View>
  );
}

/** Card/row wrapper with a gentle press-in scale. */
export function PressScale({ onPress, children, style, label, disabled }: { onPress: () => void; children: ReactNode; style?: ViewStyle; label?: string; disabled?: boolean }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} onPressIn={() => (s.value = withTiming(0.975, { duration: motion.fast }))} onPressOut={() => (s.value = withTiming(1, { duration: motion.fast }))}>
      <Animated.View style={[a, style]}>{children}</Animated.View>
    </Pressable>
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
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: filled ? colors.primary : pressed ? colors.surfaceAlt : "transparent", opacity: disabled ? 0.4 : 1 })}
    >
      <Icon name={icon} size={size} color={color} />
    </Pressable>
  );
}

/** Animated completion mark: the ring fills and the check pops in. */
export function CheckBadge({ done, size = 34 }: { done: boolean; size?: number }) {
  const { colors } = useTheme();
  const { reduced } = useMotion();
  const p = useSharedValue(done ? 1 : 0);
  useEffect(() => {
    p.value = reduced ? (done ? 1 : 0) : withTiming(done ? 1 : 0, { duration: motion.base, easing: ease });
  }, [done, p, reduced]);
  const fill = useAnimatedStyle(() => ({ opacity: p.value }));
  const check = useAnimatedStyle(() => ({ opacity: p.value }));
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: done ? colors.primary : colors.border, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[{ position: "absolute", width: size - 4, height: size - 4, borderRadius: size / 2, backgroundColor: colors.primary }, fill]} />
      <Animated.View style={check}>
        <Icon name="checkmark" size={size * 0.6} color={colors.onPrimary} />
      </Animated.View>
    </View>
  );
}

/** Previous / next day switcher. The next day is disabled once it would be in the future. */
export function DateNavigator({ date, today, onPrev, onNext, onToday, allowFuture }: { date: string; today: string; onPrev: () => void; onNext: () => void; onToday: () => void; allowFuture?: boolean }) {
  const { t, locale, rtl } = useI18n();
  const { colors } = useTheme();
  const isToday = date === today;
  const nav = (fn: () => void) => () => {
    haptic.select();
    fn();
  };
  return (
    <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, padding: 4 }}>
      <IconButton icon={rtl ? "chevron-forward" : "chevron-back"} label={t("common.previousDay")} onPress={nav(onPrev)} />
      <Pressable onPress={isToday ? undefined : nav(onToday)} accessibilityRole="button" accessibilityLabel={isToday ? undefined : t("common.goToToday")} style={{ flex: 1, alignItems: "center", paddingVertical: 2 }}>
        <AppText variant="label" color={isToday ? "primary" : "text"} center>
          {isToday ? t("common.today") : formatDateKey(date, locale, "weekday")}
        </AppText>
        <AppText variant="caption" color="textMuted" center>
          {formatDateKey(date, locale, "dayMonth")}
        </AppText>
      </Pressable>
      <IconButton icon={rtl ? "chevron-back" : "chevron-forward"} label={t("common.nextDay")} onPress={nav(onNext)} disabled={!allowFuture && date >= today} />
    </View>
  );
}

/** Pulsing placeholder block. */
export function Skeleton({ height = 16, width = "100%", r = radius.sm }: { height?: number; width?: number | `${number}%`; r?: number }) {
  const { colors } = useTheme();
  const { reduced } = useMotion();
  const o = useSharedValue(0.55);
  useEffect(() => {
    if (reduced) return;
    o.value = withRepeat(withSequence(withTiming(1, { duration: 800 }), withTiming(0.55, { duration: 800 })), -1);
  }, [o, reduced]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ height, width, borderRadius: r, backgroundColor: colors.surfaceAlt }, a]} />;
}

export function LoadingState() {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="progressbar" style={{ gap: spacing.md, paddingVertical: spacing.sm }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, gap: spacing.md }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <Skeleton height={40} width={40} r={14} />
            <View style={{ flex: 1, gap: spacing.sm }}>
              <Skeleton height={14} width="55%" />
              <Skeleton height={10} width="35%" />
            </View>
          </View>
          <Skeleton height={8} r={4} />
        </View>
      ))}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <View style={{ gap: spacing.md, paddingVertical: spacing.lg }}>
      <Banner message={t(errorKey(error))} />
      <Button variant="secondary" icon="refresh" label={t("common.retry")} onPress={onRetry} />
    </View>
  );
}

/** Layered-circle illustration + message. */
export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg }}>
      <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: colors.primarySoft, opacity: 1, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm }}>
        <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
          <Icon name={icon} size={34} color="primary" />
        </View>
        <View style={{ position: "absolute", top: 6, right: 14, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.gold }} />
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
      onPress={() => {
        haptic.select();
        onPress();
      }}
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

function SegmentItem({ label, selected, onPress, icon }: { label: string; selected: boolean; onPress: () => void; icon?: IconName }) {
  const { colors, shadows } = useTheme();
  const p = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(selected ? 1 : 0, { duration: motion.base });
  }, [selected, p]);
  const a = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.value, [0, 1], ["transparent", colors.surfaceRaised]) }));
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={() => {
        if (!selected) haptic.select();
        onPress();
      }}
      style={{ flex: 1 }}
    >
      <Animated.View style={[{ minHeight: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: spacing.xs, paddingHorizontal: spacing.sm }, selected ? shadows.card : null, a]}>
        {icon && <Icon name={icon} size={16} color={selected ? "primary" : "textMuted"} />}
        <AppText variant="label" color={selected ? "primary" : "textMuted"} numberOfLines={1}>
          {label}
        </AppText>
      </Animated.View>
    </Pressable>
  );
}

/** Two-to-four option switch (tracking type, history tabs). */
export function Segmented<K extends string>({ options, value, onChange }: { options: { key: K; label: string; icon?: IconName }[]; value: K; onChange: (k: K) => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: "row", backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, padding: 4, gap: 4 }}>
      {options.map((o) => (
        <SegmentItem key={o.key} label={o.label} icon={o.icon} selected={o.key === value} onPress={() => onChange(o.key)} />
      ))}
    </View>
  );
}

/** Small confirmation that fades in after a successful save. */
export function SavedNote({ visible }: { visible: boolean }) {
  const { t } = useI18n();
  const o = useSharedValue(0);
  useEffect(() => {
    o.value = withTiming(visible ? 1 : 0, { duration: motion.base });
  }, [visible, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value, }));
  return (
    <Animated.View pointerEvents="none" style={[{ flexDirection: "row", alignItems: "center", gap: spacing.xs, alignSelf: "center", minHeight: 18 }, style]}>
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
      <AppText variant="label" color="textMuted">
        {title}
      </AppText>
      {trailing}
    </View>
  );
}


