import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import type { Dhikr } from "../../generated/prisma/client.js";
import { assertWritableDate, dateKeySchema, fromDbDate, toDbDate } from "../../utils/date.js";
import { conflict, forbidden, notFound } from "../../utils/errors.js";

const MAX_CUSTOM = 100;
const optionalText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(max).nullable().optional());
const target = z.number().int().min(1).max(1_000_000);

export const idParams = z.object({ id: z.uuid() });

export const createDhikrBody = z.object({
  arabic: optionalText(1000),
  transliteration: z.string().trim().min(1).max(120),
  translation: optionalText(500),
  targetCount: target.nullable().optional(),
});
export const updateDhikrBody = createDhikrBody.partial().refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const saveSessionBody = z.object({
  dhikrId: z.uuid(),
  count: z.number().int().min(1).max(1_000_000),
  targetCount: target.nullable().optional(),
  date: dateKeySchema,
  clientId: z.uuid().optional(),
});

export const sessionsQuery = z.object({
  date: dateKeySchema.optional(),
  cursor: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export const dailyQuery = z.object({ before: dateKeySchema.optional(), limit: z.coerce.number().int().min(1).max(60).default(14) });
export const totalQuery = z.object({ date: dateKeySchema });

export const publicDhikr = (d: Dhikr) => ({
  id: d.id,
  slug: d.slug,
  isBuiltIn: d.isBuiltIn,
  arabic: d.arabic,
  transliteration: d.transliteration,
  translation: d.translation,
  category: d.category,
  targetCount: d.targetCount,
  source: d.source,
});

export async function listDhikr(userId: string) {
  const rows = await prisma.dhikr.findMany({
    where: { OR: [{ isBuiltIn: true }, { userId }] },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return { builtIn: rows.filter((r) => r.isBuiltIn).map(publicDhikr), custom: rows.filter((r) => !r.isBuiltIn).map(publicDhikr) };
}

/** Loads a dhikr the user may *modify*: their own custom one. Built-in content is read-only. */
async function ownCustom(userId: string, id: string) {
  const d = await prisma.dhikr.findUnique({ where: { id } });
  if (!d || (!d.isBuiltIn && d.userId !== userId)) throw notFound("Dhikr not found");
  if (d.isBuiltIn) throw forbidden("BUILTIN_READONLY", "Built-in dhikr cannot be changed");
  return d;
}

export async function createDhikr(userId: string, input: z.infer<typeof createDhikrBody>) {
  const count = await prisma.dhikr.count({ where: { userId } });
  if (count >= MAX_CUSTOM) throw conflict("LIMIT_REACHED", "Custom dhikr limit reached");
  const d = await prisma.dhikr.create({
    data: {
      userId,
      arabic: input.arabic ?? null,
      transliteration: input.transliteration,
      translation: input.translation ?? null,
      targetCount: input.targetCount ?? null,
      category: "custom",
      sortOrder: 1000 + count,
    },
  });
  return publicDhikr(d);
}

export async function updateDhikr(userId: string, id: string, input: z.infer<typeof updateDhikrBody>) {
  await ownCustom(userId, id);
  const d = await prisma.dhikr.update({ where: { id }, data: input });
  return publicDhikr(d);
}

/** Past sessions keep their own name snapshot and only lose the link (dhikrId -> null), so history survives. */
export async function deleteDhikr(userId: string, id: string) {
  await ownCustom(userId, id);
  await prisma.dhikr.delete({ where: { id } });
  return { deleted: true };
}

const publicSession = (s: {
  id: string;
  dhikrId: string | null;
  transliteration: string;
  arabic: string | null;
  count: number;
  targetCount: number | null;
  date: Date;
  completedAt: Date;
}) => ({
  id: s.id,
  dhikrId: s.dhikrId,
  name: s.transliteration,
  arabic: s.arabic,
  count: s.count,
  targetCount: s.targetCount,
  date: fromDbDate(s.date),
  completedAt: s.completedAt,
});

export async function saveSession(userId: string, input: z.infer<typeof saveSessionBody>) {
  assertWritableDate(input.date);
  const dhikr = await prisma.dhikr.findUnique({ where: { id: input.dhikrId } });
  if (!dhikr || (!dhikr.isBuiltIn && dhikr.userId !== userId)) throw notFound("Dhikr not found");

  // A retried save with the same clientId returns the original session instead of creating a duplicate.
  if (input.clientId) {
    const existing = await prisma.dhikrSession.findUnique({ where: { userId_clientId: { userId, clientId: input.clientId } } });
    if (existing) return publicSession(existing);
  }
  try {
    const s = await prisma.dhikrSession.create({
      data: {
        userId,
        dhikrId: dhikr.id,
        clientId: input.clientId ?? null,
        transliteration: dhikr.transliteration,
        arabic: dhikr.arabic,
        count: input.count,
        targetCount: input.targetCount ?? dhikr.targetCount,
        date: toDbDate(input.date),
      },
    });
    return publicSession(s);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002" && input.clientId) {
      const existing = await prisma.dhikrSession.findUnique({ where: { userId_clientId: { userId, clientId: input.clientId } } });
      if (existing) return publicSession(existing);
    }
    throw e;
  }
}

export async function listSessions(userId: string, q: z.infer<typeof sessionsQuery>) {
  const rows = await prisma.dhikrSession.findMany({
    where: { userId, ...(q.date ? { date: toDbDate(q.date) } : {}) },
    orderBy: [{ completedAt: "desc" }, { id: "desc" }],
    take: q.limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
  });
  const page = rows.slice(0, q.limit);
  return { items: page.map(publicSession), nextCursor: rows.length > q.limit ? page[page.length - 1]!.id : null };
}

export async function dailyTotal(userId: string, date: string) {
  const a = await prisma.dhikrSession.aggregate({ where: { userId, date: toDbDate(date) }, _sum: { count: true }, _count: { _all: true } });
  return { date, totalCount: a._sum.count ?? 0, sessionCount: a._count._all };
}

/** Daily totals for days that have sessions, newest first. */
export async function dailyTotals(userId: string, before: string, limit: number) {
  const rows = await prisma.dhikrSession.groupBy({
    by: ["date"],
    where: { userId, date: { lt: toDbDate(before) } },
    _sum: { count: true },
    _count: { _all: true },
    orderBy: { date: "desc" },
    take: limit + 1,
  });
  const page = rows.slice(0, limit);
  return {
    days: page.map((r) => ({ date: fromDbDate(r.date), totalCount: r._sum.count ?? 0, sessionCount: r._count._all })),
    nextBefore: rows.length > limit ? fromDbDate(page[page.length - 1]!.date) : null,
  };
}
