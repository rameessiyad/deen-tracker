import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { addDays, dateKeySchema, fromDbDate, pct, toDbDate } from "../../utils/date.js";

export const statsQuery = z.object({ date: dateKeySchema.optional(), days: z.coerce.number().int().min(7).max(90).default(7) });

const dayList = (from: string, to: string) => {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};

/**
 * Everything is derived from stored records for the 'days' local days ending on `date` (the client's local day).
 * Dates are plain calendar days, so no time-zone shifting happens on the server.
 */
export async function getOverview(userId: string, date: string, days: number) {
  const from = addDays(date, -(days - 1));
  const keys = dayList(from, date);
  const range = { gte: toDbDate(from), lte: toDbDate(date) };

  const [user, salah, sessions, allTimeDhikr, habits, habitRecords] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { gender: true } }),
    prisma.salahRecord.findMany({ where: { userId, date: range }, select: { date: true, status: true, place: true, manner: true } }),
    prisma.dhikrSession.findMany({ where: { userId, date: range }, select: { date: true, count: true, transliteration: true, targetCount: true, dhikrId: true } }),
    prisma.dhikrSession.aggregate({ where: { userId }, _sum: { count: true }, _count: { _all: true } }),
    prisma.dailyHabit.findMany({ where: { userId, startDate: { lte: toDbDate(date) }, OR: [{ archivedOn: null }, { archivedOn: { gt: toDbDate(from) } }] }, select: { id: true, startDate: true, archivedOn: true } }),
    prisma.habitRecord.findMany({ where: { userId, date: range, completed: true }, select: { date: true, habitId: true } }),
  ]);

  // ── Salah ──
  const sDay = new Map<string, { completed: number; missed: number }>(keys.map((k) => [k, { completed: 0, missed: 0 }]));
  const place = { MASJID: 0, HOME: 0, unspecified: 0 };
  const manner = { JAMAAH: 0, SOLO: 0, unspecified: 0 };
  let completed = 0;
  let missed = 0;
  for (const r of salah) {
    const e = sDay.get(fromDbDate(r.date));
    if (!e) continue;
    if (r.status === "COMPLETED") {
      e.completed++;
      completed++;
      place[r.place ?? "unspecified"]++;
      manner[r.manner ?? "unspecified"]++;
    } else {
      e.missed++;
      missed++;
    }
  }
  const total = days * 5;
  const male = user?.gender === "MALE";

  // ── Dhikr ──
  const dDay = new Map<string, number>(keys.map((k) => [k, 0]));
  const byName = new Map<string, { name: string; count: number; sessions: number }>();
  let rangeCount = 0;
  let withTarget = 0;
  let reached = 0;
  for (const s of sessions) {
    dDay.set(fromDbDate(s.date), (dDay.get(fromDbDate(s.date)) ?? 0) + s.count);
    rangeCount += s.count;
    const e = byName.get(s.transliteration) ?? { name: s.transliteration, count: 0, sessions: 0 };
    e.count += s.count;
    e.sessions++;
    byName.set(s.transliteration, e);
    if (s.targetCount) {
      withTarget++;
      if (s.count >= s.targetCount) reached++;
    }
  }
  const top = [...byName.values()].sort((a, b) => b.count - a.count).slice(0, 5);

  // ── Habits ──
  const doneByDay = new Map<string, number>(keys.map((k) => [k, 0]));
  for (const r of habitRecords) doneByDay.set(fromDbDate(r.date), (doneByDay.get(fromDbDate(r.date)) ?? 0) + 1);
  const habitDays = keys.map((k) => {
    const active = habits.filter((h) => fromDbDate(h.startDate) <= k && (!h.archivedOn || fromDbDate(h.archivedOn) > k)).length;
    const done = doneByDay.get(k) ?? 0;
    // A deleted habit's completed record still counts, so the day's total never drops below what was done.
    return { date: k, completed: done, total: Math.max(active, done) };
  });
  const habitDone = habitDays.reduce((n, d) => n + d.completed, 0);
  const habitTotal = habitDays.reduce((n, d) => n + d.total, 0);
  const perfectDays = habitDays.filter((d) => d.total > 0 && d.completed === d.total).length;
  const activeDays = habitDays.filter((d) => d.completed > 0).length;

  return {
    from,
    to: date,
    days,
    salah: {
      completed,
      missed,
      pending: Math.max(0, total - completed - missed),
      total,
      percent: pct(completed, total),
      daily: keys.map((k) => ({ date: k, ...sDay.get(k)! })),
      /** Only for male users, who are the ones who record these details. */
      details: male ? { place, manner } : null,
    },
    dhikr: {
      allTimeCount: allTimeDhikr._sum.count ?? 0,
      allTimeSessions: allTimeDhikr._count._all,
      rangeCount,
      todayCount: dDay.get(date) ?? 0,
      dailyAverage: Math.round(rangeCount / days),
      daily: keys.map((k) => ({ date: k, count: dDay.get(k) ?? 0 })),
      top,
      target: { sessionsWithTarget: withTarget, reached, percent: pct(reached, withTarget) },
    },
    habits: {
      completed: habitDone,
      total: habitTotal,
      percent: pct(habitDone, habitTotal),
      todayPercent: pct(habitDays.at(-1)!.completed, habitDays.at(-1)!.total),
      consistencyPercent: pct(activeDays, days),
      perfectDays,
      daily: habitDays.map((d) => ({ ...d, percent: pct(d.completed, d.total) })),
    },
  };
}
