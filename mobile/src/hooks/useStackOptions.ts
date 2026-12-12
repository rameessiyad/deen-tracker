import { useI18n, useTheme } from "@/hooks";

/** Stack options with transitions that follow the layout direction (slide in from the leading edge). */
export function useStackOptions() {
  const { rtl } = useI18n();
  const { colors } = useTheme();
  return {
    headerShown: false,
    animation: rtl ? ("slide_from_left" as const) : ("slide_from_right" as const),
    contentStyle: { backgroundColor: colors.background },
  };
}
