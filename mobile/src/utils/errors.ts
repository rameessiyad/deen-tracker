import { ApiError } from "@/services/api";
import { hasTranslation } from "@/i18n";

/** Maps any thrown value to a translation key for a user-safe message. */
export function errorKey(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.isNetwork) return "errors.network";
    for (const key of [`errors.${e.code}`, `perr.${e.code}`]) if (hasTranslation(key)) return key;
    return "errors.generic";
  }
  return "errors.generic";
}

export const errorCode = (e: unknown) => (e instanceof ApiError ? e.code : undefined);
