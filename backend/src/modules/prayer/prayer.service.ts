import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import type { PrayerSettings } from "../../generated/prisma/client.js";
import { addDays, dateKeySchema } from "../../utils/date.js";
import { badRequest } from "../../utils/errors.js";
import { publicLocation } from "../location/location.service.js";
import { computeDay, defaultAngles, type CalcInput } from "./prayer.calc.js";

export const METHODS = ["MUSLIM_WORLD_LEAGUE", "EGYPTIAN", "KARACHI", "UMM_AL_QURA", "DUBAI", "MOONSIGHTING_COMMITTEE", "NORTH_AMERICA", "KUWAIT", "QATAR", "SINGAPORE", "TURKEY", "TEHRAN"] as const;
const adj = z.number().int().min(-60).max(60);

export const updateSettingsBody = z
  .object({
    method: z.enum(METHODS),
    madhab: z.enum(["SHAFI", "HANAFI"]),
    fajrAngle: z.number().min(5).max(30).nullable(),
    ishaAngle: z.number().min(5).max(30).nullable(),
    ishaInterval: z.number().int().min(0).max(180).nullable(),
    adjustments: z.object({ FAJR: adj, SUNRISE: adj, DHUHR: adj, ASR: adj, MAGHRIB: adj, ISHA: adj }).partial(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const timesQuery = z.object({ date: dateKeySchema });
export const rangeQuery = z.object({ from: dateKeySchema, days: z.coerce.number().int().min(1).max(31).default(14) });

export function publicSettings(s: PrayerSettings | null) {
  const method = s?.method ?? "MUSLIM_WORLD_LEAGUE";
  return {
    method,
    madhab: s?.madhab ?? "SHAFI",
    madhabSet: !!s?.madhabSetAt,
    fajrAngle: s?.fajrAngle ?? null,
    ishaAngle: s?.ishaAngle ?? null,
    ishaInterval: s?.ishaInterval ?? null,
    adjustments: { FAJR: s?.adjFajr ?? 0, SUNRISE: s?.adjSunrise ?? 0, DHUHR: s?.adjDhuhr ?? 0, ASR: s?.adjAsr ?? 0, MAGHRIB: s?.adjMaghrib ?? 0, ISHA: s?.adjIsha ?? 0 },
    /** What the chosen method uses when no override is set, so the UI can show "default: 18°". */
    defaults: defaultAngles(method),
  };
}

export async function getSettings(userId: string) {
  return publicSettings(await prisma.prayerSettings.findUnique({ where: { userId } }));
}

export async function updateSettings(userId: string, b: z.infer<typeof updateSettingsBody>) {
  const a = b.adjustments ?? {};
  const data = {
    ...(b.method && { method: b.method }),
    ...(b.madhab && { madhab: b.madhab, madhabSetAt: new Date() }),
    ...(b.fajrAngle !== undefined && { fajrAngle: b.fajrAngle }),
    ...(b.ishaAngle !== undefined && { ishaAngle: b.ishaAngle }),
    ...(b.ishaInterval !== undefined && { ishaInterval: b.ishaInterval }),
    ...(a.FAJR !== undefined && { adjFajr: a.FAJR }),
    ...(a.SUNRISE !== undefined && { adjSunrise: a.SUNRISE }),
    ...(a.DHUHR !== undefined && { adjDhuhr: a.DHUHR }),
    ...(a.ASR !== undefined && { adjAsr: a.ASR }),
    ...(a.MAGHRIB !== undefined && { adjMaghrib: a.MAGHRIB }),
    ...(a.ISHA !== undefined && { adjIsha: a.ISHA }),
  };
  // Switching method resets the angle overrides unless the caller sets them explicitly in the same request.
  if (b.method && b.fajrAngle === undefined && b.ishaAngle === undefined && b.ishaInterval === undefined) Object.assign(data, { fajrAngle: null, ishaAngle: null, ishaInterval: null });
  return publicSettings(await prisma.prayerSettings.upsert({ where: { userId }, update: data, create: { userId, ...data } }));
}

async function loadInput(userId: string) {
  const [loc, s] = await Promise.all([prisma.userLocation.findUnique({ where: { userId } }), prisma.prayerSettings.findUnique({ where: { userId } })]);
  if (!loc) throw badRequest("LOCATION_REQUIRED", "Set your location to calculate prayer times");
  const input: CalcInput = {
    latitude: Number(loc.latitude),
    longitude: Number(loc.longitude),
    timezone: loc.timezone,
    method: s?.method ?? "MUSLIM_WORLD_LEAGUE",
    madhab: s?.madhab ?? "SHAFI",
    fajrAngle: s?.fajrAngle ?? null,
    ishaAngle: s?.ishaAngle ?? null,
    ishaInterval: s?.ishaInterval ?? null,
    adj: { fajr: s?.adjFajr ?? 0, sunrise: s?.adjSunrise ?? 0, dhuhr: s?.adjDhuhr ?? 0, asr: s?.adjAsr ?? 0, maghrib: s?.adjMaghrib ?? 0, isha: s?.adjIsha ?? 0 },
  };
  return { loc, input, settings: publicSettings(s) };
}

function meta(ctx: Awaited<ReturnType<typeof loadInput>>) {
  return { location: publicLocation(ctx.loc), timezone: ctx.loc.timezone, method: ctx.settings.method, madhab: ctx.settings.madhab };
}

export async function getTimes(userId: string, date: string) {
  const ctx = await loadInput(userId);
  return { date, ...meta(ctx), times: computeDay(date, ctx.input) };
}

export async function getRange(userId: string, from: string, days: number) {
  const ctx = await loadInput(userId);
  return { from, ...meta(ctx), days: Array.from({ length: days }, (_, i) => { const date = addDays(from, i); return { date, times: computeDay(date, ctx.input) }; }) };
}
