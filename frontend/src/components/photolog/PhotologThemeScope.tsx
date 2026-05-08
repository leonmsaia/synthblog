"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  applyPhotologBackgroundToElement,
  clearPhotologBackgroundInline,
  PHOTOLOG_FONT_SIZE_CLASSES,
  type PhotologThemeDocumentPayload,
} from "@/lib/photolog-theme";

type Props = {
  /** `photologThemeDocumentPayloadJson(...)` — variables + fondo para vista previa. */
  themePayloadJson: string;
  children: ReactNode;
  className?: string;
};

function parsePayload(raw: string): PhotologThemeDocumentPayload | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as { vars?: unknown }).vars !== "object" ||
      (parsed as { vars: unknown }).vars === null
    ) {
      return null;
    }
    const p = parsed as Partial<PhotologThemeDocumentPayload>;
    const bg = p.background;
    if (typeof bg !== "object" || bg === null || typeof bg.type !== "string") {
      return null;
    }
    const fontClass =
      typeof p.chrome === "object" &&
      p.chrome !== null &&
      typeof (p.chrome as { fontClass?: unknown }).fontClass === "string"
        ? (p.chrome as { fontClass: string }).fontClass
        : "photolog-font-md";
    return { vars: p.vars as Record<string, string>, background: bg, chrome: { fontClass } };
  } catch {
    return null;
  }
}

/**
 * Vista previa del tema: mismas variables y fondo que en `<html>`, aplicadas al contenedor vía ref.
 */
export function PhotologThemeScope({ themePayloadJson, children, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const appliedKeysRef = useRef<string[]>([]);
  const fontClassRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const payload = parsePayload(themePayloadJson);
    if (!payload) {
      return;
    }

    const appliedKeys: string[] = [];

    for (const [key, value] of Object.entries(payload.vars)) {
      if (typeof value !== "string" || value === "" || !key.startsWith("--")) {
        continue;
      }
      el.style.setProperty(key, value);
      appliedKeys.push(key);
    }
    appliedKeysRef.current = appliedKeys;

    for (const c of PHOTOLOG_FONT_SIZE_CLASSES) {
      el.classList.remove(c);
    }
    if (fontClassRef.current) {
      el.classList.remove(fontClassRef.current);
    }
    el.classList.add(payload.chrome.fontClass);
    fontClassRef.current = payload.chrome.fontClass;

    applyPhotologBackgroundToElement(el, payload.background);

    return () => {
      for (const key of appliedKeysRef.current) {
        el.style.removeProperty(key);
      }
      appliedKeysRef.current = [];
      for (const c of PHOTOLOG_FONT_SIZE_CLASSES) {
        el.classList.remove(c);
      }
      if (fontClassRef.current) {
        el.classList.remove(fontClassRef.current);
        fontClassRef.current = null;
      }
      clearPhotologBackgroundInline(el);
    };
  }, [themePayloadJson]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
