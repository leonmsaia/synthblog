"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";
import { apiFetch } from "@/lib/apiFetch";
import {
  PHOTOLOG_FONT_SIZE_CLASSES,
  photologContentWidthPx,
  photologFontSizeClass,
} from "@/lib/photolog-theme";

const RESERVED_FIRST_SEGMENTS = new Set([
  "",
  "admin",
  "settings",
  "explore",
  "feed",
  "activity",
  "upload",
  "themes",
  "login",
  "register",
  "find",
  "api",
]);

/**
 * Rutas donde el chrome (ancho/texto) lo define el usuario vía `/api/settings`, no el photolog visitado.
 */
function isGlobalAppChromePath(pathname: string | null): boolean {
  if (pathname == null || pathname === "/") {
    return true;
  }
  const seg = pathname.split("/").filter(Boolean)[0];
  return RESERVED_FIRST_SEGMENTS.has(seg ?? "");
}

export function AppPhotologChrome() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    const root = document.documentElement;

    if (!isGlobalAppChromePath(pathname)) {
      return;
    }

    let cancelled = false;

    function stripAppFontClasses() {
      for (const c of PHOTOLOG_FONT_SIZE_CLASSES) {
        root.classList.remove(c);
      }
    }

    root.style.setProperty("--photolog-content-width", "980px");

    void (async () => {
      const res = await apiFetch("/api/settings");
      if (cancelled) {
        return;
      }

      stripAppFontClasses();

      if (!res.ok) {
        root.style.setProperty("--photolog-content-width", "980px");
        return;
      }

      let raw: unknown;
      try {
        raw = await res.json();
      } catch {
        root.style.setProperty("--photolog-content-width", "980px");
        return;
      }
      if (cancelled) {
        return;
      }

      const data =
        raw && typeof raw === "object" && "data" in raw ? (raw as { data: unknown }).data : null;
      if (!data || typeof data !== "object") {
        root.style.setProperty("--photolog-content-width", "980px");
        return;
      }

      const st = data as { profile_layout?: string | null; font_size?: string | null };
      const layout = st.profile_layout ?? "classic";
      root.style.setProperty("--photolog-content-width", `${photologContentWidthPx(layout)}px`);
      const fontClass = photologFontSizeClass(st.font_size);
      root.classList.add(fontClass);
    })();

    return () => {
      cancelled = true;
      stripAppFontClasses();
      root.style.removeProperty("--photolog-content-width");
    };
  }, [pathname]);

  return null;
}
