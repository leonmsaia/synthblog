import type { PhotologTheme, ProfilePhotologBackgroundType, ProfileThemeConfig } from "@/lib/api/types";
import type { PhotologBackgroundPayload } from "@/lib/profile-theme/background";
import { applyPhotologBackgroundToElement, clearPhotologBackgroundInline } from "@/lib/profile-theme/background";
import { defaultProfileThemeConfig, RETRO_DEFAULTS } from "@/lib/profile-theme/defaults";
import { PROFILE_FONT_STACKS } from "@/lib/profile-theme/fonts";
import {
  contrastSafeForeground,
  contrastSafeLinkOnBackgrounds,
  panelDeepShade,
  secondaryTextForBackground,
} from "@/lib/retro-color-contrast";

const FONT_PRESETS: Record<string, string> = {
  georgia: "Georgia, 'Times New Roman', serif",
  verdana: "Verdana, Geneva, sans-serif",
  arial: "Arial, Helvetica, sans-serif",
  tahoma: "Tahoma, Arial, sans-serif",
  times: "'Times New Roman', Times, serif",
  trebuchet: "'Trebuchet MS', Helvetica, sans-serif",
  "comic-sans": "'Comic Sans MS', cursive, sans-serif",
  mono: "'Courier New', Courier, monospace",
};

export function resolvePhotologFontFamily(key: string | null | undefined): string | undefined {
  if (key == null || key === "" || key === "inherit") {
    return undefined;
  }
  if (PROFILE_FONT_STACKS[key]) {
    return PROFILE_FONT_STACKS[key];
  }
  return FONT_PRESETS[key] ?? key;
}

/** Content column width (compact = narrow, classic = medium, wide). */
export function photologContentWidthPx(profileLayout: string | null | undefined): number {
  switch (profileLayout) {
    case "narrow":
    case "compact":
      return 780;
    case "medium":
    case "classic":
      return 980;
    case "wide":
      return 1200;
    default:
      return 980;
  }
}

/** Strip from `<html>` when switching chrome sources (photolog vs app). */
export const PHOTOLOG_FONT_SIZE_CLASSES = [
  "photolog-font-xs",
  "photolog-font-sm",
  "photolog-font-md",
  "photolog-font-lg",
] as const;

/**
 * Maps user `font_size` to a global `html` class (see globals.css).
 * sm/md/lg = 12/14/16px base — inherited by body and most retro UI.
 */
export function photologFontSizeClass(fontSize: string | null | undefined): string {
  switch (fontSize) {
    case "xs":
      return "photolog-font-xs";
    case "sm":
      return "photolog-font-sm";
    case "md":
      return "photolog-font-md";
    case "lg":
      return "photolog-font-lg";
    case "inherit":
    case null:
    case undefined:
    case "":
    default:
      return "photolog-font-md";
  }
}

/** @deprecated Use `photologContentWidthPx` + `.photolog-page-container` + `--photolog-content-width`. */
export function photologFontSizeCss(fontSize: string | null | undefined): string | undefined {
  switch (fontSize) {
    case "xs":
      return "10px";
    case "sm":
      return "12px";
    case "md":
      return "14px";
    case "lg":
      return "16px";
    default:
      return undefined;
  }
}

/** @deprecated Tailwind max-width fought the CSS variable system. */
export function photologLayoutMaxClass(_layout: string | null | undefined): string {
  return "";
}

