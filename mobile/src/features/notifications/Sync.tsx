import * as Notifications from "expo-notifications";
import { useRouter, type Href } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { usePrayerStore } from "@/store/prayerStore";
import { usePrefsStore } from "@/store/prefsStore";
import { getPermission, requestPermission, requestReschedule, type PermissionState } from "./scheduler";

const STALE_MS = 30 * 60_000;

/**
 * Mounted once for the signed-in app. Loads prayer data, keeps the local notification schedule in step with it, and
 * refreshes when the app returns to the foreground (which also covers app restarts and device reboots).
 */
export function NotificationSync() {
  const router = useRouter();
  const version = usePrayerStore((s) => s.version);
  const language = usePrefsStore((s) => s.language);
  const lastLoad = useRef(0);

  useEffect(() => {
    const refresh = async () => {
      lastLoad.current = Date.now();
      await usePrayerStore.getState().hydrate();
      await usePrayerStore.getState().load();
    };
    void refresh();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") {
        if (Date.now() - lastLoad.current > STALE_MS) void refresh();
        else requestReschedule(200);
      }
    });
    return () => sub.remove();
  }, []);

  // Location, method, madhab, adjustments or fresh times changed (or the language did): rebuild the schedule.
  useEffect(() => {
    if (version > 0) requestReschedule(600);
  }, [version, language]);

  // Tapping a notification opens the matching screen.
  const handle = useCallback(
    (r: Notifications.NotificationResponse | null | undefined) => {
      const d = r?.notification.request.content.data as Record<string, string> | undefined;
      if (!d?.kind) return;
      let href: Href = "/(app)/reminders";
      if (d.kind === "prayer") href = "/(app)/prayer";
      else if (d.type === "DHIKR" && d.dhikrId) href = { pathname: "/(app)/dhikr/[id]", params: { id: d.dhikrId } };
      else if (d.type === "ADHKAR" && d.adhkarCategory) href = { pathname: "/(app)/adhkar/[category]", params: { category: d.adhkarCategory } };
      else if (d.type === "HABIT") href = "/(app)/habits";
      router.push(href);
    },
    [router],
  );
  const last = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    const id = last?.notification.request.identifier;
    if (id && handled.current !== id) {
      handled.current = id;
      handle(last);
    }
  }, [last, handle]);

  return null;
}

/** Current notification permission, refreshed when the screen regains focus or the app returns from system settings. */
export function useNotificationPermission() {
  const [state, setState] = useState<PermissionState | "unknown">("unknown");
  const [canAskAgain, setCanAskAgain] = useState(true);
  const refresh = useCallback(async () => {
    const p = await getPermission();
    setState(p.state);
    setCanAskAgain(p.canAskAgain);
    return p;
  }, []);
  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener("change", (s) => s === "active" && void refresh());
    return () => sub.remove();
  }, [refresh]);
  const request = useCallback(async () => {
    const p = await requestPermission();
    setState(p.state);
    setCanAskAgain(p.canAskAgain);
    if (p.state === "granted") requestReschedule(100);
    return p;
  }, []);
  return { state, canAskAgain, request, refresh };
}
