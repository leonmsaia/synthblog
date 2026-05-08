import { enDictionary } from "./dictionaries/en";

export const SUPPORTED_LANGUAGES = ["en", "es"] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export type Dictionary = typeof enDictionary;

type Primitive = string | number | boolean | null | undefined;

type DotPrefix<T extends string> = T extends "" ? "" : `.${T}`;

export type DictionaryKey<T> = T extends Primitive
  ? ""
  : {
      [K in Extract<keyof T, string>]: `${K}${DotPrefix<DictionaryKey<T[K]>>}`;
    }[Extract<keyof T, string>];
