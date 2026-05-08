"use client";

import { useLayoutEffect } from "react";

/**
 * Tipografía Fotolog (Arial 12px) en rutas `/[username]/*` para todos los visitantes.
 * Colores y fondo van en `PhotologDocumentTheme` (misma ruta, perfil público).
 */
export function PhotologTypography() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-photolog-typography", "");
    return () => {
      root.removeAttribute("data-photolog-typography");
    };
  }, []);

  return null;
}
