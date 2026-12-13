import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import type { PrayerNotificationSetting } from "../../generated/prisma/client.js";

export const PRAYERS = ["FAJR", "DHUHR", "ASR", "MAGHRIB", "ISHA"] as const;
export const prayerParams = z.object({ prayer: z.enum(PRAYERS) });
export const updatePrayerBody = z
  .object({
    enabled: z.boolean(),
    atPrayerTime: z.boolean(),
    minutesBefore: z.number().int().min(1).max(120).nullable(),
    sound: z.enum(["DEFAULT", "SILENT"]),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

const view = (prayer: (typeof PRAYERS)[number], r?: PrayerNotificationSetting) => ({
  prayer,
  enabled: r?.enabled ?? false,
  atPrayerTime: r?.atPrayerTime ?? true,
  minutesBefore: r?.minutesBefore ?? null,
  sound: r?.sound ?? "DEFAULT",
});

export async function listPrayerSettings(userId: string) {
  const rows = await prisma.prayerNotificationSetting.findMany({ where: { userId } });
  return PRAYERS.map((p) => view(p, rows.find((r) => r.prayer === p)));
}

export async function updatePrayerSetting(userId: string, prayer: (typeof PRAYERS)[number], b: z.infer<typeof updatePrayerBody>) {
  const row = await prisma.prayerNotificationSetting.upsert({ where: { userId_prayer: { userId, prayer } }, update: b, create: { userId, prayer, ...b } });
  return view(prayer, row);
}
