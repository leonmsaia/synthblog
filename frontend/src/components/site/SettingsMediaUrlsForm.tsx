"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/apiFetch";
import type { UserSettings } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";

type Props = {
  initialAvatar: string;
  initialBanner: string;
  onSaved?: (s: UserSettings) => void;
};

export function SettingsMediaUrlsForm({ initialAvatar, initialBanner, onSaved }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState(initialAvatar);
  const [bannerUrl, setBannerUrl] = useState(initialBanner);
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
          avatar_url: avatarUrl.trim() === "" ? null : avatarUrl.trim(),
          banner_url: bannerUrl.trim() === "" ? null : bannerUrl.trim(),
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
    <form onSubmit={onSubmit} className="mt-3 space-y-2 border-t border-[var(--retro-border-light)] pt-3 text-[11px]">
      <p className="font-bold">{t("settings.mediaUrlsTitle")}</p>
      <p className="text-[10px] text-[var(--retro-muted)]">
        {t("settings.mediaUrlsHint")}
      </p>
      {saved ? <p className="font-bold text-[var(--retro-link)]">{t("common.saved")}</p> : null}
      {error ? <p className="font-bold text-red-700">{error}</p> : null}
      <label className="block">
        <span className="mb-0.5 block font-bold">{t("settings.avatarUrl")}</span>
        <input
          value={avatarUrl}
          onChange={(ev) => setAvatarUrl(ev.target.value)}
          placeholder="https://…"
          className="w-full border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5 font-mono"
        />
      </label>
      <label className="block">
        <span className="mb-0.5 block font-bold">{t("settings.bannerUrl")}</span>
        <input
          value={bannerUrl}
          onChange={(ev) => setBannerUrl(ev.target.value)}
          placeholder="https://…"
          className="w-full border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5 font-mono"
        />
      </label>
      <button
        type="submit"
        disabled={saving}
        className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-3 py-1 font-bold disabled:opacity-60"
      >
        {saving ? t("settings.saving") : t("settings.saveImages")}
      </button>
    </form>
  );
}
