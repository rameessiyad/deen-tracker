import type { Prayer } from "./tracker";

export type PrayerKey = Prayer | "SUNRISE";
export const PRAYER_KEYS: PrayerKey[] = ["FAJR", "SUNRISE", "DHUHR", "ASR", "MAGHRIB", "ISHA"];
export const OBLIGATORY: Prayer[] = ["FAJR", "DHUHR", "ASR", "MAGHRIB", "ISHA"];

export type LocationMode = "AUTO" | "MANUAL";
export interface UserLocation {
  mode: LocationMode;
  latitude: number;
  longitude: number;
  city: string | null;
  region: string | null;
  country: string | null;
  countryCode: string | null;
  timezone: string;
  updatedAt: string;
}
export interface Place {
  name: string;
  region: string | null;
  country: string | null;
  countryCode: string | null;
  latitude: number;
  longitude: number;
  timezone: string;
}
export interface Country {
  code: string;
  name: string;
}

export type CalcMethod =
  | "MUSLIM_WORLD_LEAGUE" | "EGYPTIAN" | "KARACHI" | "UMM_AL_QURA" | "DUBAI" | "MOONSIGHTING_COMMITTEE"
  | "NORTH_AMERICA" | "KUWAIT" | "QATAR" | "SINGAPORE" | "TURKEY" | "TEHRAN";
export const CALC_METHODS: CalcMethod[] = [
  "MUSLIM_WORLD_LEAGUE", "EGYPTIAN", "KARACHI", "UMM_AL_QURA", "DUBAI", "MOONSIGHTING_COMMITTEE",
  "NORTH_AMERICA", "KUWAIT", "QATAR", "SINGAPORE", "TURKEY", "TEHRAN",
];
export type Madhab = "SHAFI" | "HANAFI";

export interface PrayerSettings {
  method: CalcMethod;
  madhab: Madhab;
  madhabSet: boolean;
  fajrAngle: number | null;
  ishaAngle: number | null;
  ishaInterval: number | null;
  adjustments: Record<PrayerKey, number>;
  defaults: { fajrAngle: number; ishaAngle: number; ishaInterval: number };
}
export type PrayerSettingsPatch = Partial<Pick<PrayerSettings, "method" | "madhab" | "fajrAngle" | "ishaAngle" | "ishaInterval">> & { adjustments?: Partial<Record<PrayerKey, number>> };

export interface TimeEntry {
  /** ISO instant. */
  time: string;
  /** Wall-clock "HH:mm" at the location. */
  local: string;
}
export type DayTimes = Record<PrayerKey, TimeEntry>;
export interface PrayerDay {
  date: string;
  times: DayTimes;
}
export interface PrayerRange {
  from: string;
  timezone: string;
  location: UserLocation;
  method: CalcMethod;
  madhab: Madhab;
  days: PrayerDay[];
}

export interface PrayerNotifSetting {
  prayer: Prayer;
  enabled: boolean;
  atPrayerTime: boolean;
  minutesBefore: number | null;
  sound: "DEFAULT" | "SILENT";
}

export type ReminderType = "DHIKR" | "ADHKAR" | "HABIT" | "CUSTOM";
export type Recurrence = "DAILY" | "WEEKLY" | "DAYS";
export interface Reminder {
  id: string;
  type: ReminderType;
  title: string;
  description: string | null;
  timeOfDay: string;
  recurrence: Recurrence;
  /** ISO weekdays, 1 = Monday ... 7 = Sunday. */
  weekdays: number[];
  enabled: boolean;
  dhikrId: string | null;
  habitId: string | null;
  adhkarCategory: string | null;
  targetCount: number | null;
  linkedName: string | null;
}
export type ReminderInput = Omit<Reminder, "id" | "linkedName">;
