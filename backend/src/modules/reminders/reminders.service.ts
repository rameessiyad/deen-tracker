import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import type { CustomReminder } from "../../generated/prisma/client.js";
import { badRequest, notFound } from "../../utils/errors.js";

const MAX_REMINDERS = 50;
const ADHKAR_KEYS = ["morning", "evening", "dailyDuas", "beforeSleep", "afterWaking", "general"] as const;
const optionalText = (max: number) => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(max).nullable().optional());

export const idParams = z.object({ id: z.uuid() });

const shape = {
  type: z.enum(["DHIKR", "ADHKAR", "HABIT", "CUSTOM"]),
  title: z.string().trim().min(1).max(80),
  description: optionalText(300),
  timeOfDay: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:mm"),
  recurrence: z.enum(["DAILY", "WEEKLY", "DAYS"]),
  weekdays: z.array(z.number().int().min(1).max(7)).max(7),
  enabled: z.boolean(),
  dhikrId: z.uuid().nullable().optional(),
  habitId: z.uuid().nullable().optional(),
  adhkarCategory: z.enum(ADHKAR_KEYS).nullable().optional(),
  targetCount: z.number().int().min(1).max(1_000_000).nullable().optional(),
};

/** WEEKLY needs exactly one weekday, DAYS at least one; DAILY ignores them. */
function checkRecurrence(v: { recurrence?: string; weekdays?: number[] }) {
  if (v.recurrence === "WEEKLY" && v.weekdays?.length !== 1) throw badRequest("REMINDER_DAYS_INVALID", "Pick one weekday for a weekly reminder");
  if (v.recurrence === "DAYS" && !v.weekdays?.length) throw badRequest("REMINDER_DAYS_INVALID", "Pick at least one day");
}

export const createBody = z.object({ ...shape, enabled: shape.enabled.default(true), weekdays: shape.weekdays.default([]) });
export const updateBody = z.object(shape).partial().refine((v) => Object.keys(v).length > 0, "Nothing to update");

const view = (r: CustomReminder & { dhikr?: { transliteration: string } | null; habit?: { name: string } | null }) => ({
  id: r.id,
  type: r.type,
  title: r.title,
  description: r.description,
  timeOfDay: r.timeOfDay,
  recurrence: r.recurrence,
  weekdays: [...r.weekdays].sort((a, b) => a - b),
  enabled: r.enabled,
  dhikrId: r.dhikrId,
  habitId: r.habitId,
  adhkarCategory: r.adhkarCategory,
  targetCount: r.targetCount,
  linkedName: r.dhikr?.transliteration ?? r.habit?.name ?? null,
});

const include = { dhikr: { select: { transliteration: true } }, habit: { select: { name: true } } } as const;

/** Linked dhikr/habit must be the user's own (or a built-in dhikr); never trust ids from the client. */
async function assertLinks(userId: string, v: { dhikrId?: string | null; habitId?: string | null }) {
  if (v.dhikrId && !(await prisma.dhikr.findFirst({ where: { id: v.dhikrId, OR: [{ userId }, { userId: null }] }, select: { id: true } }))) throw notFound("Dhikr not found");
  if (v.habitId && !(await prisma.dailyHabit.findFirst({ where: { id: v.habitId, userId }, select: { id: true } }))) throw notFound("Habit not found");
}

export async function listReminders(userId: string) {
  const rows = await prisma.customReminder.findMany({ where: { userId }, include, orderBy: [{ timeOfDay: "asc" }, { createdAt: "asc" }] });
  return { reminders: rows.map(view) };
}

export async function createReminder(userId: string, b: z.infer<typeof createBody>) {
  checkRecurrence(b);
  if ((await prisma.customReminder.count({ where: { userId } })) >= MAX_REMINDERS) throw badRequest("REMINDER_LIMIT", `You can have up to ${MAX_REMINDERS} reminders`);
  await assertLinks(userId, b);
  const row = await prisma.customReminder.create({ data: { ...b, weekdays: b.recurrence === "DAILY" ? [] : [...new Set(b.weekdays)], userId }, include });
  return view(row);
}

export async function updateReminder(userId: string, id: string, b: z.infer<typeof updateBody>) {
  const cur = await prisma.customReminder.findFirst({ where: { id, userId } });
  if (!cur) throw notFound("Reminder not found");
  const merged = { recurrence: b.recurrence ?? cur.recurrence, weekdays: b.weekdays ?? cur.weekdays };
  checkRecurrence(merged);
  await assertLinks(userId, b);
  const row = await prisma.customReminder.update({
    where: { id },
    data: { ...b, ...(merged.recurrence === "DAILY" ? { weekdays: [] } : b.weekdays ? { weekdays: [...new Set(b.weekdays)] } : {}) },
    include,
  });
  return view(row);
}

export async function deleteReminder(userId: string, id: string) {
  const { count } = await prisma.customReminder.deleteMany({ where: { id, userId } });
  if (!count) throw notFound("Reminder not found");
  return { deleted: true };
}
