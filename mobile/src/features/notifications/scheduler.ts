import * as Localization from "expo-localization";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { translate } from "@/i18n";
import { notificationsApi, remindersApi } from "@/services/endpoints";
import { usePrayerStore } from "@/store/prayerStore";
import { usePrefsStore } from "@/store/prefsStore";
import { dateKeyIn, isValidZone } from "@/utils/zoned";
import { buildPlan, type Channel } from "./plan";

const HORIZON_DAYS = 15;
// iOS only keeps the 64 soonest local notifications; Android stays well under the 500-alarm system limit.
const CAP = Platform.OS === "ios" ? 60 : 300;

/** Foreground behaviour: still show the alert while the app is open. */
export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export type PermissionState = "granted" | "denied" | "undetermined";

export async function ensureChannels() {
  if (Platform.OS !== "android") return;
  const t = (k: string) => translate(usePrefsStore.getState().language, k);
  const base = { lightColor: "#0B7358", vibrationPattern: [0, 250, 150, 250] as number[] };
  await Promise.all([
    Notifications.setNotificationChannelAsync("prayer", { ...base, name: t("notif.channels.prayer"), importance: Notifications.AndroidImportance.HIGH, sound: "default" }),
    Notifications.setNotificationChannelAsync("prayer-silent", { ...base, name: t("notif.channels.prayerSilent"), importance: Notifications.AndroidImportance.DEFAULT, sound: null, vibrationPattern: undefined }),
    Notifications.setNotificationChannelAsync("reminders", { ...base, name: t("notif.channels.reminders"), importance: Notifications.AndroidImportance.DEFAULT, sound: "default" }),
  ]);
}

export async function getPermission(): Promise<{ state: PermissionState; canAskAgain: boolean }> {
  const p = await Notifications.getPermissionsAsync();
  return { state: p.granted ? "granted" : p.status === "undetermined" ? "undetermined" : "denied", canAskAgain: p.canAskAgain };
}

export async function requestPermission() {
  await ensureChannels(); // Android 13+ only shows the system prompt once a channel exists
  await Notifications.requestPermissionsAsync();
  return getPermission();
}

export const cancelAllNotifications = () => Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);

export interface RescheduleResult {
  /** "skipped" = could not read the latest settings (offline); the existing schedule was left untouched. */
  status: "scheduled" | "no-permission" | "skipped";
  count: number;
}

let running: Promise<RescheduleResult> | null = null;
let queued = false;

async function runOnce(): Promise<RescheduleResult> {
  const { state } = await getPermission();
  if (state !== "granted") {
    await cancelAllNotifications();
    return { status: "no-permission", count: 0 };
  }
  let prefs, reminders;
  try {
    [prefs, reminders] = await Promise.all([notificationsApi.prayers(), remindersApi.list()]);
  } catch {
    return { status: "skipped", count: 0 };
  }
  const { days, location } = usePrayerStore.getState();
  const device = Localization.getCalendars()[0]?.timeZone ?? "UTC";
  const timezone = location && isValidZone(location.timezone) ? location.timezone : device;
  const language = usePrefsStore.getState().language;
  const now = Date.now();
  const plan = buildPlan({
    now,
    timezone,
    today: dateKeyIn(now, timezone),
    horizonDays: HORIZON_DAYS,
    days,
    city: location?.city ?? null,
    prayerPrefs: prefs,
    reminders: reminders.reminders,
    cap: CAP,
    t: (k, p) => translate(language, k, p),
  });

  await ensureChannels();
  // Cancel everything first (this app only schedules through here), so edits, deletions and location/method changes
  // can never leave a stale or duplicate alert behind.
  await cancelAllNotifications();
  for (const n of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: { title: n.title, body: n.body, data: n.data, sound: n.channel === "prayer-silent" ? false : true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: n.channel satisfies Channel },
    }).catch(() => undefined);
  }
  return { status: "scheduled", count: plan.length };
}

/** Rebuilds the whole schedule. Calls made while a run is active are coalesced into one follow-up run. */
export function rescheduleAll(): Promise<RescheduleResult> {
  if (running) {
    queued = true;
    return running;
  }
  running = (async () => {
    let result = await runOnce().catch((): RescheduleResult => ({ status: "skipped", count: 0 }));
    while (queued) {
      queued = false;
      result = await runOnce().catch((): RescheduleResult => ({ status: "skipped", count: 0 }));
    }
    return result;
  })().finally(() => {
    running = null;
  });
  return running;
}

let timer: ReturnType<typeof setTimeout> | undefined;
/** Debounced trigger for screens that just saved something. */
export function requestReschedule(delay = 400) {
  clearTimeout(timer);
  timer = setTimeout(() => void rescheduleAll(), delay);
}
