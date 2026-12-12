import { getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/mobile";
import { z } from "zod";

// Error messages are translation keys; screens translate them with t().

function isValidPhone(country: string, number: string): boolean {
  try {
    const parsed = parsePhoneNumberFromString(`+${getCountryCallingCode(country as CountryCode)}${number.replace(/[\s-]/g, "")}`);
    return !!parsed?.isValid();
  } catch {
    return false;
  }
}

export const passwordRule = z
  .string()
  .min(8, "validation.passwordMin")
  .regex(/[A-Za-z]/, "validation.passwordLetter")
  .regex(/\d/, "validation.passwordNumber");

const emailRule = z.string().trim().email("validation.emailInvalid");

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "validation.nameShort"),
    email: z.union([z.literal(""), emailRule]),
    country: z.string().min(2),
    mobileNumber: z.string().trim(),
    password: passwordRule,
    confirmPassword: z.string().min(1, "validation.required"),
  })
  .superRefine((v, ctx) => {
    if (!v.email && !v.mobileNumber) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "validation.contactRequired" });
    }
    if (v.mobileNumber && !isValidPhone(v.country, v.mobileNumber)) {
      ctx.addIssue({ code: "custom", path: ["mobileNumber"], message: "validation.phoneInvalid" });
    }
    if (v.password !== v.confirmPassword) {
      ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "validation.passwordMismatch" });
    }
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "validation.required"),
  password: z.string().min(1, "validation.required"),
});

export const forgotSchema = z.object({ email: emailRule });

export const resetSchema = z
  .object({ token: z.string().trim().min(20, "validation.required"), newPassword: passwordRule, confirmPassword: z.string().min(1, "validation.required") })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "validation.passwordMismatch" });

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "validation.nameShort"),
  email: z.union([z.literal(""), emailRule]),
});
