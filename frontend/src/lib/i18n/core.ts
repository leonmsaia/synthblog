import { enDictionary } from "./dictionaries/en";
import { esDictionary } from "./dictionaries/es";
import type { Dictionary, Language } from "./types";

export const DEFAULT_LANGUAGE: Language = "en";
export const LANGUAGE_STORAGE_KEY = "synthblog.language";

const DICTIONARIES: Record<Language, Dictionary> = {
  en: enDictionary,
  es: esDictionary,
};

export function isSupportedLanguage(value: unknown): value is Language {
  return value === "en" || value === "es";
}

export function getDictionary(language: Language): Dictionary {
  return DICTIONARIES[language] ?? enDictionary;
}
