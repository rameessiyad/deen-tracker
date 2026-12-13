import { useEffect, useRef } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { AppText } from "@/components";
import { useI18n, useMotion, useTheme } from "@/hooks";
import { spacing } from "@/theme";
import { formatNumber } from "@/utils/format";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface Props {
  count: number;
  target: number | null;
  /** Increments each time a round completes; triggers the celebration. Visual only. */
  celebrateKey: number;
  /** Increments each time the user resets; triggers the reset animation. Visual only. */
  resetKey: number;
  onTap: () => void;
  tapLabel: string;
  captionDone: string;
}

/**
 * The counter itself. `count` and `target` come straight from the store; every animation here is a side effect of
 * props/taps and never feeds back into the count, so rapid tapping cannot miss or double an increment.
 */
export function CounterDial({ count, target, celebrateKey, resetKey, onTap, tapLabel, captionDone }: Props) {
  const { colors, isDark, shadows } = useTheme();
  const { locale } = useI18n();
  const { reduced } = useMotion();
  const { width } = useWindowDimensions();
  const size = Math.round(Math.max(236, Math.min(310, width - 2 * spacing.xl - 24)));
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const disc = size - stroke * 2 - 22;

  // With no target the ring shows a gentle 33-bead cycle so it never looks empty.
  const fraction = target ? Math.min(1, count / target) : (count % 33) / 33;
  const prog = useSharedValue(fraction);
  const prev = useRef(fraction);
  useEffect(() => {
    const falling = fraction < prev.current;
    prev.current = fraction;
    prog.value = reduced ? fraction : withTiming(fraction, { duration: falling ? 260 : 140, easing: Easing.out(Easing.quad) });
  }, [fraction, prog, reduced]);
  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - prog.value) }));

  const press = useSharedValue(1);
  const pop = useSharedValue(1);
  const ripple = useSharedValue(1);
  const flash = useSharedValue(0);
  const resetFade = useSharedValue(1);

  const discStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));
  const numberStyle = useAnimatedStyle(() => ({ opacity: resetFade.value, transform: [{ scale: pop.value }] }));
  const rippleStyle = useAnimatedStyle(() => ({ opacity: (1 - ripple.value) * 0.4, transform: [{ scale: 1 + ripple.value * 0.16 }] }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  const first = useRef(true);
  useEffect(() => {
    if (first.current) return;
    if (reduced) return;
    flash.value = 1;
    flash.value = withTiming(0, { duration: 1100, easing: Easing.out(Easing.cubic) });
  }, [celebrateKey, flash, reduced]);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    resetFade.value = withSequence(withTiming(0.2, { duration: 100 }), withTiming(1, { duration: 200 }));
  }, [resetKey, resetFade, reduced]);

  const handleTap = () => {
    if (!reduced) {
      pop.value = withSequence(withTiming(1.04, { duration: 60 }), withTiming(1, { duration: 100 }));
      ripple.value = 0;
      ripple.value = withTiming(1, { duration: 480, easing: Easing.out(Easing.quad) });
    }
    onTap();
  };

  const edge = isDark ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.9)";
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center", alignSelf: "center" }}>
      {/* soft halo */}
      <View pointerEvents="none" style={{ position: "absolute", width: size - 6, height: size - 6, borderRadius: size, backgroundColor: colors.primarySoft }} />
      {/* Glow is a flat translucent ring: no elevation/shadow, so it can never be drawn above the count on Android. */}
      {count > 0 && <View pointerEvents="none" style={{ position: "absolute", width: size + 12, height: size + 12, borderRadius: size, backgroundColor: colors.primary + (isDark ? "1F" : "14") }} />}
      <Animated.View pointerEvents="none" style={[{ position: "absolute", width: size - stroke, height: size - stroke, borderRadius: size, borderWidth: 2, borderColor: colors.primary }, rippleStyle]} />

      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }} pointerEvents="none">
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={colors.primary} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${circ} ${circ}`} animatedProps={ringProps} />
      </Svg>
      {/* completion flash: a gold ring that expands and fades */}
      <Animated.View pointerEvents="none" style={[{ position: "absolute", width: size, height: size, borderRadius: size, borderWidth: stroke / 2, borderColor: colors.gold }, flashStyle]} />

      <Animated.View style={discStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${tapLabel}. ${formatNumber(count, locale)}`}
          accessibilityLiveRegion="polite"
          onPress={handleTap}
          onPressIn={() => {
            press.value = withTiming(0.965, { duration: 70 });
          }}
          onPressOut={() => {
            press.value = withTiming(1, { duration: 110 });
          }}
          style={[
            { width: disc, height: disc, borderRadius: disc / 2, backgroundColor: colors.surfaceRaised, alignItems: "center", justifyContent: "center", gap: 2, borderWidth: 1, borderColor: colors.border, borderTopColor: edge },
            shadows.raised,
          ]}
        >
          <Animated.View style={[{ alignItems: "center" }, numberStyle]}>
            <AppText variant="display" color="primary" ltr style={{ fontSize: count >= 1000 ? 52 : 64, lineHeight: 72, fontVariant: ["tabular-nums"] }}>
              {formatNumber(count, locale)}
            </AppText>
          </Animated.View>
          <AppText variant="label" color="textMuted" ltr>
            {target ? `${captionDone} ${formatNumber(target, locale)}` : tapLabel}
          </AppText>
        </Pressable>
      </Animated.View>
    </View>
  );
}
