import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { HABIT_TEMPLATES } from "../../content/habits.js";
import type { DailyHabit, HabitRecord } from "../../generated/prisma/client.js";
import { assertWritableDate, dateKeySchema, fromDbDate, pct, toDbDate, todayIn, userToday } from "../../utils/date.js";
import { badRequest, conflict, notFound } from "../../utils/errors.js";

const MAX_ACTIVE = 50;
const CATEGORIES = ["DHIKR", "DUA", "KNOWLEDGE", "CHARITY", "SUNNAH", "OTHER"] as const;
const optionalText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(max).nullable().optional());

export const idParams = z.object({ id: z.uuid() });
export const dayQuery = z.object({ date: dateKeySchema.optional() });
export const historyQuery = z.object({ before: dateKeySchema.optional(), limit: z.coerce.number().int().min(1).max(31).default(14) });

export const createHabitBody = z.object({
  name: z.string().trim().min(1).max(60),
  description: optionalText(200),
  category: z.enum(CATEGORIES).default("OTHER"),
  trackingType: z.enum(["SIMPLE", "COUNT"]).default("SIMPLE"),
  targetCount: z.number().int().min(1).max(1_000_000).nullable().optional(),
});
export const updateHabitBody = z
  .object({
    name: z.string().trim().min(1).max(60),
    description: optionalText(200),
    category: z.enum(CATEGORIES),
    trackingType: z.enum(["SIMPLE", "COUNT"]),
    targetCount: z.number().int().min(1).max(1_000_000).nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");
export const progressBody = z.object({
  date: dateKeySchema,
  completed: z.boolean().optional(),
  count: z.number().int().min(0).max(1_000_000).optional(),
});

const publicHabit = (h: DailyHabit) => ({
  id: h.id,
  name: h.name,
  description: h.description,
  category: h.category,
  trackingType: h.trackingType,
  targetCount: h.targetCount,
  templateKey: h.templateKey,
  startDate: fromDbDate(h.startDate),
  archivedOn: h.archivedOn ? fromDbDate(h.archivedOn) : null,
});

/** Copies the starter habits once per user. The atomic flag update makes concurrent first requests safe. */
async function ensureStarterHabits(userId: string) {
  const s = await prisma.userSettings.findUnique({ where: { userId }, select: { habitsSeededAt: true } });
  if (s?.habitsSeededAt) return;
  const today = await userToday(userId);
  await prisma.$transaction(async (tx) => {
    await tx.userSettings.upsert({ where: { userId }, update: {}, create: { userId } });
    const claimed = await tx.userSettings.updateMany({ where: { userId, habitsSeededAt: null }, data: { habitsSeededAt: new Date() } });
    if (claimed.count === 0) return;
    await tx.dailyHabit.createMany({
      data: HABIT_TEMPLATES.map((t, i) => ({
        userId,
        name: t.name,
        category: t.category,
        trackingType: t.trackingType,
        targetCount: t.targetCount ?? null,
        templateKey: t.templateKey,
        sortOrder: i,
        startDate: toDbDate(today),
      })),
    });
  });
}

const isDone = (type: "SIMPLE" | "COUNT", target: number | null, count: number, completed: boolean) =>
  type === "SIMPLE" ? completed : target ? count >= target : count > 0;

/** Habits that applied on `date`: started on/before it and not archived before it. */
const activeOn = (userId: string, date: string) => ({
  userId,
  startDate: { lte: toDbDate(date) },
  OR: [{ archivedOn: null }, { archivedOn: { gt: toDbDate(date) } }],
});

export async function getDay(userId: string, date: string) {
  await ensureStarterHabits(userId);
  const [habits, records] = await Promise.all([
    prisma.dailyHabit.findMany({ where: activeOn(userId, date), orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.habitRecord.findMany({ where: { userId, date: toDbDate(date) } }),
  ]);
  const byHabit = new Map(records.map((r) => [r.habitId, r]));
  const items = habits.map((h) => {
    const r: HabitRecord | undefined = byHabit.get(h.id);
    return { ...publicHabit(h), count: r?.count ?? 0, completed: r?.completed ?? false };
  });
  const completed = items.filter((i) => i.completed).length;
  return { date, habits: items, completed, total: items.length, percent: pct(completed, items.length) };
}

export async function listArchived(userId: string) {
  const rows = await prisma.dailyHabit.findMany({ where: { userId, archivedOn: { not: null } }, orderBy: { archivedOn: "desc" }, take: 100 });
  return { habits: rows.map(publicHabit) };
}

async function ownHabit(userId: string, id: string) {
  const h = await prisma.dailyHabit.findFirst({ where: { id, userId } });
  if (!h) throw notFound("Habit not found");
  return h;
}
export async function getHabit(userId: string, id: string) {
  return publicHabit(await ownHabit(userId, id));
}

export async function createHabit(userId: string, input: z.infer<typeof createHabitBody>) {
  await ensureStarterHabits(userId);
  const today = await userToday(userId);
  return prisma.$transaction(async (tx) => {
    const active = await tx.dailyHabit.aggregate({ where: { userId, archivedOn: null }, _count: { _all: true }, _max: { sortOrder: true } });
    if (active._count._all >= MAX_ACTIVE) throw conflict("LIMIT_REACHED", "Too many active habits");
    const h = await tx.dailyHabit.create({
      data: {
        userId,
        name: input.name,
        description: input.description ?? null,
        category: input.category,
        trackingType: input.trackingType,
        targetCount: input.trackingType === "COUNT" ? (input.targetCount ?? null) : null,
        sortOrder: (active._max.sortOrder ?? -1) + 1,
        startDate: toDbDate(today),
      },
    });
    return publicHabit(h);
  });
}

export async function updateHabit(userId: string, id: string, input: z.infer<typeof updateHabitBody>) {
  const h = await ownHabit(userId, id);
  const type = input.trackingType ?? h.trackingType;
  const data = {
    ...input,
    targetCount: type === "SIMPLE" ? null : input.targetCount !== undefined ? input.targetCount : h.targetCount,
    // Once renamed, a starter habit is the user's own and stops using the localized template name.
    ...(input.name !== undefined && input.name !== h.name ? { templateKey: null } : {}),
  };
  return publicHabit(await prisma.dailyHabit.update({ where: { id }, data }));
}

export async function archiveHabit(userId: string, id: string) {
  const h = await ownHabit(userId, id);
  if (h.archivedOn) return publicHabit(h);
  // Archived from "today": earlier days keep showing it, so history stays accurate.
  const settings = await prisma.userSettings.findUnique({ where: { userId }, select: { timezone: true } });
  const today = todayIn(settings?.timezone ?? "UTC");
  return publicHabit(await prisma.dailyHabit.update({ where: { id }, data: { archivedOn: toDbDate(today) } }));
}

export async function restoreHabit(userId: string, id: string) {
  await ownHabit(userId, id);
  const active = await prisma.dailyHabit.count({ where: { userId, archivedOn: null } });
  if (active >= MAX_ACTIVE) throw conflict("LIMIT_REACHED", "Too many active habits");
  return publicHabit(await prisma.dailyHabit.update({ where: { id }, data: { archivedOn: null } }));
}

/** Permanent delete. Progress records are kept (name snapshot, habitId -> null) so past days still add up. */
export async function deleteHabit(userId: string, id: string) {
  await ownHabit(userId, id);
  await prisma.dailyHabit.delete({ where: { id } });
  return { deleted: true };
}

export async function saveProgress(userId: string, id: string, input: z.infer<typeof progressBody>) {
  assertWritableDate(input.date);
  const habit = await prisma.dailyHabit.findFirst({ where: { id, ...activeOn(userId, input.date) } });
  if (!habit) throw notFound("Habit not found for this date");

  let count: number;
  let completed: boolean;
  if (habit.trackingType === "SIMPLE") {
    if (input.completed === undefined) throw badRequest("VALIDATION_ERROR", "`completed` is required for simple habits");
    completed = input.completed;
    count = completed ? 1 : 0;
  } else {
    if (input.count === undefined) throw badRequest("VALIDATION_ERROR", "`count` is required for count-based habits");
    count = input.count;
    completed = isDone("COUNT", habit.targetCount, count, false);
  }

  const date = toDbDate(input.date);
  if (count === 0 && !completed) {
    await prisma.habitRecord.deleteMany({ where: { userId, habitId: id, date } });
  } else {
    await prisma.habitRecord.upsert({
      where: { userId_habitId_date: { userId, habitId: id, date } },
      update: { count, completed, targetCount: habit.targetCount, habitName: habit.name },
      create: { userId, habitId: id, habitName: habit.name, trackingType: habit.trackingType, date, count, completed, targetCount: habit.targetCount },
    });
  }
  return { habitId: id, date: input.date, count, completed };
}

/** Days with progress, newest first; `before` is exclusive. */
export async function getHistory(userId: string, before: string, limit: number) {
  const dates = await prisma.habitRecord.groupBy({ by: ["date"], where: { userId, date: { lt: toDbDate(before) } }, orderBy: { date: "desc" }, take: limit + 1 });
  const page = dates.slice(0, limit);
  if (page.length === 0) return { days: [], nextBefore: null };
  const [records, habits] = await Promise.all([
    prisma.habitRecord.findMany({ where: { userId, date: { in: page.map((p) => p.date) } }, select: { date: true, completed: true } }),
    prisma.dailyHabit.findMany({ where: { userId }, select: { startDate: true, archivedOn: true } }),
  ]);
  const days = page.map((p) => {
    const key = fromDbDate(p.date);
    const completed = records.filter((r) => fromDbDate(r.date) === key && r.completed).length;
    const applicable = habits.filter((h) => fromDbDate(h.startDate) <= key && (!h.archivedOn || fromDbDate(h.archivedOn) > key)).length;
    const total = Math.max(applicable, completed);
    return { date: key, completed, total, percent: pct(completed, total) };
  });
  return { days, nextBefore: dates.length > limit ? fromDbDate(page[page.length - 1]!.date) : null };
}
