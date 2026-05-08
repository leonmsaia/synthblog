"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PhotologTaglineEffects } from "@/components/photolog/PhotologTaglineEffects";
import { PhotologThemeScope } from "@/components/photolog/PhotologThemeScope";
import { RetroAsciiBlock, RetroPanel } from "@/components/retro";
import { apiFetch } from "@/lib/apiFetch";
import type {
  FavoriteUser,
  ProfileDividerStyle,
  ProfilePhotologBackgroundType,
  ProfileThemeConfig,
  User,
} from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";
import { defaultProfileThemeConfig, PHOTOLOG_ASCII_ART_MAX_CHARS, THEME_PRESETS } from "@/lib/profile-theme/defaults";
import { PROFILE_FONT_STACKS, PROFILE_THEME_FONT_OPTIONS } from "@/lib/profile-theme/fonts";
import { RETRO_COLOR_SWATCHES } from "@/lib/profile-theme/palette";
import { photologThemeDocumentPayloadJson } from "@/lib/photolog-theme";

type Props = {
  initial: ProfileThemeConfig | null | undefined;
  onSaved?: (user: User) => void;
  photologUsername: string;
  /** Misma anchura/escala que Apariencia (vista previa alineada con el photolog real). */
  chrome?: { font_size: string | null; profile_layout: string | null };
};

function mergeInitial(initial: ProfileThemeConfig | null | undefined): ProfileThemeConfig {
  return { ...defaultProfileThemeConfig(), ...(initial ?? {}) };
}

function ColorPickerRow({
  label,
  value,
  onPick,
}: {
  label: string;
  value: string;
  onPick: (hex: string) => void;
}) {
  return (
    <tr className="border-b border-[var(--retro-border-light)]">
      <th className="w-[120px] py-1 align-top text-left text-[10px] font-bold">{label}</th>
      <td className="py-1">
        <div className="flex max-w-[320px] flex-wrap gap-0.5">
          {RETRO_COLOR_SWATCHES.map((c) => (
            <button
              key={`${label}-${c.hex}`}
              type="button"
              title={`${c.label} (${c.hex})`}
              aria-label={`${label}: ${c.label}`}
              className={`h-4 w-4 shrink-0 border ${
                value.toUpperCase() === c.hex.toUpperCase()
                  ? "border-[var(--retro-link)] ring-1 ring-[var(--retro-link)]"
                  : "border-[var(--retro-border)]"
              }`}
              style={{ backgroundColor: c.hex }}
              onClick={() => onPick(c.hex)}
            />
          ))}
        </div>
        <span className="mt-0.5 block text-[9px] text-[var(--retro-muted)]">{value}</span>
      </td>
    </tr>
  );
}

