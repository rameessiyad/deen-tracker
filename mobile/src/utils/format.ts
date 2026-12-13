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

/** Converts Arabic-Indic, Persian, Devanagari and Malayalam digits (typed on localized keyboards) to ASCII digits. */
export function toAsciiDigits(value: string): string {
  const ranges = [0x0660, 0x06f0, 0x0966, 0x0d66]; // zero code points of each digit block
  return value.replace(/[٠-٩۰-۹०-९൦-൯]/g, (ch) => {
    const code = ch.charCodeAt(0);
    const zero = ranges.filter((z) => z <= code).pop()!;
    return String(code - zero);
  });
}
