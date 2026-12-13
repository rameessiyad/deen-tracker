import { useTheme } from "@/hooks";

/** Stack options: a short fade between screens (no sliding), identical in LTR and RTL. */
export function useStackOptions() {
  const { colors } = useTheme();
  return {
    headerShown: false,
    animation: "fade" as const,
    animationDuration: 200,
    contentStyle: { backgroundColor: colors.background },
  };
}
