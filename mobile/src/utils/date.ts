/**
 * Tracking days are the device's LOCAL calendar day, written as "YYYY-MM-DD" and sent to the API as-is.
 * Never convert through toISOString(): that is UTC and would file late-evening records under the wrong day.
 */
const pad = (n: number) => String(n).padStart(2, "0");

export function localDateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const toUtc = (key: string) => {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
};

/** Calendar arithmetic on date keys (DST-proof because it runs in UTC). */
export function addDays(key: string, n: number): string {
  const d = toUtc(key);
  d.setUTCDate(d.getUTCDate() + n);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function formatDateKey(key: string, locale: string, style: "full" | "short" | "weekday" | "dayMonth" = "full"): string {
  const opts: Intl.DateTimeFormatOptions =
    style === "full"
      ? { weekday: "long", year: "numeric", month: "long", day: "numeric" }
      : style === "short"
        ? { month: "short", day: "numeric" }
        : style === "weekday"
          ? { weekday: "short" }
          : { month: "short", day: "numeric" };
  try {
    return new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }).format(toUtc(key));
  } catch {
    return key;
  }
}

export function formatTime(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  } catch {
    return "";
  }
}
