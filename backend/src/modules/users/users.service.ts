import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import type { User, UserSettings } from "../../generated/prisma/client.js";
import { badRequest, conflict, notFound } from "../../utils/errors.js";

export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(80).optional(),
    email: z.string().trim().toLowerCase().email().max(254).nullable().optional(),
    gender: z.enum(["MALE", "FEMALE"]).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

type UserWithPrayer = User & { prayerSettings?: { madhabSetAt: Date | null } | null };

/** Gender is private: it is only ever returned to its owner (this payload is only sent to the authenticated user). */
export const publicUser = (u: UserWithPrayer) => ({
  id: u.id,
  fullName: u.fullName,
  countryCode: u.countryCode,
  mobileNumber: u.mobileNumber,
  email: u.email,
  authProvider: u.authProvider,
  isEmailVerified: u.isEmailVerified,
  gender: u.gender,
  /** False until the user explicitly chose a madhab (the app then asks once, never overwriting a saved choice). */
  madhabSet: !!u.prayerSettings?.madhabSetAt,
  createdAt: u.createdAt,
});

export const publicSettings = (s: UserSettings) => ({ language: s.language, theme: s.theme, timezone: s.timezone });

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { settings: true, prayerSettings: true } });
  if (!user) throw notFound("User not found");
  return { user: publicUser(user), settings: user.settings ? publicSettings(user.settings) : null };
}

export async function updateMe(userId: string, input: z.infer<typeof updateProfileSchema>) {
  const current = await prisma.user.findUnique({ where: { id: userId } });
  if (!current) throw notFound("User not found");

  const data: { fullName?: string; email?: string | null; isEmailVerified?: boolean; gender?: "MALE" | "FEMALE" } = {};
  if (input.fullName !== undefined) data.fullName = input.fullName;
  if (input.gender !== undefined) data.gender = input.gender;
  if (input.email !== undefined && input.email !== current.email) {
    if (current.authProvider === "GOOGLE") throw badRequest("EMAIL_LOCKED", "Email is managed by your Google account");
    if (input.email === null && !current.normalizedPhone) throw badRequest("IDENTIFIER_REQUIRED", "Keep at least an email address or a mobile number");
    data.email = input.email;
    data.isEmailVerified = false;
  }
  try {
    const user = await prisma.user.update({ where: { id: userId }, data, include: { prayerSettings: true } });
    return publicUser(user);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw conflict("EMAIL_TAKEN", "Email is already in use");
    throw e;
  }
}
