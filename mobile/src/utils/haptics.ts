import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/** Subtle feedback; silently does nothing where haptics are unavailable (web, simulators, unsupported devices). */
const run = (fn: () => Promise<void>) => {
  if (Platform.OS === "web") return;
  fn().catch(() => undefined);
};

export const haptic = {
  /** Light tick for taps and toggles. */
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Selection change (date switch, chips). */
  select: () => run(() => Haptics.selectionAsync()),
  /** Goal reached. */
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
