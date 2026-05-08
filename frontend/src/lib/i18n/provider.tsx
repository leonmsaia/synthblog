"use client";

import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { parseMePayload } from "@/lib/auth/parse-me-payload";
import { apiFetch, AUTH_CHANGED_EVENT } from "@/lib/apiFetch";
import {
  DEFAULT_LANGUAGE,
  getDictionary,
  isSupportedLanguage,
  LANGUAGE_STORAGE_KEY,
} from "./core";
import type { Dictionary, DictionaryKey, Language } from "./types";

type TranslationContextValue = {
  language: Language;
  dictionary: Dictionary;
  t: (key: DictionaryKey<Dictionary>, params?: Record<string, string | number>) => string;
  setLanguage: (next: Language) => void;
};

export const TranslationContext = createContext<TranslationContextValue | null>(null);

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

export function TranslationProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(DEFAULT_LANGUAGE);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    document.cookie = `${LANGUAGE_STORAGE_KEY}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
  }, []);

  useEffect(() => {
    let cancelled = false;

    const localLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isSupportedLanguage(localLanguage)) {
      if (!cancelled) {
        setLanguage(localLanguage);
      }
    } else {
      document.documentElement.lang = DEFAULT_LANGUAGE;
    }

    void (async () => {
      try {
        const res = await apiFetch("/api/auth/me");
        if (!res.ok || cancelled) {
          return;
        }
        if (cancelled) {
          return;
        }
        const json: unknown = await res.json().catch(() => null);
        const me = parseMePayload(json);
        if (cancelled) {
          return;
        }
        if (me?.language && isSupportedLanguage(me.language)) {
          setLanguage(me.language);
        }
      } catch {
        // noop
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [setLanguage]);

  useEffect(() => {
    function syncLanguageFromSession() {
      void apiFetch("/api/auth/me").then(async (res) => {
        if (!res.ok) {
          return;
        }
        const json: unknown = await res.json().catch(() => null);
        const me = parseMePayload(json);
        if (me?.language && isSupportedLanguage(me.language)) {
          setLanguage(me.language);
        }
      });
    }
    window.addEventListener(AUTH_CHANGED_EVENT, syncLanguageFromSession);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, syncLanguageFromSession);
    };
  }, [setLanguage]);

  const dictionary = useMemo(() => getDictionary(language), [language]);

  const t = useCallback(
    (key: DictionaryKey<Dictionary>, params?: Record<string, string | number>): string => {
      const raw = resolveByPath(dictionary, key);
      if (typeof raw === "string") {
        return formatTemplate(raw, params);
      }
      const fallback = resolveByPath(getDictionary(DEFAULT_LANGUAGE), key);
      if (typeof fallback === "string") {
        return formatTemplate(fallback, params);
      }
      return key;
    },
    [dictionary],
  );

  const value = useMemo(
    () => ({
      language,
      dictionary,
      t,
      setLanguage,
    }),
    [dictionary, language, setLanguage, t],
  );

  return <TranslationContext.Provider value={value}>{children}</TranslationContext.Provider>;
}
