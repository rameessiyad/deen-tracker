import type { Gender, PhoneInput, RemoteSettings, SessionPayload, User } from "@/types";
import type {
  AdhkarCategoryKey,
  AdhkarCategorySummary,
  AdhkarItem,
  Dashboard,
  Dhikr,
  DhikrDaily,
  DhikrInput,
  DhikrSession,
  Habit,
  HabitDay,
  HabitInput,
  Prayer,
  SalahDay,
  SalahHistory,
  SalahManner,
  SalahPlace,
  SalahStats,
  StatsOverview,
  SalahStatus,
} from "@/types/tracker";
import type {
  Country,
  PrayerDay,
  PrayerNotifSetting,
  PrayerRange,
  PrayerSettings,
  PrayerSettingsPatch,
  Place,
  Reminder,
  ReminderInput,
  UserLocation,
} from "@/types/prayer";
import { request } from "./api";

const post = <T>(url: string, data: unknown) => request<T>({ method: "POST", url, data });

export const authApi = {
  register: (b: { fullName: string; email?: string; countryCode?: string; mobileNumber?: string; password: string; language: string }) =>
    post<SessionPayload>("/auth/register", b),
  login: (b: { identifier: string; password: string; defaultCountry?: string }) => post<SessionPayload>("/auth/login", b),
  google: (b: { idToken: string; language: string }) => post<SessionPayload>("/auth/google", b),
  logout: (refreshToken: string) => post<{ loggedOut: boolean }>("/auth/logout", { refreshToken }),
  forgotPassword: (email: string) => post<{ sent: boolean }>("/auth/forgot-password", { email }),
  resetPassword: (b: { token: string; newPassword: string }) => post<{ reset: boolean }>("/auth/reset-password", b),
};

export const userApi = {
  me: () => request<{ user: User; settings: RemoteSettings | null }>({ method: "GET", url: "/users/me" }),
  updateMe: (b: { fullName?: string; email?: string | null; gender?: Gender }) => request<User>({ method: "PATCH", url: "/users/me", data: b }),
  updateSettings: (b: Partial<RemoteSettings>) => request<RemoteSettings>({ method: "PATCH", url: "/users/settings", data: b }),
};

// ───────── Phase 2: core deen tracking ─────────
const get = <T>(url: string, params?: Record<string, unknown>) => request<T>({ method: "GET", url, params });
const put = <T>(url: string, data: unknown) => request<T>({ method: "PUT", url, data });

export const salahApi = {
  day: (date: string) => get<SalahDay>("/salah/day", { date }),
  setStatus: (date: string, prayer: Prayer, status: SalahStatus, details?: { place?: SalahPlace | null; manner?: SalahManner | null }) =>
    put<SalahDay>(`/salah/${date}/${prayer}`, { status, ...details }),
  stats: (date: string) => get<SalahStats>("/salah/stats", { date }),
  history: (before: string, limit = 14) => get<SalahHistory>("/salah/history", { before, limit }),
};

export const dhikrApi = {
  list: () => get<{ builtIn: Dhikr[]; custom: Dhikr[] }>("/dhikr"),
  create: (b: DhikrInput) => post<Dhikr>("/dhikr", b),
  update: (id: string, b: Partial<DhikrInput>) => request<Dhikr>({ method: "PATCH", url: `/dhikr/${id}`, data: b }),
  remove: (id: string) => request<{ deleted: boolean }>({ method: "DELETE", url: `/dhikr/${id}` }),
  saveSession: (b: { dhikrId: string; count: number; targetCount?: number | null; date: string; clientId: string }) => post<DhikrSession>("/dhikr/sessions", b),
  sessions: (cursor?: string | null, limit = 20) => get<{ items: DhikrSession[]; nextCursor: string | null }>("/dhikr/sessions", { cursor: cursor ?? undefined, limit }),
  daily: (before?: string | null, limit = 14) => get<{ days: DhikrDaily[]; nextBefore: string | null }>("/dhikr/daily", { before: before ?? undefined, limit }),
  total: (date: string) => get<DhikrDaily>("/dhikr/total", { date }),
};

