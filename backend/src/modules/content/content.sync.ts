import { prisma } from "../../config/prisma.js";
import { ADHKAR, ADHKAR_CATEGORY_KEYS } from "../../content/adhkar.js";
import { BUILT_IN_DHIKR } from "../../content/dhikr.js";

/**
 * Idempotently upserts the built-in content (src/content) into the database by slug/key.
 * Never touches user-created rows. Adhkar that disappear from the content files are deactivated, not deleted,
 * so existing completion history keeps its reference.
 */
export async function syncContent() {
  const categories = ADHKAR_CATEGORY_KEYS.map((key, sortOrder) =>
    prisma.adhkarCategory.upsert({ where: { key }, update: { sortOrder }, create: { key, sortOrder } }),
  );
  const dhikr = BUILT_IN_DHIKR.map((d, sortOrder) => {
    const data = {
      isBuiltIn: true,
      arabic: d.arabic,
      transliteration: d.transliteration,
      translation: d.translation,
      category: d.category,
      targetCount: d.defaultTarget,
      source: d.source,
      sortOrder,
    };
    return prisma.dhikr.upsert({ where: { slug: d.slug }, update: data, create: { slug: d.slug, ...data } });
  });
  // Each upsert is independent and idempotent, so no transaction is needed (and a long one would time out on a remote DB).
  await Promise.all([...categories, ...dhikr]);

  const cats = await prisma.adhkarCategory.findMany({ select: { id: true, key: true } });
  const idByKey = new Map(cats.map((c) => [c.key, c.id]));
  const items = ADHKAR.map((a, sortOrder) => {
    const data = {
      categoryId: idByKey.get(a.category)!,
      title: a.title,
      arabic: a.arabic,
      transliteration: a.transliteration,
      translation: a.translation,
      source: a.source,
      repetitions: a.repetitions,
      sortOrder,
      isActive: true,
    };
    return prisma.adhkarItem.upsert({ where: { slug: a.slug }, update: data, create: { slug: a.slug, ...data } });
  });
  const retire = prisma.adhkarItem.updateMany({ where: { slug: { notIn: ADHKAR.map((a) => a.slug) } }, data: { isActive: false } });
  await Promise.all([...items, retire]);
}