export function SettingsPhotologThemeForm({ initial, onSaved, photologUsername, chrome }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const base = useMemo(() => mergeInitial(initial), [initial]);
  const [draft, setDraft] = useState<ProfileThemeConfig>(base);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [bannerBusy, setBannerBusy] = useState(false);
  const [tileBusy, setTileBusy] = useState(false);
  const [shareName, setShareName] = useState("");
  const [sharePublic, setSharePublic] = useState(true);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareSaved, setShareSaved] = useState(false);
  const [favoriteUsers, setFavoriteUsers] = useState<FavoriteUser[]>([]);

  useEffect(() => {
    setDraft(mergeInitial(initial));
  }, [initial]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await apiFetch(`/api/favorites/${encodeURIComponent(photologUsername)}`);
        if (!res.ok || cancelled) {
          return;
        }
        const raw: unknown = await res.json();
        const list = Array.isArray(raw) ? (raw as FavoriteUser[]) : [];
        if (!cancelled) {
          setFavoriteUsers(list);
        }
      } catch {
        if (!cancelled) {
          setFavoriteUsers([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [photologUsername]);

  function addTopFriendId(id: number) {
    setDraft((d) => {
      const cur = [...(d.top_friend_user_ids ?? [])];
      if (cur.includes(id) || cur.length >= 8) {
        return d;
      }
      return { ...d, top_friend_user_ids: [...cur, id] };
    });
  }

  function removeTopFriendId(id: number) {
    setDraft((d) => ({
      ...d,
      top_friend_user_ids: (d.top_friend_user_ids ?? []).filter((x) => x !== id),
    }));
  }

  function moveTopFriendId(id: number, dir: -1 | 1) {
    setDraft((d) => {
      const cur = [...(d.top_friend_user_ids ?? [])];
      const i = cur.indexOf(id);
      if (i < 0) {
        return d;
      }
      const j = i + dir;
      if (j < 0 || j >= cur.length) {
        return d;
      }
      const next = [...cur];
      [next[i], next[j]] = [next[j], next[i]];
      return { ...d, top_friend_user_ids: next };
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await apiFetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          theme_config: {
            background_color: draft.background_color,
            background_type: draft.background_type ?? "color",
            background_image_url: draft.background_image_url?.trim() || null,
            text_color: draft.text_color,
            link_color: draft.link_color,
            panel_color: draft.panel_color,
            border_color: draft.border_color,
            font_family: draft.font_family,
            tagline: draft.tagline,
            banner_media_asset_id: draft.banner_media_asset_id,
            show_recent_photos: draft.show_recent_photos,
            show_friends: draft.show_friends,
            show_guestbook_preview: draft.show_guestbook_preview,
            enable_blink: draft.enable_blink === true,
            enable_marquee: draft.enable_marquee === true,
            ascii_art: draft.ascii_art?.trim() ? draft.ascii_art.trim() : null,
            divider_style: (draft.divider_style ?? "none") as ProfileDividerStyle,
            cursor_sparkles: draft.cursor_sparkles === true,
            show_top_friends: draft.show_top_friends !== false,
            top_friend_user_ids: draft.top_friend_user_ids ?? [],
            profile_stamps: (draft.profile_stamps ?? []).filter(
              (u) => typeof u === "string" && u.trim().startsWith("https://"),
            ),
          },
        }),
      });
      const raw: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          typeof raw === "object" &&
          raw !== null &&
          "message" in raw &&
          typeof (raw as { message: unknown }).message === "string"
            ? (raw as { message: string }).message
            : t("settings.saveThemeError");
        setError(msg);
        return;
      }
      const root = raw as { user?: User };
      if (root.user) {
        onSaved?.(root.user);
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError(t("settings.saveThemeNetworkError"));
    } finally {
      setSaving(false);
    }
  }

  async function onBannerSelected(file: File | undefined) {
    if (!file) {
      return;
    }
    setBannerBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await apiFetch("/api/profile/banner", {
        method: "POST",
        body: fd,
      });
      const raw: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          typeof raw === "object" &&
          raw !== null &&
          "message" in raw &&
          typeof (raw as { message: unknown }).message === "string"
            ? (raw as { message: string }).message
            : t("settings.uploadBannerError");
        setError(msg);
        return;
      }
      const data = raw as { data?: { banner_url?: string; banner_media_asset_id?: number } };
      if (data.data?.banner_url != null) {
        setDraft((d) => ({
          ...d,
          banner_url: data.data?.banner_url,
          banner_media_asset_id: data.data?.banner_media_asset_id ?? null,
        }));
      }
      router.refresh();
    } catch {
      setError(t("settings.uploadBannerNetworkError"));
    } finally {
      setBannerBusy(false);
    }
  }

  async function onTileSelected(file: File | undefined) {
    if (!file) {
      return;
    }
    setTileBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await apiFetch("/api/profile/theme-background", {
        method: "POST",
        body: fd,
      });
      const raw: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          typeof raw === "object" &&
          raw !== null &&
          "message" in raw &&
          typeof (raw as { message: unknown }).message === "string"
            ? (raw as { message: string }).message
            : t("settings.uploadTextureError");
        setError(msg);
        return;
      }
      const data = raw as { data?: { background_image_url?: string } };
      if (data.data?.background_image_url != null) {
        setDraft((d) => ({
          ...d,
          background_image_url: data.data?.background_image_url,
        }));
      }
      router.refresh();
    } catch {
      setError(t("settings.uploadTextureNetworkError"));
    } finally {
      setTileBusy(false);
    }
  }

  const previewThemeJson = useMemo(
    () =>
      photologThemeDocumentPayloadJson({
        theme_config: draft,
        photolog_chrome_override: {
          font_size: chrome?.font_size ?? null,
          profile_layout: chrome?.profile_layout ?? "classic",
        },
      }),
    [draft, chrome?.font_size, chrome?.profile_layout],
  );

  const bgType = (draft.background_type ?? "color") as ProfilePhotologBackgroundType;

  async function onSaveAsCommunityTheme() {
    const name = shareName.trim();
    if (name === "") {
      setShareError(t("themes.nameRequired"));
      return;
    }
    setShareBusy(true);
    setShareError(null);
    setShareSaved(false);
    try {
      const res = await apiFetch("/api/themes", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name,
          is_public: sharePublic,
          config: {
            background_color: draft.background_color,
            background_type: draft.background_type ?? "color",
            background_image_url: draft.background_image_url?.trim() || null,
            text_color: draft.text_color,
            link_color: draft.link_color,
            panel_color: draft.panel_color,
            border_color: draft.border_color,
            font_family: draft.font_family,
            tagline: draft.tagline,
            show_recent_photos: draft.show_recent_photos,
            show_friends: draft.show_friends,
            show_guestbook_preview: draft.show_guestbook_preview,
            enable_blink: draft.enable_blink === true,
            enable_marquee: draft.enable_marquee === true,
            ascii_art: draft.ascii_art?.trim() ? draft.ascii_art.trim() : null,
          },
        }),
      });
      const raw: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          typeof raw === "object" &&
          raw !== null &&
          "message" in raw &&
          typeof (raw as { message: unknown }).message === "string"
            ? (raw as { message: string }).message
            : t("themes.saveAsError");
        setShareError(msg);
        return;
      }
      setShareSaved(true);
    } catch {
      setShareError(t("settings.saveThemeNetworkError"));
    } finally {
      setShareBusy(false);
    }
  }

  return (
    <div className="space-y-3 text-[11px]">
      {saved ? <p className="font-bold text-[var(--retro-link)]">{t("settings.photologThemeSaved")}</p> : null}
      {error ? <p className="font-bold text-red-700">{error}</p> : null}

      <RetroPanel title={t("settings.photologPreviewTitle")} variant="muted">
        <PhotologThemeScope
          themePayloadJson={previewThemeJson}
          className="max-w-[420px] min-h-[140px] overflow-hidden border border-[var(--retro-border)] p-2"
        >
          <div className="text-[10px] font-bold italic text-[var(--retro-link)]">
            <PhotologTaglineEffects
              text={draft.tagline.trim() || t("settings.previewTaglinePlaceholder")}
              themeConfig={draft}
            />
          </div>
          {draft.ascii_art?.trim() ? (
            <div className="mt-2 max-w-full overflow-hidden">
              <RetroAsciiBlock text={draft.ascii_art} />
            </div>
          ) : null}
          <p className="mt-1 text-[11px] font-bold text-[var(--retro-text)]">{t("settings.photologPreviewName")}</p>
          <div className="mt-1 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5 text-[10px] text-[var(--retro-text)]">
            {t("settings.panelPreview")} · <span className="text-[var(--retro-link)]">{t("settings.panelLink")}</span>
          </div>
        </PhotologThemeScope>
      </RetroPanel>

      <fieldset className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-1.5">
        <legend className="px-1 text-[10px] font-bold">{t("settings.backgroundLegend")}</legend>
        <div className="flex flex-col gap-1 text-[10px]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="photolog_bg_type"
              checked={bgType === "color"}
              onChange={() => setDraft((d) => ({ ...d, background_type: "color" }))}
            />
            {t("settings.bgTypeColor")}
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="photolog_bg_type"
              checked={bgType === "tile"}
              onChange={() => setDraft((d) => ({ ...d, background_type: "tile" }))}
            />
            {t("settings.bgTypeTile")}
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="photolog_bg_type"
              checked={bgType === "repeat-x"}
              onChange={() => setDraft((d) => ({ ...d, background_type: "repeat-x" }))}
            />
            {t("settings.bgTypeRepeatX")}
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="photolog_bg_type"
              checked={bgType === "repeat-y"}
              onChange={() => setDraft((d) => ({ ...d, background_type: "repeat-y" }))}
            />
            {t("settings.bgTypeRepeatY")}
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="photolog_bg_type"
              checked={bgType === "glitter"}
              onChange={() => setDraft((d) => ({ ...d, background_type: "glitter" }))}
            />
            {t("settings.bgTypeGlitter")}
          </label>
        </div>
        {bgType !== "color" ? (
          <div className="mt-2 space-y-1 border-t border-[var(--retro-border)] pt-2 text-[10px]">
            <label className="block">
              <span className="mb-0.5 block font-bold">{t("settings.backgroundImageUrl")}</span>
              <input
                type="url"
                value={draft.background_image_url ?? ""}
                onChange={(ev) =>
                  setDraft((d) => ({ ...d, background_image_url: ev.target.value || null }))
                }
                className="w-full border border-[var(--retro-border)] bg-white px-1 py-0.5 text-[11px]"
                placeholder="https://ejemplo.com/textura.png"
              />
            </label>
            <div>
              <span className="mb-0.5 block font-bold">{t("settings.backgroundUpload")}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                disabled={tileBusy}
                className="max-w-full text-[10px]"
                onChange={(ev) => void onTileSelected(ev.target.files?.[0])}
              />
            </div>
          </div>
        ) : null}
      </fieldset>

      <fieldset className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-1.5">
        <legend className="px-1 text-[10px] font-bold">{t("settings.embellishmentsLegend")}</legend>
        <p className="mb-1 text-[9px] text-[var(--retro-muted)]">{t("settings.embellishmentsHint")}</p>
        <label className="block py-0.5 text-[10px]">
          <span className="mb-0.5 block font-bold">{t("settings.dividerStyle")}</span>
          <select
            value={draft.divider_style ?? "none"}
            onChange={(ev) =>
              setDraft((d) => ({ ...d, divider_style: ev.target.value as ProfileDividerStyle }))
            }
            className="border border-[var(--retro-border)] bg-white px-1 py-0.5 text-[10px]"
          >
            <option value="none">{t("settings.dividerNone")}</option>
            <option value="stars">{t("settings.dividerStars")}</option>
            <option value="hearts">{t("settings.dividerHearts")}</option>
            <option value="cyber">{t("settings.dividerCyber")}</option>
            <option value="glitter_line">{t("settings.dividerGlitter")}</option>
          </select>
        </label>
        <label className="flex cursor-pointer items-center gap-2 py-0.5 text-[10px]">
          <input
            type="checkbox"
            checked={draft.cursor_sparkles === true}
            onChange={(ev) => setDraft((d) => ({ ...d, cursor_sparkles: ev.target.checked }))}
          />
          {t("settings.cursorSparkles")}
        </label>
        <label className="flex cursor-pointer items-center gap-2 py-0.5 text-[10px]">
          <input
            type="checkbox"
            checked={draft.show_top_friends !== false}
            onChange={(ev) => setDraft((d) => ({ ...d, show_top_friends: ev.target.checked }))}
          />
          {t("settings.showTopFriends")}
        </label>
        <label className="mt-2 block text-[10px]">
          <span className="mb-0.5 block font-bold">{t("settings.profileStamps")}</span>
          <span className="mb-1 block text-[9px] text-[var(--retro-muted)]">
            {t("settings.profileStampsHint")}
          </span>
          <textarea
            value={(draft.profile_stamps ?? []).join("\n")}
            rows={4}
            spellCheck={false}
            className="box-border w-full max-w-full border border-[var(--retro-border)] bg-white px-1 py-0.5 font-mono text-[9px]"
            onChange={(ev) =>
              setDraft((d) => ({
                ...d,
                profile_stamps: ev.target.value
                  .split(/\r?\n/)
                  .map((s) => s.trim())
                  .filter(Boolean),
              }))
            }
          />
        </label>
        <div className="mt-2 border-t border-[var(--retro-border-light)] pt-2 text-[10px]">
          <span className="mb-1 block font-bold">{t("settings.topFriendsTitle")}</span>
          <p className="mb-1 text-[9px] text-[var(--retro-muted)]">{t("settings.topFriendsHint")}</p>
          {favoriteUsers.length === 0 ? (
            <p className="text-[9px] italic text-[var(--retro-muted)]">
              {t("settings.topFriendsNoFavorites")}
            </p>
          ) : (
            <div className="mb-2 flex flex-wrap gap-0.5">
              {favoriteUsers.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="border border-[var(--retro-border)] bg-white px-1 py-0.5 text-[9px]"
                  onClick={() => addTopFriendId(f.id)}
                  disabled={
                    (draft.top_friend_user_ids ?? []).length >= 8 ||
                    (draft.top_friend_user_ids ?? []).includes(f.id)
                  }
                >
                  +{f.username}
                </button>
              ))}
            </div>
          )}
          <ol className="m-0 list-decimal space-y-0.5 pl-4 text-[9px]">
            {(draft.top_friend_user_ids ?? []).map((id) => {
              const fu = favoriteUsers.find((x) => x.id === id);
              return (
                <li key={id} className="flex flex-wrap items-center gap-1">
                  <span>{fu?.username ?? `#${id}`}</span>
                  <button
                    type="button"
                    className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-0.5"
                    onClick={() => moveTopFriendId(id, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-0.5"
                    onClick={() => moveTopFriendId(id, 1)}
                  >
                    ↓
                  </button>
                  <button type="button" className="text-[#a44]" onClick={() => removeTopFriendId(id)}>
                    ×
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </fieldset>

      <fieldset className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-1.5">
        <legend className="px-1 text-[10px] font-bold">{t("settings.retroUxLegend")}</legend>
        <label className="flex cursor-pointer items-center gap-2 py-0.5 text-[10px]">
          <input
            type="checkbox"
            checked={draft.enable_marquee === true}
            onChange={(ev) => setDraft((d) => ({ ...d, enable_marquee: ev.target.checked }))}
          />
          {t("settings.enableMarquee")}
        </label>
        <label className="flex cursor-pointer items-center gap-2 py-0.5 text-[10px]">
          <input
            type="checkbox"
            checked={draft.enable_blink === true}
            onChange={(ev) => setDraft((d) => ({ ...d, enable_blink: ev.target.checked }))}
          />
          {t("settings.enableBlink")}
        </label>
        <label className="mt-2 block text-[10px]">
          <span className="mb-0.5 block font-bold">{t("settings.asciiArtLabel")}</span>
          <span className="mb-1 block text-[9px] text-[var(--retro-muted)]">
            {t("settings.asciiArtHint", { max: PHOTOLOG_ASCII_ART_MAX_CHARS })}
          </span>
          <textarea
            value={draft.ascii_art ?? ""}
            maxLength={PHOTOLOG_ASCII_ART_MAX_CHARS}
            rows={6}
            spellCheck={false}
            className="box-border w-full max-w-full border border-[var(--retro-border)] bg-white px-1 py-0.5 font-mono text-[9px] leading-tight text-[var(--retro-text-primary)]"
            onChange={(ev) =>
              setDraft((d) => ({
                ...d,
                ascii_art: ev.target.value === "" ? null : ev.target.value,
              }))
            }
          />
        </label>
      </fieldset>

      <div className="flex flex-wrap gap-1">
        <button
          type="button"
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-0.5 font-bold"
          onClick={() => setDraft((d) => ({ ...d, ...THEME_PRESETS.classicGray }))}
        >
          Classic Gray
        </button>
        <button
          type="button"
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-0.5 font-bold"
          onClick={() => setDraft((d) => ({ ...d, ...THEME_PRESETS.blackFotolog }))}
        >
          Black Fotolog
        </button>
        <button
          type="button"
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-0.5 font-bold"
          onClick={() => setDraft((d) => ({ ...d, ...THEME_PRESETS.purpleFotolog }))}
        >
          Purple Fotolog
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <ColorPickerRow
              label="Fondo página"
              value={draft.background_color}
              onPick={(hex) => setDraft((d) => ({ ...d, background_color: hex }))}
            />
            <ColorPickerRow
              label="Texto"
              value={draft.text_color}
              onPick={(hex) => setDraft((d) => ({ ...d, text_color: hex }))}
            />
            <ColorPickerRow
              label="Enlaces"
              value={draft.link_color}
              onPick={(hex) => setDraft((d) => ({ ...d, link_color: hex }))}
            />
            <ColorPickerRow
              label="Paneles"
              value={draft.panel_color}
              onPick={(hex) => setDraft((d) => ({ ...d, panel_color: hex }))}
            />
            <ColorPickerRow
              label="Bordes"
              value={draft.border_color}
              onPick={(hex) => setDraft((d) => ({ ...d, border_color: hex }))}
            />
          </tbody>
        </table>

        <div>
          <p className="mb-1 font-bold">{t("settings.typography")}</p>
          <div className="flex flex-col gap-0.5">
            {PROFILE_THEME_FONT_OPTIONS.map((f) => (
              <button
                key={f.value}
                type="button"
                className={`border px-2 py-0.5 text-left text-[11px] ${
                  draft.font_family === f.value
                    ? "border-[var(--retro-link)] bg-[var(--retro-panel-deep)]"
                    : "border-[var(--retro-border)] bg-[var(--retro-panel-bg)]"
                }`}
                style={{ fontFamily: PROFILE_FONT_STACKS[f.value] ?? f.value }}
                onClick={() => setDraft((d) => ({ ...d, font_family: f.value }))}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="mb-0.5 block font-bold">{t("settings.taglineLabel")}</span>
          <input
            type="text"
            maxLength={200}
            value={draft.tagline}
            onChange={(ev) => setDraft((d) => ({ ...d, tagline: ev.target.value }))}
            className="w-full border border-[var(--retro-border)] bg-white px-1 py-0.5 text-[11px]"
            placeholder="Siempre queda algo por jugar"
          />
        </label>

        <div>
          <p className="mb-1 font-bold">{t("settings.bannerImage")}</p>
          {draft.banner_url ? (
            <p className="mb-1 text-[10px] text-[var(--retro-muted)]">
              Banner actual (sustituir al subir otra imagen):
            </p>
          ) : null}
          {draft.banner_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- URL del API
            <img src={draft.banner_url} alt="" className="mb-1 max-h-20 border border-[var(--retro-border)]" />
          ) : null}
          <input
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            disabled={bannerBusy}
            className="max-w-full text-[10px]"
            onChange={(ev) => void onBannerSelected(ev.target.files?.[0])}
          />
          <p className="mt-0.5 text-[9px] text-[var(--retro-muted)]">
            JPEG/PNG/GIF/WebP, máx. ~2&nbsp;MB. {t("settings.storageLinkHint")}{" "}
            <code className="text-[9px]">php artisan storage:link</code>.
          </p>
        </div>

        <fieldset className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-1.5">
          <legend className="px-1 text-[10px] font-bold">{t("settings.columnsBlocks")}</legend>
          <label className="flex items-center gap-2 py-0.5">
            <input
              type="checkbox"
              checked={draft.show_recent_photos}
              onChange={(ev) => setDraft((d) => ({ ...d, show_recent_photos: ev.target.checked }))}
            />
            Mostrar miniaturas recientes (columna izquierda)
          </label>
          <label className="flex items-center gap-2 py-0.5">
            <input
              type="checkbox"
              checked={draft.show_friends}
              onChange={(ev) => setDraft((d) => ({ ...d, show_friends: ev.target.checked }))}
            />
            Mostrar bloque Friends / favoritos
          </label>
          <label className="flex items-center gap-2 py-0.5">
            <input
              type="checkbox"
              checked={draft.show_guestbook_preview}
              onChange={(ev) => setDraft((d) => ({ ...d, show_guestbook_preview: ev.target.checked }))}
            />
            Mostrar vista previa del guestbook bajo la foto
          </label>
        </fieldset>

        <fieldset className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-1.5">
          <legend className="px-1 text-[10px] font-bold">{t("themes.saveAsTitle")}</legend>
          <p className="mb-2 text-[9px] text-[var(--retro-muted)]">{t("themes.saveAsHint")}</p>
          <label className="mb-1 block text-[10px] font-bold">{t("themes.themeName")}</label>
          <input
            type="text"
            value={shareName}
            onChange={(ev) => setShareName(ev.target.value)}
            maxLength={160}
            className="mb-2 w-full max-w-sm border border-[var(--retro-border)] bg-white px-1 py-0.5 text-[11px] text-[var(--retro-text-primary)]"
          />
          <p className="mb-1 text-[10px] font-bold">{t("themes.visibility")}</p>
          <label className="flex items-center gap-2 py-0.5 text-[10px]">
            <input type="radio" name="theme_visibility" checked={sharePublic} onChange={() => setSharePublic(true)} />
            {t("themes.visibilityPublic")}
          </label>
          <label className="flex items-center gap-2 py-0.5 text-[10px]">
            <input type="radio" name="theme_visibility" checked={!sharePublic} onChange={() => setSharePublic(false)} />
            {t("themes.visibilityPrivate")}
          </label>
          {shareSaved ? <p className="mt-1 text-[10px] font-bold text-[var(--retro-link)]">{t("themes.saveAsSaved")}</p> : null}
          {shareError ? <p className="mt-1 text-[10px] font-bold text-red-700">{shareError}</p> : null}
          <button
            type="button"
            disabled={shareBusy}
            onClick={() => void onSaveAsCommunityTheme()}
            className="mt-2 border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-0.5 text-[10px] font-bold text-[var(--retro-link)] disabled:opacity-60"
          >
            {shareBusy ? t("settings.saving") : t("themes.saveAsSubmit")}
          </button>
        </fieldset>

        <button
          type="submit"
          disabled={saving}
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-3 py-1 font-bold disabled:opacity-60"
        >
          {saving ? t("settings.saving") : t("settings.savePhotologTheme")}
        </button>
      </form>
    </div>
  );
}
