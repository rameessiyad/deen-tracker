export type Prayer = "FAJR" | "DHUHR" | "ASR" | "MAGHRIB" | "ISHA";
export const PRAYERS: Prayer[] = ["FAJR", "DHUHR", "ASR", "MAGHRIB", "ISHA"];
export type SalahStatus = "PENDING" | "COMPLETED" | "MISSED";

export type SalahPlace = "MASJID" | "HOME";
export type SalahManner = "JAMAAH" | "SOLO";
export interface SalahDayPrayer {
  prayer: Prayer;
  status: SalahStatus;
  place?: SalahPlace | null;
  manner?: SalahManner | null;
}
export interface SalahDay {
  date: string;
  prayers: SalahDayPrayer[];
  /** The user's own profile gender (private); decides whether the completion sheet is shown. */
  gender?: "MALE" | "FEMALE" | null;
  completed: number;
  missed: number;
  total: number;
  percent: number;
}
export interface SalahDayCount {
  date: string;
  completed: number;
  missed: number;
}
export interface SalahStats {
  date: string;
  day: { completed: number; missed: number; total: number; percent: number };
  week: { from: string; to: string; completed: number; total: number; percent: number; days: SalahDayCount[] };
  month: { from: string; to: string; completed: number; total: number; percent: number; days: SalahDayCount[] };
  overall: { completed: number; missed: number; trackedDays: number; percent: number };
}
export interface SalahHistory {
  days: (SalahDayCount & { total: number })[];
  nextBefore: string | null;
}

export interface Dhikr {
  id: string;
  slug: string | null;
  isBuiltIn: boolean;
  arabic: string | null;
  transliteration: string;
  translation: string | null;
  category: string;
  targetCount: number | null;
  source: string | null;
}
export interface DhikrInput {
  arabic?: string | null;
  transliteration: string;
  translation?: string | null;
  targetCount?: number | null;
}
export interface DhikrSession {
  id: string;
  dhikrId: string | null;
  name: string;
  arabic: string | null;
  count: number;
  targetCount: number | null;
  date: string;
  completedAt: string;
}
export interface DhikrDaily {
  date: string;
  totalCount: number;
  sessionCount: number;
}

export type AdhkarCategoryKey = "morning" | "evening" | "dailyDuas" | "beforeSleep" | "afterWaking" | "general";
export interface AdhkarCategorySummary {
  key: AdhkarCategoryKey;
  total: number;
  completed: number;
}
export interface AdhkarItem {
  id: string;
  slug: string;
  title: string;
  arabic: string;
  transliteration: string | null;
  translation: string;
  source: string;
  repetitions: number;
  count: number;
  completed: boolean;
}

export type HabitCategory = "DHIKR" | "DUA" | "KNOWLEDGE" | "CHARITY" | "SUNNAH" | "OTHER";
export type HabitTrackingType = "SIMPLE" | "COUNT";
export const HABIT_CATEGORIES: HabitCategory[] = ["DHIKR", "DUA", "KNOWLEDGE", "CHARITY", "SUNNAH", "OTHER"];
export interface Habit {
  id: string;
  name: string;
  description: string | null;
  category: HabitCategory;
  trackingType: HabitTrackingType;
  targetCount: number | null;
  templateKey: string | null;
  startDate: string;
  archivedOn: string | null;
}
export interface HabitDayItem extends Habit {
  count: number;
  completed: boolean;
}
export interface HabitInput {
  name: string;
  description?: string | null;
  category: HabitCategory;
  trackingType: HabitTrackingType;
  targetCount?: number | null;
}
export interface HabitDay {
  date: string;
  habits: HabitDayItem[];
  completed: number;
  total: number;
  percent: number;
}

export interface Dashboard {
  date: string;
  salah: { prayers: SalahDay["prayers"]; completed: number; total: number; percent: number };
  dhikr: { totalCount: number; sessionCount: number };
  adhkar: { completed: number; total: number };
  habits: { completed: number; total: number; percent: number };
}

export interface StatsOverview {
  from: string;
  to: string;
  days: number;
  salah: {
    completed: number;
    missed: number;
    pending: number;
    total: number;
    percent: number;
    daily: SalahDayCount[];
    details: { place: { MASJID: number; HOME: number; unspecified: number }; manner: { JAMAAH: number; SOLO: number; unspecified: number } } | null;
  };
  dhikr: {
    allTimeCount: number;
    allTimeSessions: number;
    rangeCount: number;
    todayCount: number;
    dailyAverage: number;
    daily: { date: string; count: number }[];
    top: { name: string; count: number; sessions: number }[];
    target: { sessionsWithTarget: number; reached: number; percent: number };
  };
  habits: {
    completed: number;
    total: number;
    percent: number;
    todayPercent: number;
    consistencyPercent: number;
    perfectDays: number;
    daily: { date: string; completed: number; total: number; percent: number }[];
  };
}
