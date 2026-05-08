import type { ProfileThemeConfig } from "@/lib/api/types";

/**
 * Paleta retro canónica (alineada con `globals.css` :root).
 * Única fuente de verdad para fallbacks de contraste y payload CSS del photolog.
 */
export const RETRO_TEXT_PRIMARY_DEFAULT = "#000000" as const;
export const RETRO_TEXT_SECONDARY_DEFAULT = "#444444" as const;
export const RETRO_BG_MAIN_DEFAULT = "#e5e5e5" as const;
export const RETRO_PANEL_BG_DEFAULT = "#dcdcdc" as const;
export const RETRO_LINK_DEFAULT = "#0000ff" as const;
export const RETRO_LINK_HOVER_DEFAULT = "#0000ff" as const;

/** Borde / cabeceras / pozo foto — mismos valores que variables CSS globales. */
export const RETRO_BORDER_DEFAULT = "#444444" as const;
export const RETRO_BOX_HEADER_BG_DEFAULT = "#222222" as const;
export const RETRO_BOX_HEADER_FG_DEFAULT = "#e8e8e8" as const;
export const RETRO_PANEL_DEEP_DEFAULT = "#d0d0d0" as const;
export const RETRO_PHOTO_WELL_DEFAULT = "#000000" as const;
export const RETRO_WELL_FG_DEFAULT = "#e5e5e5" as const;
export const RETRO_WELL_FG_MUTED_DEFAULT = "#b8b8b8" as const;

/**
 * Objeto agrupado para consumo en mapeos (p. ej. `PHOTOLOG_RETRO_CSS_VAR_DEFAULTS`).
 * No duplicar literales fuera de este módulo.
 */
export const RETRO_DEFAULTS = {
  textPrimary: RETRO_TEXT_PRIMARY_DEFAULT,
  textSecondary: RETRO_TEXT_SECONDARY_DEFAULT,
  bgMain: RETRO_BG_MAIN_DEFAULT,
  panelBg: RETRO_PANEL_BG_DEFAULT,
  link: RETRO_LINK_DEFAULT,
  linkHover: RETRO_LINK_HOVER_DEFAULT,
  border: RETRO_BORDER_DEFAULT,
  boxHeaderBg: RETRO_BOX_HEADER_BG_DEFAULT,
  boxHeaderFg: RETRO_BOX_HEADER_FG_DEFAULT,
  panelDeep: RETRO_PANEL_DEEP_DEFAULT,
  photoWell: RETRO_PHOTO_WELL_DEFAULT,
  wellFg: RETRO_WELL_FG_DEFAULT,
  wellFgMuted: RETRO_WELL_FG_MUTED_DEFAULT,
} as const;

export type RetroDefaults = typeof RETRO_DEFAULTS;

/** Límite alineado con validación Laravel (`theme_config.ascii_art`). */
export const PHOTOLOG_ASCII_ART_MAX_CHARS = 1000 as const;

export function defaultProfileThemeConfig(): ProfileThemeConfig {
  return {
    background_color: RETRO_BG_MAIN_DEFAULT,
    background_type: "color",
    background_image_url: null,
    text_color: RETRO_TEXT_PRIMARY_DEFAULT,
    link_color: RETRO_LINK_DEFAULT,
    panel_color: RETRO_PANEL_BG_DEFAULT,
    border_color: RETRO_BORDER_DEFAULT,
    font_family: "Verdana",
    tagline: "",
    banner_media_asset_id: null,
    banner_url: null,
    show_recent_photos: true,
    show_friends: true,
    show_guestbook_preview: true,
    enable_blink: false,
    enable_marquee: false,
    ascii_art: null,
    onboarding_dismissed: false,
    mood_key: null,
    top_friend_user_ids: [],
    profile_stamps: [],
    divider_style: "none",
    cursor_sparkles: false,
    show_top_friends: true,
  };
}

/** Presets del editor (valores específicos; colores base suelen salir de `RETRO_DEFAULTS`). */
export const THEME_PRESETS: Record<string, Partial<ProfileThemeConfig>> = {
  classicGray: {
    background_color: "#E8E8E8",
    text_color: RETRO_TEXT_PRIMARY_DEFAULT,
    link_color: RETRO_LINK_DEFAULT,
    panel_color: "#F0F0F0",
    border_color: "#999999",
    font_family: "Verdana",
  },
  blackFotolog: {
    background_color: "#000000",
    text_color: "#FFFFFF",
    link_color: "#66AAFF",
    panel_color: "#111111",
    border_color: "#666666",
    font_family: "Verdana",
  },
  purpleFotolog: {
    background_color: "#1a0a2e",
    text_color: "#E8E0FF",
    link_color: "#CC99FF",
    panel_color: "#2d1b4e",
    border_color: "#8866CC",
    font_family: "Tahoma",
  },
};
