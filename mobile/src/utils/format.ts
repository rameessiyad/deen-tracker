import { parsePhoneNumberFromString } from "libphonenumber-js/mobile";

export function formatNumber(value: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale).format(value);
  } catch {
    return String(value);
  }
}

export function formatDate(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric" }).format(new Date(iso));
  } catch {
    return new Date(iso).toDateString();
  }
}

/** International display format, e.g. "+91 98765 43210". Falls back to the raw digits. */
export function formatPhone(countryCode: string | null, mobileNumber: string | null): string | null {
  if (!countryCode || !mobileNumber) return null;
  const parsed = parsePhoneNumberFromString(`${countryCode}${mobileNumber}`);
  return parsed ? parsed.formatInternational() : `${countryCode} ${mobileNumber}`;
}
