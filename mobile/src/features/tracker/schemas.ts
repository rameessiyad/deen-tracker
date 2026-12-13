import { z } from "zod";
import { toAsciiDigits } from "@/utils/format";

/** Optional whole number 1..1,000,000 typed as text (digits of any supported script are accepted). */
const target = z
  .string()
  .transform((v) => toAsciiDigits(v.trim()))
  .refine((v) => v === "" || (/^\d{1,7}$/.test(v) && Number(v) >= 1 && Number(v) <= 1_000_000), "form.targetInvalid");

export const dhikrSchema = z.object({
  arabic: z.string().trim().max(1000),
  transliteration: z.string().trim().min(1, "validation.required").max(120),
  translation: z.string().trim().max(500),
  targetCount: target,
});
export type DhikrForm = z.input<typeof dhikrSchema>;

export const habitSchema = z.object({
  name: z.string().trim().min(1, "validation.required").max(60),
  description: z.string().trim().max(200),
  targetCount: target,
});
export type HabitForm = z.input<typeof habitSchema>;

export const toTarget = (v: string): number | null => (v.trim() === "" ? null : Number(toAsciiDigits(v.trim())));
