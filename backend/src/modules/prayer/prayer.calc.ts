import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PolarCircleResolution, PrayerTimes } from "adhan";
import type { CalcMethod, Madhab as MadhabEnum } from "../../generated/prisma/client.js";

/** Our stored enum -> adhan's calculation method (angles and corrections come from the library, never hand-written here). */
const METHODS = {
  MUSLIM_WORLD_LEAGUE: "MuslimWorldLeague",
  EGYPTIAN: "Egyptian",
  KARACHI: "Karachi",
  UMM_AL_QURA: "UmmAlQura",
  DUBAI: "Dubai",
  MOONSIGHTING_COMMITTEE: "MoonsightingCommittee",
  NORTH_AMERICA: "NorthAmerica",
  KUWAIT: "Kuwait",
  QATAR: "Qatar",
  SINGAPORE: "Singapore",
  TURKEY: "Turkey",
  TEHRAN: "Tehran",
} as const satisfies Record<CalcMethod, keyof typeof CalculationMethod>;

export interface CalcInput {
  latitude: number;
  longitude: number;
  timezone: string;
  method: CalcMethod;
  madhab: MadhabEnum;
  fajrAngle: number | null;
  ishaAngle: number | null;
  ishaInterval: number | null;
  adj: { fajr: number; sunrise: number; dhuhr: number; asr: number; maghrib: number; isha: number };
}

export const PRAYER_KEYS = ["FAJR", "SUNRISE", "DHUHR", "ASR", "MAGHRIB", "ISHA"] as const;
export type PrayerKey = (typeof PRAYER_KEYS)[number];
export interface TimeEntry {
  /** Absolute instant (ISO, UTC). */
  time: string;
  /** Wall-clock time at the location, "HH:mm" (24h). */
  local: string;
}

export function defaultAngles(method: CalcMethod) {
  const p = CalculationMethod[METHODS[method]]();
  return { fajrAngle: p.fajrAngle, ishaAngle: p.ishaAngle, ishaInterval: p.ishaInterval };
}

function localHm(d: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("hour")}:${get("minute")}`;
}

/**
 * Prayer times for one LOCAL calendar day ("YYYY-MM-DD") at the location.
 * adhan reads the year/month/day components of the Date it is given, so we hand it a date built from those exact
 * components; the returned values are absolute instants, which are then rendered in the location's IANA zone (DST-safe).
 */
export function computeDay(dateKey: string, i: CalcInput): Record<PrayerKey, TimeEntry> {
  const [y, m, d] = dateKey.split("-").map(Number) as [number, number, number];
  const coordinates = new Coordinates(i.latitude, i.longitude);
  const params = CalculationMethod[METHODS[i.method]]();
  params.madhab = i.madhab === "HANAFI" ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.recommended(coordinates);
  params.polarCircleResolution = PolarCircleResolution.AqrabBalad;
  if (i.method !== "MOONSIGHTING_COMMITTEE") {
    if (i.fajrAngle != null) params.fajrAngle = i.fajrAngle;
    if (i.ishaAngle != null) {
      params.ishaAngle = i.ishaAngle;
      params.ishaInterval = 0;
    }
    if (i.ishaInterval != null) params.ishaInterval = i.ishaInterval;
  }
  params.adjustments = { ...i.adj };
  const t = new PrayerTimes(coordinates, new Date(y, m - 1, d), params);
  const entry = (raw: Date): TimeEntry => {
    // High-latitude fallbacks can leave sub-minute residue; every prayer time is whole minutes.
    const date = new Date(Math.round(raw.getTime() / 60_000) * 60_000);
    return { time: date.toISOString(), local: localHm(date, i.timezone) };
  };
  return { FAJR: entry(t.fajr), SUNRISE: entry(t.sunrise), DHUHR: entry(t.dhuhr), ASR: entry(t.asr), MAGHRIB: entry(t.maghrib), ISHA: entry(t.isha) };
}
