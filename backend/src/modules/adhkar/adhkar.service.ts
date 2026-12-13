import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { ADHKAR_CATEGORY_KEYS } from "../../content/adhkar.js";
import { assertWritableDate, dateKeySchema, fromDbDate, toDbDate } from "../../utils/date.js";
import { notFound } from "../../utils/errors.js";

export const dateQuery = z.object({ date: dateKeySchema });
export const categoryParams = z.object({ key: z.enum(ADHKAR_CATEGORY_KEYS) });
export const itemParams = z.object({ itemId: z.uuid() });
export const completionBody = z.object({ date: dateKeySchema, count: z.number().int().min(0).max(100_000) });
export const historyQuery = z.object({ before: dateKeySchema.optional(), limit: z.coerce.number().int().min(1).max(31).default(14) });

const active = { isActive: true } as const;

/** Categories with completion progress for a local day. Two grouped queries, no per-category round trips. */
export async function getCategories(userId: string, date: string) {
  const [categories, items, done] = await Promise.all([
    prisma.adhkarCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.adhkarItem.groupBy({ by: ["categoryId"], where: active, _count: { _all: true } }),
    prisma.adhkarCompletion.findMany({
      where: { userId, date: toDbDate(date), item: active },
      select: { count: true, item: { select: { categoryId: true, repetitions: true } } },
    }),
  ]);
  const total = new Map(items.map((i) => [i.categoryId, i._count._all]));
  const completed = new Map<string, number>();
  for (const c of done) if (c.count >= c.item.repetitions) completed.set(c.item.categoryId, (completed.get(c.item.categoryId) ?? 0) + 1);

  const list = categories.map((c) => ({ key: c.key, total: total.get(c.id) ?? 0, completed: completed.get(c.id) ?? 0 }));
  return { date, categories: list.filter((c) => c.total > 0) };
}

export async function getItems(userId: string, key: string, date: string) {
  const category = await prisma.adhkarCategory.findUnique({ where: { key } });
  if (!category) throw notFound("Category not found");
  const [items, done] = await Promise.all([
    prisma.adhkarItem.findMany({ where: { categoryId: category.id, ...active }, orderBy: { sortOrder: "asc" } }),
    prisma.adhkarCompletion.findMany({ where: { userId, date: toDbDate(date), item: { categoryId: category.id } }, select: { itemId: true, count: true } }),
  ]);
  const counts = new Map(done.map((d) => [d.itemId, d.count]));
  return {
    date,
    category: key,
    items: items.map((i) => {
      const count = counts.get(i.id) ?? 0;
      return {
        id: i.id,
        slug: i.slug,
        title: i.title,
        arabic: i.arabic,
        transliteration: i.transliteration,
        translation: i.translation,
        source: i.source,
        repetitions: i.repetitions,
        count,
        completed: count >= i.repetitions,
      };
    }),
  };
}

/** Sets the repetition count for an item on a day. 0 removes the record; the count is capped at the recommended repetitions. */
export async function setCompletion(userId: string, itemId: string, date: string, count: number) {
  assertWritableDate(date);
  const item = await prisma.adhkarItem.findFirst({ where: { id: itemId, ...active } });
  if (!item) throw notFound("Item not found");
  const capped = Math.min(count, item.repetitions);
  const day = toDbDate(date);
  if (capped === 0) {
    await prisma.adhkarCompletion.deleteMany({ where: { userId, itemId, date: day } });
  } else {
    await prisma.adhkarCompletion.upsert({
      where: { userId_itemId_date: { userId, itemId, date: day } },
      update: { count: capped },
      create: { userId, itemId, date: day, count: capped },
    });
  }
  return { itemId, date, count: capped, repetitions: item.repetitions, completed: capped >= item.repetitions };
}

export async function getSummary(userId: string, date: string) {
  const c = await getCategories(userId, date);
  return {
    completed: c.categories.reduce((n, x) => n + x.completed, 0),
    total: c.categories.reduce((n, x) => n + x.total, 0),
  };
}

/** Days with any activity, newest first; `before` is exclusive. */
export async function getHistory(userId: string, before: string, limit: number) {
  const dates = await prisma.adhkarCompletion.groupBy({
    by: ["date"],
    where: { userId, date: { lt: toDbDate(before) } },
    orderBy: { date: "desc" },
    take: limit + 1,
  });
  const page = dates.slice(0, limit);
  if (page.length === 0) return { days: [], nextBefore: null };
  const [rows, total] = await Promise.all([
    prisma.adhkarCompletion.findMany({
      where: { userId, date: { in: page.map((p) => p.date) }, item: active },
      select: { date: true, count: true, item: { select: { repetitions: true } } },
    }),
    prisma.adhkarItem.count({ where: active }),
  ]);
  const done = new Map<string, number>();
  for (const r of rows) if (r.count >= r.item.repetitions) done.set(fromDbDate(r.date), (done.get(fromDbDate(r.date)) ?? 0) + 1);
  return {
    days: page.map((p) => ({ date: fromDbDate(p.date), completed: done.get(fromDbDate(p.date)) ?? 0, total })),
    nextBefore: dates.length > limit ? fromDbDate(page[page.length - 1]!.date) : null,
  };
}
