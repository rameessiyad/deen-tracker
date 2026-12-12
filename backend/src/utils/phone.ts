import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";
import { badRequest } from "./errors.js";

export interface NormalizedPhone {
  e164: string; // +919876543210
  countryCode: string; // +91
  nationalNumber: string; // 9876543210
}

function toNormalized(parsed: ReturnType<typeof parsePhoneNumberFromString>): NormalizedPhone | null {
  if (!parsed || !parsed.isValid()) return null;
  return { e164: parsed.number, countryCode: `+${parsed.countryCallingCode}`, nationalNumber: parsed.nationalNumber };
}

/** Validates and normalizes a country code + number to E.164. */
export function normalizePhone(countryCode: string, mobileNumber: string): NormalizedPhone {
  const n = toNormalized(parsePhoneNumberFromString(`${countryCode}${mobileNumber.replace(/[\s-]/g, "")}`));
  if (!n) throw badRequest("INVALID_PHONE", "Invalid mobile number");
  return n;
}

/** Normalizes a free-form identifier; numbers without "+" are interpreted in `defaultCountry`. Returns null if invalid. */
export function tryNormalizeIdentifier(identifier: string, defaultCountry?: string): NormalizedPhone | null {
  const cleaned = identifier.replace(/[\s()-]/g, "");
  return toNormalized(parsePhoneNumberFromString(cleaned, cleaned.startsWith("+") ? undefined : (defaultCountry as CountryCode | undefined)));
}
