"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/apiFetch";
import type { UserSettings } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";

type Props = {
  initial: UserSettings;
  onSaved?: (s: UserSettings) => void;
};

export function SettingsAppearanceForm({ initial, onSaved }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const [fontSize, setFontSize] = useState(initial.font_size ?? "sm");
  const [profileLayout, setProfileLayout] = useState(initial.profile_layout ?? "classic");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await apiFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          font_size: fontSize === "inherit" ? null : fontSize,
          profile_layout: profileLayout || null,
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
            : t("settings.couldNotSave");
        setError(msg);
        return;
      }
      const data = raw as { data?: UserSettings };
      if (data.data) {
        onSaved?.(data.data);
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError(t("settings.networkError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 text-[11px]">
      {saved ? <p className="font-bold text-[var(--retro-link)]">{t("common.saved")}</p> : null}
      {error ? <p className="font-bold text-red-700">{error}</p> : null}
      <p className="text-[10px] text-[var(--retro-muted)]">
        {t("settings.colorsHint", { themeTab: t("settings.themeTab") })}
      </p>
      <label className="block">
        <span className="mb-0.5 block font-bold">{t("settings.textSize")}</span>
        <select
          value={fontSize}
          onChange={(ev) => setFontSize(ev.target.value)}
          className="w-full border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5"
        >
          <option value="xs">{t("settings.textSizeXs")}</option>
          <option value="sm">{t("settings.textSizeSm")}</option>
          <option value="md">{t("settings.textSizeMd")}</option>
          <option value="lg">{t("settings.textSizeLg")}</option>
          <option value="inherit">{t("settings.textSizeDefault")}</option>
        </select>
      </label>
      <label className="block">
        <span className="mb-0.5 block font-bold">{t("settings.photologWidth")}</span>
        <select
          value={profileLayout}
          onChange={(ev) => setProfileLayout(ev.target.value)}
          className="w-full border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5"
        >
          <option value="classic">{t("settings.photologWidthClassic")}</option>
          <option value="compact">{t("settings.photologWidthCompact")}</option>
          <option value="wide">{t("settings.photologWidthWide")}</option>
        </select>
      </label>
      <button
        type="submit"
        disabled={saving}
        className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-3 py-1 font-bold disabled:opacity-60"
      >
        {saving ? t("settings.saving") : t("settings.saveAppearance")}
      </button>
    </form>
  );
}
