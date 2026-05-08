import { cookies } from "next/headers";
import { DEFAULT_LANGUAGE, getDictionary, isSupportedLanguage, LANGUAGE_STORAGE_KEY } from "./core";
import type { Dictionary, DictionaryKey, Language } from "./types";

function resolveByPath(dict: Dictionary, key: string): unknown {
  return key.split(".").reduce<unknown>((acc, part) => {
    if (typeof acc !== "object" || acc === null || !(part in acc)) {
      return undefined;
    }
    return (acc as Record<string, unknown>)[part];
  }, dict);
}

function formatTemplate(template: string, params?: Record<string, string | number>): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    const value = params[key];
    return value == null ? `{${key}}` : String(value);
  });
}

export async function getServerLanguage(): Promise<Language> {
  const jar = await cookies();
  const raw = jar.get(LANGUAGE_STORAGE_KEY)?.value;
  return isSupportedLanguage(raw) ? raw : DEFAULT_LANGUAGE;
}

export async function getServerTranslator() {
  const language = await getServerLanguage();
  const dictionary = getDictionary(language);
  const english = getDictionary(DEFAULT_LANGUAGE);
  const t = (key: DictionaryKey<Dictionary>, params?: Record<string, string | number>): string => {
    const raw = resolveByPath(dictionary, key);
    if (typeof raw === "string") {
      return formatTemplate(raw, params);
    }
    const fallback = resolveByPath(english, key);
    if (typeof fallback === "string") {
      return formatTemplate(fallback, params);
    }
    return key;
  };
  return { language, t };
}
