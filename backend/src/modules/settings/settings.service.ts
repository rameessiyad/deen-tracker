import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { languageSchema } from "../auth/auth.validation.js";
import { publicSettings } from "../users/users.service.js";

const isTimezone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

export const updateSettingsSchema = z
  .object({
    language: languageSchema.optional(),
    theme: z.enum(["SYSTEM", "LIGHT", "DARK"]).optional(),
    timezone: z.string().max(64).refine(isTimezone, "Invalid timezone").optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export async function getSettings(userId: string) {
  const s = await prisma.userSettings.upsert({ where: { userId }, update: {}, create: { userId } });
  return publicSettings(s);
}

export async function updateSettings(userId: string, input: z.infer<typeof updateSettingsSchema>) {
  const s = await prisma.userSettings.upsert({ where: { userId }, update: input, create: { userId, ...input } });
  return publicSettings(s);
}
