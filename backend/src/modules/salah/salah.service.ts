import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { addDays, assertWritableDate, daysBetween, dateKeySchema, fromDbDate, monthEnd, monthStart, pct, toDbDate } from "../../utils/date.js";

export const PRAYERS = ["FAJR", "DHUHR", "ASR", "MAGHRIB", "ISHA"] as const;
export type PrayerName = (typeof PRAYERS)[number];
type Status = "PENDING" | "COMPLETED" | "MISSED";

export const dateQuery = z.object({ date: dateKeySchema });
export const prayerParams = z.object({ date: dateKeySchema, prayer: z.enum(PRAYERS) });
/** place / manner: omit = keep what is saved, null = clear. They only apply to COMPLETED prayers of male users. */
export const setStatusBody = z.object({
  status: z.enum(["PENDING", "COMPLETED", "MISSED"]),
  place: z.enum(["MASJID", "HOME"]).nullable().optional(),
  manner: z.enum(["JAMAAH", "SOLO"]).nullable().optional(),
});
type Place = "MASJID" | "HOME";
type Manner = "JAMAAH" | "SOLO";
export const historyQuery = z.object({ before: dateKeySchema.optional(), limit: z.coerce.number().int().min(1).max(31).default(14) });

export async function getDay(userId: string, date: string) {
  const [rows, user] = await Promise.all([
    prisma.salahRecord.findMany({ where: { userId, date: toDbDate(date) }, select: { prayer: true, status: true, place: true, manner: true } }),
    prisma.user.findUnique({ where: { id: userId }, select: { gender: true } }),
  ]);
  return { ...buildDay(date, rows), gender: user?.gender ?? null };
}

function buildDay(date: string, rows: { prayer: PrayerName; status: "COMPLETED" | "MISSED"; place: Place | null; manner: Manner | null }[]) {
  const byPrayer = new Map(rows.map((r) => [r.prayer, r]));
  const prayers = PRAYERS.map((prayer) => {
    const r = byPrayer.get(prayer);
    return { prayer, status: (r?.status ?? "PENDING") as Status, place: r?.status === "COMPLETED" ? r.place : null, manner: r?.status === "COMPLETED" ? r.manner : null };
  });
  const completed = prayers.filter((p) => p.status === "COMPLETED").length;
  const missed = prayers.filter((p) => p.status === "MISSED").length;
  return { date, prayers, completed, missed, total: PRAYERS.length, percent: pct(completed, PRAYERS.length) };
}

/** PENDING is the absence of a row, so going back to pending deletes it. The unique key makes saves idempotent. */
export async function setStatus(userId: string, date: string, prayer: PrayerName, b: z.infer<typeof setStatusBody>) {
  assertWritableDate(date);
  const day = toDbDate(date);
  const { status } = b;
  if (status === "PENDING") {
    await prisma.salahRecord.deleteMany({ where: { userId, date: day, prayer } });
  } else {
    // Details exist only for completed prayers of male users; otherwise they are never stored.
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { gender: true } });
    const detailed = status === "COMPLETED" && user?.gender === "MALE";
    const details = detailed
      ? { ...(b.place !== undefined && { place: b.place }), ...(b.manner !== undefined && { manner: b.manner }) }
      : { place: null, manner: null };
    await prisma.salahRecord.upsert({
      where: { userId_date_prayer: { userId, date: day, prayer } },
      update: { status, ...details },
      create: { userId, date: day, prayer, status, ...details },
    });
  }
  return getDay(userId, date);
}

async function countsByDay(userId: string, from: string, to: string) {
  const rows = await prisma.salahRecord.groupBy({
    by: ["date", "status"],
    where: { userId, date: { gte: toDbDate(from), lte: toDbDate(to) } },
    _count: { _all: true },
  });
  const map = new Map<string, { completed: number; missed: number }>();
  for (const r of rows) {
    const key = fromDbDate(r.date);
    const e = map.get(key) ?? { completed: 0, missed: 0 };
    if (r.status === "COMPLETED") e.completed = r._count._all;
    else e.missed = r._count._all;
    map.set(key, e);
  }
  return map;
}

function range(from: string, to: string, map: Map<string, { completed: number; missed: number }>) {
  const days: { date: string; completed: number; missed: number }[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push({ date: d, completed: map.get(d)?.completed ?? 0, missed: map.get(d)?.missed ?? 0 });
  return days;
}

/**
 * Statistics relative to `date` (the user's local day):
 *  - day:   that day
 *  - week:  the 7 days ending on `date`
 *  - month: the calendar month of `date`; the percentage only counts days up to `date`
 *  - overall: everything up to `date`, measured from the first day the user recorded a prayer
 */
export async function getStats(userId: string, date: string) {
  const weekFrom = addDays(date, -6);
  const mStart = monthStart(date);
  const mEnd = monthEnd(date);
  const from = weekFrom < mStart ? weekFrom : mStart;

  const [map, day, totals, first] = await Promise.all([
    countsByDay(userId, from, mEnd),
    getDay(userId, date),
    prisma.salahRecord.groupBy({ by: ["status"], where: { userId, date: { lte: toDbDate(date) } }, _count: { _all: true } }),
    prisma.salahRecord.aggregate({ where: { userId, date: { lte: toDbDate(date) } }, _min: { date: true } }),
  ]);

  const weekDays = range(weekFrom, date, map);
  const weekCompleted = weekDays.reduce((n, d) => n + d.completed, 0);

  const monthDays = range(mStart, mEnd, map);
  const monthCompleted = monthDays.reduce((n, d) => n + d.completed, 0);
  const elapsed = daysBetween(mStart, date) + 1;

  const totalCompleted = totals.find((t) => t.status === "COMPLETED")?._count._all ?? 0;
  const totalMissed = totals.find((t) => t.status === "MISSED")?._count._all ?? 0;
  const firstKey = first._min.date ? fromDbDate(first._min.date) : null;
  const trackedDays = firstKey ? daysBetween(firstKey, date) + 1 : 0;

  return {
    date,
    day: { completed: day.completed, missed: day.missed, total: day.total, percent: day.percent },
    week: { from: weekFrom, to: date, completed: weekCompleted, total: 7 * 5, percent: pct(weekCompleted, 7 * 5), days: weekDays },
    month: { from: mStart, to: mEnd, completed: monthCompleted, total: elapsed * 5, percent: pct(monthCompleted, elapsed * 5), days: monthDays },
    overall: { completed: totalCompleted, missed: totalMissed, trackedDays, percent: pct(totalCompleted, trackedDays * 5) },
  };
}

/** Previous days, newest first. `before` is exclusive; `nextBefore` is null when there is nothing older. */
export async function getHistory(userId: string, before: string, limit: number) {
  const to = addDays(before, -1);
  const from = addDays(before, -limit);
  const [map, older] = await Promise.all([
    countsByDay(userId, from, to),
    prisma.salahRecord.findFirst({ where: { userId, date: { lt: toDbDate(from) } }, select: { id: true } }),
  ]);
  const days = range(from, to, map)
    .reverse()
    .map((d) => ({ ...d, total: PRAYERS.length }));
  return { days, nextBefore: older ? from : null };
}
