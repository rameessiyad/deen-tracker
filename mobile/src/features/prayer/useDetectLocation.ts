import * as Location from "expo-location";
import { useCallback, useState } from "react";
import { Linking } from "react-native";
import { useI18n } from "@/hooks";
import { locationApi } from "@/services/endpoints";
import { usePrayerStore } from "@/store/prayerStore";
import { errorKey } from "@/utils/errors";

export type DetectState = { status: "idle" } | { status: "working" } | { status: "denied"; canAskAgain: boolean } | { status: "servicesOff" } | { status: "failed"; message?: string } | { status: "ok" };

/**
 * One-shot device location: asks permission only when the user taps, reads a single position (never a subscription),
 * lets the server resolve city + IANA zone, then refreshes prayer times.
 */
export function useDetectLocation() {
  const { language } = useI18n();
  const [state, setState] = useState<DetectState>({ status: "idle" });

  const detect = useCallback(async () => {
    setState({ status: "working" });
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) return setState({ status: "denied", canAskAgain: perm.canAskAgain });
      if (!(await Location.hasServicesEnabledAsync())) return setState({ status: "servicesOff" });
      const pos = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 20_000)),
      ]);
      await locationApi.saveAuto(pos.coords.latitude, pos.coords.longitude, language);
      await usePrayerStore.getState().load();
      setState({ status: "ok" });
    } catch (e) {
      setState({ status: "failed", message: e instanceof Error && e.message === "timeout" ? undefined : errorKey(e) });
    }
  }, [language]);

  return { state, detect, openSettings: () => void Linking.openSettings() };
}
