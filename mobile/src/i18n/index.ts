import { DEFAULT_LANGUAGE, LANGUAGES, type LanguageCode } from "@/constants";
import en from "./locales/en";
import ml from "./locales/ml";
import ar from "./locales/ar";
import hi from "./locales/hi";
import ur from "./locales/ur";

type Dict = { [k: string]: string | Dict };
const dictionaries: Record<LanguageCode, Dict> = { en, ml, ar, hi, ur };

function lookup(dict: Dict, key: string): string | undefined {
  let cur: string | Dict | undefined = dict;
  for (const part of key.split(".")) {
    if (typeof cur !== "object" || cur === undefined) return undefined;
    cur = cur[part];
  }
  return typeof cur === "string" ? cur : undefined;
}

export const hasTranslation = (key: string) => lookup(dictionaries[DEFAULT_LANGUAGE], key) !== undefined;

/** Looks up `key` in the language, falling back to English, then to the key itself. */
export function translate(lang: LanguageCode, key: string, params?: Record<string, string | number>): string {
  const raw = lookup(dictionaries[lang], key) ?? lookup(dictionaries[DEFAULT_LANGUAGE], key) ?? key;
  return params ? raw.replace(/\{\{(\w+)\}\}/g, (_, k: string) => String(params[k] ?? "")) : raw;
}

export const getLanguageMeta = (lang: LanguageCode) => LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
