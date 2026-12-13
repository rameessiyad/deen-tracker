import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { badRequest } from "./errors.js";

/**
 * Tracking dates are the user's LOCAL calendar day, exchanged as "YYYY-MM-DD" strings and stored in DATE columns.
 * They are never derived from a UTC instant on the server: the client says which local day it means.
 * Internally a day is a Date at 00:00 UTC, which round-trips exactly through Postgres DATE.
 */
const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_DAY = 86_400_000;

export function isValidDateKey(s: string): boolean {
  if (!KEY_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
export const dateKeySchema = z.string().refine(isValidDateKey, "Invalid date, expected YYYY-MM-DD");

export const toDbDate = (key: string): Date => new Date(`${key}T00:00:00.000Z`);
export const fromDbDate = (d: Date): string => d.toISOString().slice(0, 10);
export const addDays = (key: string, n: number): string => fromDbDate(new Date(toDbDate(key).getTime() + n * MS_DAY));
export const daysBetween = (fromKey: string, toKey: string): number => Math.round((toDbDate(toKey).getTime() - toDbDate(fromKey).getTime()) / MS_DAY);
export const monthStart = (key: string) => `${key.slice(0, 7)}-01`;
export const monthEnd = (key: string) => {
  const d = toDbDate(key);
  return fromDbDate(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
};

/** Today's calendar date in an IANA time zone. */
export function todayIn(timeZone: string, now = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    const get = (t: string) => parts.find((p) => p.type === t)!.value;
    return `${get("year")}-${get("month")}-${get("day")}`;
  } catch {
    return fromDbDate(now);
  }
}

/** The user's local "today" from their saved time zone (used only when the client did not send a date). */
export async function userToday(userId: string): Promise<string> {
  const s = await prisma.userSettings.findUnique({ where: { userId }, select: { timezone: true } });
  return todayIn(s?.timezone ?? "UTC");
}

/**
 * Writes are accepted for past days and for "today" anywhere on Earth (UTC+14 is at most one day ahead of UTC),
 * but not further into the future.
 */
export function assertWritableDate(key: string, now = new Date()) {
  const latest = addDays(fromDbDate(now), 1);
  if (key > latest) throw badRequest("FUTURE_DATE", "Cannot track a future date");
  if (key < "2020-01-01") throw badRequest("INVALID_DATE", "Date is too far in the past");
}

export const pct = (done: number, total: number) => (total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0);