export const adhkarApi = {
  categories: (date: string) => get<{ date: string; categories: AdhkarCategorySummary[] }>("/adhkar/categories", { date }),
  items: (key: AdhkarCategoryKey, date: string) => get<{ date: string; category: string; items: AdhkarItem[] }>(`/adhkar/categories/${key}/items`, { date }),
  setCompletion: (itemId: string, date: string, count: number) =>
    put<{ itemId: string; date: string; count: number; repetitions: number; completed: boolean }>(`/adhkar/items/${itemId}/completion`, { date, count }),
};

export const habitsApi = {
  day: (date: string) => get<HabitDay>("/habits", { date }),
  archived: () => get<{ habits: Habit[] }>("/habits/archived"),
  get: (id: string) => get<Habit>(`/habits/${id}`),
  create: (b: HabitInput) => post<Habit>("/habits", b),
  update: (id: string, b: Partial<HabitInput>) => request<Habit>({ method: "PATCH", url: `/habits/${id}`, data: b }),
  archive: (id: string) => post<Habit>(`/habits/${id}/archive`, {}),
  restore: (id: string) => post<Habit>(`/habits/${id}/restore`, {}),
  remove: (id: string) => request<{ deleted: boolean }>({ method: "DELETE", url: `/habits/${id}` }),
  saveProgress: (id: string, b: { date: string; completed?: boolean; count?: number }) =>
    put<{ habitId: string; date: string; count: number; completed: boolean }>(`/habits/${id}/progress`, b),
};

export const statsApi = { overview: (date: string, days: number) => get<StatsOverview>("/stats", { date, days }) };

export const dashboardApi = { get: (date: string) => get<Dashboard>("/dashboard", { date }) };

// ───────── Phase 3 + 4: location, prayer times, notifications, reminders ─────────
export const locationApi = {
  get: () => get<UserLocation | null>("/location"),
  saveAuto: (latitude: number, longitude: number, lang: string) => put<UserLocation>(`/location?lang=${lang}`, { mode: "AUTO", latitude, longitude }),
  saveManual: (p: Place) =>
    put<UserLocation>("/location", { mode: "MANUAL", city: p.name, region: p.region, country: p.country, countryCode: p.countryCode, latitude: p.latitude, longitude: p.longitude, timezone: p.timezone }),
  countries: (lang: string) => get<Country[]>("/location/countries", { lang }),
  search: (q: string, lang: string, countryCode?: string) => get<Place[]>("/location/search", { q, lang, countryCode }),
};

export const prayerApi = {
  settings: () => get<PrayerSettings>("/prayer/settings"),
  updateSettings: (b: PrayerSettingsPatch) => request<PrayerSettings>({ method: "PATCH", url: "/prayer/settings", data: b }),
  day: (date: string) => get<PrayerDay & { timezone: string; location: UserLocation }>("/prayer/times", { date }),
  range: (from: string, days: number) => get<PrayerRange>("/prayer/times/range", { from, days }),
};

export const notificationsApi = {
  prayers: () => get<PrayerNotifSetting[]>("/notifications/prayers"),
  updatePrayer: (prayer: string, b: Partial<Omit<PrayerNotifSetting, "prayer">>) => put<PrayerNotifSetting>(`/notifications/prayers/${prayer}`, b),
};

export const remindersApi = {
  list: () => get<{ reminders: Reminder[] }>("/reminders"),
  create: (b: Partial<ReminderInput>) => post<Reminder>("/reminders", b),
  update: (id: string, b: Partial<ReminderInput>) => request<Reminder>({ method: "PATCH", url: `/reminders/${id}`, data: b }),
  remove: (id: string) => request<{ deleted: boolean }>({ method: "DELETE", url: `/reminders/${id}` }),
};
