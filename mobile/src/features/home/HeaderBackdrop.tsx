import { View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Pattern, Rect, Stop } from "react-native-svg";
import { useTheme } from "@/hooks";

const HEIGHT = 300;
const TILE = 64;

/**
 * Quiet emerald wash for the top of Home: a soft vertical gradient with a faint eight-point-star lattice that fades
 * into the page background, so it never competes with text. Purely decorative (hidden from accessibility, ignores touches).
 */
export function HeaderBackdrop() {
  const { colors, isDark } = useTheme();
  const tint = isDark ? 0.2 : 0.14;
  const lines = isDark ? 0.14 : 0.1;
  const c = TILE / 2;
  const r = TILE * 0.36;
  // Eight-point star = two squares, the second rotated 45°.
  const square = `M${c - r} ${c - r}H${c + r}V${c + r}H${c - r}Z`;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: "absolute", top: 0, left: 0, right: 0, height: HEIGHT }}>
      <Svg width="100%" height={HEIGHT}>
        <Defs>
          <LinearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={tint} />
            <Stop offset="0.55" stopColor={colors.primary} stopOpacity={tint * 0.35} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="0.35" stopColor={colors.background} stopOpacity={0.55} />
            <Stop offset="0.85" stopColor={colors.background} stopOpacity={1} />
          </LinearGradient>
          <Pattern id="star" width={TILE} height={TILE} patternUnits="userSpaceOnUse">
            <Path d={square} fill="none" stroke={colors.primary} strokeWidth={1} strokeOpacity={lines} />
            <Path d={square} fill="none" stroke={colors.primary} strokeWidth={1} strokeOpacity={lines} origin={`${c}, ${c}`} rotation={45} />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height={HEIGHT} fill="url(#wash)" />
        <Rect x="0" y="0" width="100%" height={HEIGHT} fill="url(#star)" />
        <Rect x="0" y="0" width="100%" height={HEIGHT} fill="url(#fade)" />
      </Svg>
    </View>
  );
}