/** Mapeo inicial de variables CSS; valores = `RETRO_DEFAULTS` (sin literales sueltos). */
export const PHOTOLOG_RETRO_CSS_VAR_DEFAULTS: Record<string, string> = {
  "--retro-bg-main": RETRO_DEFAULTS.bgMain,
  "--retro-bg": RETRO_DEFAULTS.bgMain,
  "--retro-text-primary": RETRO_DEFAULTS.textPrimary,
  "--retro-text-secondary": RETRO_DEFAULTS.textSecondary,
  "--retro-page-text-primary": RETRO_DEFAULTS.textPrimary,
  "--retro-page-text-secondary": RETRO_DEFAULTS.textSecondary,
  "--retro-text": RETRO_DEFAULTS.textPrimary,
  "--retro-muted": RETRO_DEFAULTS.textSecondary,
  "--retro-link": RETRO_DEFAULTS.link,
  "--retro-link-hover": RETRO_DEFAULTS.linkHover,
  "--retro-border": RETRO_DEFAULTS.border,
  "--retro-panel-bg": RETRO_DEFAULTS.panelBg,
  "--retro-box-header-bg": RETRO_DEFAULTS.boxHeaderBg,
  "--retro-box-header-fg": RETRO_DEFAULTS.boxHeaderFg,
  "--retro-box-body-bg": RETRO_DEFAULTS.panelBg,
  "--retro-box-body-fg": RETRO_DEFAULTS.textPrimary,
  "--retro-header-bg": RETRO_DEFAULTS.boxHeaderBg,
  "--retro-caption": RETRO_DEFAULTS.textPrimary,
  "--retro-caption-dim": RETRO_DEFAULTS.textSecondary,
  "--retro-photo-well": RETRO_DEFAULTS.photoWell,
  "--retro-panel-deep": RETRO_DEFAULTS.panelDeep,
  "--retro-well-fg": RETRO_DEFAULTS.wellFg,
  "--retro-well-fg-muted": RETRO_DEFAULTS.wellFgMuted,
  "--fl-accent": RETRO_DEFAULTS.link,
  "--bg-color": RETRO_DEFAULTS.bgMain,
  "--text-color": RETRO_DEFAULTS.textPrimary,
  "--panel-color": RETRO_DEFAULTS.panelBg,
  "--retro-page": RETRO_DEFAULTS.bgMain,
  "--retro-panel": RETRO_DEFAULTS.panelBg,
  "--retro-nav": RETRO_DEFAULTS.panelBg,
  "--retro-border-light": RETRO_DEFAULTS.border,
};

export type PhotologBackgroundType = ProfilePhotologBackgroundType;

export type { PhotologBackgroundPayload } from "@/lib/profile-theme/background";

export type PhotologThemeDocumentPayload = {
  vars: Record<string, string>;
  background: PhotologBackgroundPayload;
  /** Applied on `<html>` for scalable base typography (globals.css). */
  chrome: { fontClass: string };
};

type PageThemeInput = {
  theme_config?: ProfileThemeConfig | null;
  photolog_theme?: PhotologTheme | null;
  photolog_chrome_override?: {
    font_size?: string | null;
    profile_layout?: string | null;
  };
};

function effectivePhotologChrome(profile: PageThemeInput | null | undefined): {
  profileLayout: string;
  fontSize: string | null | undefined;
} {
  const o = profile?.photolog_chrome_override;
  const th = profile?.photolog_theme;
  const profileLayout = (o?.profile_layout ?? th?.profile_layout ?? "classic") || "classic";
  const fontSize = o?.font_size !== undefined ? o.font_size : th?.font_size;
  return { profileLayout, fontSize };
}

function normalizeBackgroundType(raw: string | null | undefined): PhotologBackgroundType {
  switch (raw) {
    case "tile":
    case "repeat-x":
    case "repeat-y":
    case "glitter":
      return raw;
    case "color":
    default:
      return "color";
  }
}

function effectiveThemeConfig(profile: PageThemeInput | null | undefined): ProfileThemeConfig {
  const base = defaultProfileThemeConfig();
  const tc = profile?.theme_config;
  if (tc) {
    return { ...base, ...tc };
  }
  const legacy = profile?.photolog_theme;
  if (!legacy) {
    return base;
  }
  return {
    ...base,
    background_color: legacy.background_color ?? base.background_color,
    text_color: legacy.text_color ?? base.text_color,
    link_color: legacy.theme_color ?? base.link_color,
    panel_color: legacy.panel_color ?? base.panel_color,
    border_color: legacy.border_color ?? base.border_color,
    font_family: base.font_family,
    tagline: typeof legacy.tagline === "string" ? legacy.tagline : base.tagline,
    banner_media_asset_id: base.banner_media_asset_id,
    banner_url: legacy.banner_url ?? base.banner_url,
    show_recent_photos: legacy.show_recent_photos ?? base.show_recent_photos,
    show_friends: legacy.show_friends ?? base.show_friends,
    show_guestbook_preview: legacy.show_guestbook_preview ?? base.show_guestbook_preview,
    background_type: base.background_type,
    background_image_url: base.background_image_url,
    enable_blink: base.enable_blink,
    enable_marquee: base.enable_marquee,
    ascii_art: base.ascii_art,
  };
}

