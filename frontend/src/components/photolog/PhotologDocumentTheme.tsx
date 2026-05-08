"use client";

import { useLayoutEffect, useRef } from "react";
import {
  applyPhotologBackgroundToElement,
  clearPhotologBackgroundInline,
  PHOTOLOG_FONT_SIZE_CLASSES,
  type PhotologThemeDocumentPayload,
} from "@/lib/photolog-theme";

type Props = {
  /** JSON de `photologThemeDocumentPayloadJson` (estable entre renders del servidor). */
  themePayloadJson: string;
};

function parsePayload(raw: string): PhotologThemeDocumentPayload | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("vars" in parsed) ||
      !("background" in parsed) ||
      typeof (parsed as { vars: unknown }).vars !== "object" ||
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
 * Variables CSS del photolog en `<html>` + fondo retro (imagen / repetición).
 * Limpieza al salir: quita atributo, variables y estilos de fondo en línea.
 */
export function PhotologDocumentTheme({ themePayloadJson }: Props) {
  const appliedVarKeysRef = useRef<string[]>([]);
  const appliedFontClassRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    const payload = parsePayload(themePayloadJson);
    if (!payload) {
      return;
    }

    const root = document.documentElement;
    const appliedKeys: string[] = [];

    root.setAttribute("data-photolog-theme", "active");
    root.setAttribute("data-photolog-typography", "");

    for (const [key, value] of Object.entries(payload.vars)) {
      if (typeof value !== "string" || value === "" || !key.startsWith("--")) {
        continue;
      }
      root.style.setProperty(key, value);
      appliedKeys.push(key);
    }
    appliedVarKeysRef.current = appliedKeys;

    for (const c of PHOTOLOG_FONT_SIZE_CLASSES) {
      root.classList.remove(c);
    }
    root.classList.add(payload.chrome.fontClass);
    appliedFontClassRef.current = payload.chrome.fontClass;

    applyPhotologBackgroundToElement(root, payload.background);

    return () => {
      root.removeAttribute("data-photolog-theme");
      root.removeAttribute("data-photolog-typography");
      for (const key of appliedVarKeysRef.current) {
        root.style.removeProperty(key);
      }
      appliedVarKeysRef.current = [];
      if (appliedFontClassRef.current) {
        root.classList.remove(appliedFontClassRef.current);
        appliedFontClassRef.current = null;
      }
      for (const c of PHOTOLOG_FONT_SIZE_CLASSES) {
        root.classList.remove(c);
      }
      clearPhotologBackgroundInline(root);
    };
  }, [themePayloadJson]);

  return null;
}
