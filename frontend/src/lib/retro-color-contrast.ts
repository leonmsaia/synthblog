/**
 * Contraste legible para la paleta retro (WCAG reluminancia).
 * Los fallbacks de color provienen siempre de `@/lib/profile-theme/defaults`.
 */

import {
  RETRO_BG_MAIN_DEFAULT,
  RETRO_LINK_DEFAULT,
  RETRO_PANEL_BG_DEFAULT,
  RETRO_PANEL_DEEP_DEFAULT,
  RETRO_TEXT_PRIMARY_DEFAULT,
  RETRO_TEXT_SECONDARY_DEFAULT,
} from "@/lib/profile-theme/defaults";

type Rgb = { r: number; g: number; b: number };

function clamp255(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

/** Acepta #RGB o #RRGGBB (minúsculas/mayúsculas). */
export function parseHexColor(hex: string | null | undefined): Rgb | null {
  if (hex == null) {
    return null;
  }
  const h = hex.trim();
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(h);
  if (!m) {
    return null;
  }
  const raw = m[1];
  if (raw.length === 3) {
    return {
      r: parseInt(raw[0] + raw[0], 16),
      g: parseInt(raw[1] + raw[1], 16),
      b: parseInt(raw[2] + raw[2], 16),
    };
  }
  return {
    r: parseInt(raw.slice(0, 2), 16),
    g: parseInt(raw.slice(2, 4), 16),
    b: parseInt(raw.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const to = (n: number) => clamp255(n).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

export function relativeLuminance(rgb: Rgb): number {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const R = lin(rgb.r);
  const G = lin(rgb.g);
  const B = lin(rgb.b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const fg = parseHexColor(fgHex);
  const bg = parseHexColor(bgHex);
  if (!fg || !bg) {
    return 1;
  }
  const L1 = relativeLuminance(fg);
  const L2 = relativeLuminance(bg);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function mixHex(aHex: string, bHex: string, t: number): string {
  const a = parseHexColor(aHex);
  const b = parseHexColor(bHex);
  if (!a || !b) {
    return RETRO_PANEL_BG_DEFAULT;
  }
  const tClamped = Math.max(0, Math.min(1, t));
  return rgbToHex({
    r: a.r + (b.r - a.r) * tClamped,
    g: a.g + (b.g - a.g) * tClamped,
    b: a.b + (b.b - a.b) * tClamped,
  });
}

/** Fondo de relieve para paneles (inset / hover). */
export function panelDeepShade(panelBg: string): string {
  const rgb = parseHexColor(panelBg);
  if (!rgb) {
    return RETRO_PANEL_DEEP_DEFAULT;
  }
  const L = relativeLuminance(rgb);
  return L > 0.45 ? mixHex(panelBg, "#000000", 0.08) : mixHex(panelBg, "#ffffff", 0.1);
}

/**
 * Si `requested` no alcanza contraste sobre `background`, elige negro o blanco (o el fallback más legible).
 */
export function contrastSafeForeground(
  requested: string | null | undefined,
  background: string,
  minRatio = 4.5,
): string {
  const bg = parseHexColor(background);
  if (!bg) {
    return RETRO_TEXT_PRIMARY_DEFAULT;
  }
  const req = parseHexColor(requested);
  const primary = req ? rgbToHex(req) : RETRO_TEXT_PRIMARY_DEFAULT;
  if (contrastRatio(primary, background) >= minRatio) {
    return primary;
  }
  const black = RETRO_TEXT_PRIMARY_DEFAULT;
  const white = "#ffffff";
  const cBlack = contrastRatio(black, background);
  const cWhite = contrastRatio(white, background);
  if (cBlack >= minRatio && cWhite >= minRatio) {
    return cBlack >= cWhite ? black : white;
  }
  if (cBlack >= minRatio) {
    return black;
  }
  if (cWhite >= minRatio) {
    return white;
  }
  return cBlack > cWhite ? black : white;
}

/** Texto secundario sobre el mismo fondo que `primaryResolved`. */
export function secondaryTextForBackground(background: string): string {
  const bg = parseHexColor(background);
  if (!bg) {
    return RETRO_TEXT_SECONDARY_DEFAULT;
  }
  const L = relativeLuminance(bg);
  const candidate = L > 0.55 ? RETRO_TEXT_SECONDARY_DEFAULT : "#c8c8c8";
  if (contrastRatio(candidate, background) >= 4.5) {
    return rgbToHex(parseHexColor(candidate)!);
  }
  return contrastSafeForeground(candidate, background, 4.5);
}

/** Enlaces: mínimo 3:1 (componentes UI); cae a azul clásico o alto contraste. */
export function contrastSafeLink(requested: string | null | undefined, background: string): string {
  const bg = parseHexColor(background);
  if (!bg) {
    return RETRO_LINK_DEFAULT;
  }
  const candidates = [
    requested?.trim() || "",
    RETRO_LINK_DEFAULT,
    "#0000ee",
    "#0066cc",
    "#0055ff",
  ]
    .map((c) => parseHexColor(c))
    .filter((x): x is Rgb => x != null)
    .map(rgbToHex);

  const uniq = [...new Set(candidates)];
  let best = RETRO_LINK_DEFAULT;
  let bestScore = -1;
  for (const c of uniq) {
    const cr = contrastRatio(c, background);
    if (cr > bestScore) {
      best = c;
      bestScore = cr;
    }
  }
  if (bestScore >= 3) {
    return best;
  }
  return contrastSafeForeground(requested, background, 3);
}

/** Mejor enlace que cumpla contraste mínimo sobre varios fondos (página + panel). */
export function contrastSafeLinkOnBackgrounds(
  requested: string | null | undefined,
  backgrounds: string[],
  minRatio = 3,
): string {
  const bgs = backgrounds.map((b) => parseHexColor(b)).filter((x): x is Rgb => x != null);
  if (bgs.length === 0) {
    return RETRO_LINK_DEFAULT;
  }
  const hexBgs = bgs.map(rgbToHex);
  const pool = [
    requested?.trim() || "",
    RETRO_LINK_DEFAULT,
    "#0000ff",
    "#0066cc",
    "#0055ff",
    "#66aaff",
    "#ffffff",
    "#000000",
  ]
    .map((c) => parseHexColor(c))
    .filter((x): x is Rgb => x != null)
    .map(rgbToHex);

  const uniq = [...new Set(pool)];
  let best = RETRO_LINK_DEFAULT;
  let bestMin = -1;
  for (const c of uniq) {
    const minCr = Math.min(...hexBgs.map((bg) => contrastRatio(c, bg)));
    if (minCr > bestMin) {
      best = c;
      bestMin = minCr;
    }
  }
  if (bestMin >= minRatio) {
    return best;
  }
  return contrastSafeLink(requested, hexBgs[0] ?? RETRO_BG_MAIN_DEFAULT);
}