export function photologThemeDocumentPayload(
  profile: PageThemeInput | null | undefined,
): PhotologThemeDocumentPayload {
  const tc = effectiveThemeConfig(profile);
  const { profileLayout, fontSize } = effectivePhotologChrome(profile);
  const vars: Record<string, string> = { ...PHOTOLOG_RETRO_CSS_VAR_DEFAULTS };
  vars["--photolog-content-width"] = `${photologContentWidthPx(profileLayout)}px`;
  const fontClass = photologFontSizeClass(fontSize);

  const pageBg = tc.background_color;
  const panelBg = tc.panel_color;

  const pagePrimary = contrastSafeForeground(tc.text_color, pageBg);
  const pageSecondary = secondaryTextForBackground(pageBg);
  const panelPrimary = contrastSafeForeground(tc.text_color, panelBg);
  const panelSecondary = secondaryTextForBackground(panelBg);

  const linkColor = contrastSafeLinkOnBackgrounds(tc.link_color, [pageBg, panelBg, RETRO_DEFAULTS.boxHeaderBg], 3);

  vars["--retro-bg-main"] = pageBg;
  vars["--retro-bg"] = pageBg;
  vars["--retro-panel-bg"] = panelBg;
  vars["--retro-border"] = tc.border_color;
  vars["--retro-border-light"] = tc.border_color;

  vars["--retro-text-primary"] = panelPrimary;
  vars["--retro-text-secondary"] = panelSecondary;
  vars["--retro-page-text-primary"] = pagePrimary;
  vars["--retro-page-text-secondary"] = pageSecondary;
  vars["--retro-text"] = panelPrimary;
  vars["--retro-muted"] = panelSecondary;

  vars["--retro-link"] = linkColor;
  vars["--retro-link-hover"] = linkColor;
  vars["--fl-accent"] = linkColor;

  vars["--retro-box-body-bg"] = panelBg;
  vars["--retro-box-body-fg"] = panelPrimary;
  vars["--retro-box-header-bg"] = RETRO_DEFAULTS.boxHeaderBg;
  vars["--retro-box-header-fg"] = RETRO_DEFAULTS.boxHeaderFg;
  vars["--retro-header-bg"] = RETRO_DEFAULTS.boxHeaderBg;

  vars["--retro-caption"] = panelPrimary;
  vars["--retro-caption-dim"] = panelSecondary;

  vars["--retro-panel-deep"] = panelDeepShade(panelBg);
  vars["--retro-photo-well"] = RETRO_DEFAULTS.photoWell;
  vars["--retro-well-fg"] = RETRO_DEFAULTS.wellFg;
  vars["--retro-well-fg-muted"] = RETRO_DEFAULTS.wellFgMuted;

  vars["--bg-color"] = pageBg;
  vars["--text-color"] = pagePrimary;
  vars["--panel-color"] = panelBg;
  vars["--retro-page"] = pageBg;
  vars["--retro-panel"] = panelBg;
  vars["--retro-nav"] = panelBg;

  const stack = PROFILE_FONT_STACKS[tc.font_family];
  if (stack) {
    vars["--font-retro"] = stack;
  }

  const bgType = normalizeBackgroundType(tc.background_type ?? "color");
  const imageUrl =
    typeof tc.background_image_url === "string" && tc.background_image_url.trim() !== ""
      ? tc.background_image_url.trim()
      : null;

  return {
    vars,
    background: {
      type: bgType,
      color: tc.background_color,
      imageUrl,
    },
    chrome: { fontClass },
  };
}

export function photologThemeDocumentPayloadJson(
  profile: PageThemeInput | null | undefined,
): string {
  return JSON.stringify(photologThemeDocumentPayload(profile));
}

export { applyPhotologBackgroundToElement, clearPhotologBackgroundInline };

export function profileTagline(profile: PageThemeInput | null | undefined): string {
  const t = profile?.theme_config?.tagline ?? profile?.photolog_theme?.tagline;
  return typeof t === "string" ? t.trim() : "";
}
