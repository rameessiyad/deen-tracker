import { z } from "zod";

export const LANGUAGES = ["en", "ml", "ar", "hi", "ur"] as const;
export const languageSchema = z.enum(LANGUAGES);

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number");

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(80),
    email: z.preprocess(emptyToUndefined, emailSchema.optional()),
    countryCode: z.preprocess(emptyToUndefined, z.string().regex(/^\+\d{1,4}$/, "Invalid country code").optional()),
    mobileNumber: z.preprocess(emptyToUndefined, z.string().trim().regex(/^[\d\s-]{4,18}$/, "Invalid mobile number").optional()),
    password: passwordSchema,
    language: languageSchema.optional(),
  })
  .superRefine((v, ctx) => {
    if (!v.email && !v.mobileNumber) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "Provide an email address or a mobile number" });
    }
    if (v.mobileNumber && !v.countryCode) {
      ctx.addIssue({ code: "custom", path: ["countryCode"], message: "Country code is required with a mobile number" });
    }
  });

/** `identifier` is either an email address or an international mobile number (e.g. +919876543210). */
export const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(254),
  password: z.string().min(1).max(128),
  defaultCountry: z.string().length(2).toUpperCase().optional(), // used to parse numbers typed without a "+" prefix
});
export const googleSchema = z.object({ idToken: z.string().min(20), language: languageSchema.optional() });
export const refreshSchema = z.object({ refreshToken: z.string().min(20) });
export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({ token: z.string().min(20).max(200), newPassword: passwordSchema });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
