import type { DayTimes, PrayerDay, PrayerKey } from "@/types/prayer";
import { OBLIGATORY } from "@/types/prayer";
import type { Prayer } from "@/types/tracker";

export interface PrayerPoint {
  prayer: Prayer;
  date: string;
  at: number;
  local: string;
}

/** All five obligatory prayers of the cached days as a time-ordered list of instants. */
export function flatten(days: PrayerDay[]): PrayerPoint[] {
  const out: PrayerPoint[] = [];
  for (const d of days) for (const p of OBLIGATORY) out.push({ prayer: p, date: d.date, at: Date.parse(d.times[p].time), local: d.times[p].local });
  return out.sort((a, b) => a.at - b.at);
}

/** `current` is the last prayer that has started (yesterday's Isha before Fajr); `next` the first one still ahead. */
export function currentAndNext(points: PrayerPoint[], now: number) {
  let current: PrayerPoint | null = null;
  let next: PrayerPoint | null = null;
  for (const p of points) {
    if (p.at <= now) current = p;
    else {
      next = p;
      break;
    }
  }
  return { current, next };
}

export const timeOf = (t: DayTimes, k: PrayerKey) => t[k];
