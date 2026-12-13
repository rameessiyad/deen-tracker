/**
 * Time-zone helpers built on Intl (IANA names, DST-aware). Prayer times and reminders live in the *location's* zone,
 * which can differ from the device zone, so nothing here uses the device's local time.
 */
const pad = (n: number) => String(n).padStart(2, "0");

interface Parts { y: number; mo: number; d: number; h: number; mi: number; s: number; wd: number }
const fmtCache = new Map<string, Intl.DateTimeFormat>();
function formatter(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short" });
    fmtCache.set(tz, f);
  }
  return f;
}

export function zonedParts(ms: number, tz: string): Parts {
  const get: Record<string, string> = {};
  for (const p of formatter(tz).formatToParts(new Date(ms))) get[p.type] = p.value;
  const wd = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get.weekday ?? "") + 1;
  return { y: +get.year!, mo: +get.month!, d: +get.day!, h: +get.hour! % 24, mi: +get.minute!, s: +get.second!, wd };
}

/** The calendar day ("YYYY-MM-DD") it currently is in `tz`. */
export function dateKeyIn(ms: number, tz: string): string {
  const p = zonedParts(ms, tz);
  return `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
}

/** ISO weekday (1 = Monday) of a date key. */
export function isoWeekday(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number) as [number, number, number];
  const js = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return js === 0 ? 7 : js;
}

/** The instant at which the wall clock in `tz` reads dateKey + hh:mm (handles DST gaps by moving forward). */
export function zonedInstant(dateKey: string, hh: number, mm: number, tz: string): number {
  const [y, m, d] = dateKey.split("-").map(Number) as [number, number, number];
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let guess = wall;
  for (let i = 0; i < 3; i++) {
    const p = zonedParts(guess, tz);
    const shown = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi);
    const diff = wall - shown;
    if (diff === 0) break;
    guess += diff;
  }
  return guess;
}

export function isValidZone(tz: string): boolean {
  try {
    formatter(tz);
    return true;
  } catch {
    return false;
  }
}

/** "HH:mm" -> localized clock text (12h/24h follows the locale). */
export function formatClock(hhmm: string, locale: string): string {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  try {
    return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(2000, 0, 1, h, m)));
  } catch {
    return hhmm;
  }
}

/** Countdown text "H:MM:SS" (digits localized by the caller if desired). */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}:${pad(m)}:${pad(s)}`;
}

/** "UTC+05:30" style label for a zone at a moment. */
export function offsetLabel(ms: number, tz: string): string {
  const p = zonedParts(ms, tz);
  const diff = Math.round((Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - Math.floor(ms / 60000) * 60000) / 60000);
  const sign = diff < 0 ? "-" : "+";
  const a = Math.abs(diff);
  return `UTC${sign}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
}

/** Clock split for compact layouts: "12:15" plus the AM/PM marker ("" in 24-hour locales). */
export function formatClockParts(hhmm: string, locale: string): { time: string; period: string } {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  try {
    const parts = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).formatToParts(new Date(Date.UTC(2000, 0, 1, h, m)));
    const period = parts.find((p) => p.type === "dayPeriod")?.value ?? "";
    const time = parts.filter((p) => p.type !== "dayPeriod").map((p) => p.value).join("").trim();
    return { time, period };
  } catch {
    return { time: hhmm, period: "" };
  }
}
