import { isoWeekday, zonedInstant } from "@/utils/zoned";
import { addDays } from "@/utils/date";
import type { PrayerDay, PrayerNotifSetting, Reminder } from "@/types/prayer";

export type Channel = "prayer" | "prayer-silent" | "reminders";

export interface PlannedNotification {
  id: string;
  at: number;
  channel: Channel;
  title: string;
  body: string;
  data: Record<string, string>;
}

export interface PlanInput {
  now: number;
  /** Zone used for reminder wall-clock times: the selected location's, or the device's when no location is set. */
  timezone: string;
  /** First local day (in `timezone`) to consider. */
  today: string;
  horizonDays: number;
  days: PrayerDay[];
  city: string | null;
  prayerPrefs: PrayerNotifSetting[];
  reminders: Reminder[];
  /** Platform limit on pending notifications (iOS keeps only 64). */
  cap: number;
  t: (key: string, params?: Record<string, string | number>) => string;
}

/**
 * Pure: turns settings into the exact list of future notifications. Past instants are dropped, disabled items never
 * appear, ids are deterministic, and the list is cut to `cap` entries by time so the nearest alerts always win.
 */
export function buildPlan(i: PlanInput): PlannedNotification[] {
  const out: PlannedNotification[] = [];
  const minLead = i.now + 3000;

  for (const day of i.days) {
    for (const pref of i.prayerPrefs) {
      if (!pref.enabled) continue;
      const entry = day.times[pref.prayer];
      const at = Date.parse(entry.time);
      const name = i.t(`salah.prayers.${pref.prayer}`);
      const channel: Channel = pref.sound === "SILENT" ? "prayer-silent" : "prayer";
      const data = { kind: "prayer", prayer: pref.prayer };
      if (pref.atPrayerTime && at > minLead) {
        out.push({ id: `prayer-${pref.prayer}-${day.date}-at`, at, channel, title: i.t("notif.prayerNow", { prayer: name }), body: i.city ? i.t("notif.prayerNowCity", { city: i.city }) : i.t("notif.prayerNowBody"), data });
      }
      if (pref.minutesBefore) {
        const early = at - pref.minutesBefore * 60_000;
        if (early > minLead) {
          out.push({ id: `prayer-${pref.prayer}-${day.date}-before`, at: early, channel, title: i.t("notif.prayerSoon", { prayer: name, minutes: pref.minutesBefore }), body: i.t("notif.prayerSoonBody", { prayer: name }), data });
        }
      }
    }
  }

  for (const r of i.reminders) {
    if (!r.enabled) continue;
    const [hh, mm] = r.timeOfDay.split(":").map(Number) as [number, number];
    for (let n = 0; n < i.horizonDays; n++) {
      const date = addDays(i.today, n);
      if (r.recurrence !== "DAILY" && !r.weekdays.includes(isoWeekday(date))) continue;
      const at = zonedInstant(date, hh, mm, i.timezone);
      if (at <= minLead) continue;
      const data: Record<string, string> = { kind: "reminder", type: r.type, reminderId: r.id };
      if (r.dhikrId) data.dhikrId = r.dhikrId;
      if (r.adhkarCategory) data.adhkarCategory = r.adhkarCategory;
      out.push({ id: `reminder-${r.id}-${date}`, at, channel: "reminders", title: r.title, body: r.description || i.t(`notif.reminderBody.${r.type}`), data });
    }
  }

  return out.sort((a, b) => a.at - b.at).slice(0, i.cap);
}
