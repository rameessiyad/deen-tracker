import { hasTranslation } from "@/i18n";

/** Starter habits show a localized name until the user renames them. */
export function habitDisplayName(h: { name: string; templateKey: string | null }, t: (key: string) => string): string {
  const key = h.templateKey ? `habits.templates.${h.templateKey}` : null;
  return key && hasTranslation(key) ? t(key) : h.name;
}
