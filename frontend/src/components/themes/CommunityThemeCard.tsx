"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PhotologTaglineEffects } from "@/components/photolog/PhotologTaglineEffects";
import { PhotologThemeScope } from "@/components/photolog/PhotologThemeScope";
import { apiFetch, notifyAuthChanged } from "@/lib/apiFetch";
import type { ProfileThemeConfig, PublicUser, SharedTheme } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";
import { defaultProfileThemeConfig } from "@/lib/profile-theme/defaults";
import { photologThemeDocumentPayloadJson } from "@/lib/photolog-theme";

function mergeThemeConfig(raw: SharedTheme["config"]): ProfileThemeConfig {
  return { ...defaultProfileThemeConfig(), ...(raw as Partial<ProfileThemeConfig>) };
}

type Props = {
  theme: SharedTheme;
  isLoggedIn: boolean;
};

export function CommunityThemeCard({ theme, isLoggedIn }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const author: PublicUser | undefined = theme.author;
  const previewJson = photologThemeDocumentPayloadJson({ theme_config: mergeThemeConfig(theme.config) });
  const cfg = mergeThemeConfig(theme.config);

  async function onApply() {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await apiFetch(`/api/themes/${theme.id}/apply`, { method: "POST" });
      const raw: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const m =
          typeof raw === "object" &&
          raw !== null &&
          "message" in raw &&
          typeof (raw as { message: unknown }).message === "string"
            ? (raw as { message: string }).message
            : t("themes.applyError");
        setErr(m);
        return;
      }
      setMsg(t("themes.applied"));
      notifyAuthChanged();
      router.refresh();
    } catch {
      setErr(t("settings.networkError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="flex flex-col border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] p-2 shadow-none [border-radius:0]">
      <PhotologThemeScope
        themePayloadJson={previewJson}
        className="mb-2 min-h-[120px] overflow-hidden border border-[var(--retro-border)] bg-[var(--retro-bg-main)] p-2"
      >
        <div className="text-[10px] font-bold italic text-[var(--retro-link)]">
          <PhotologTaglineEffects
            text={cfg.tagline?.trim() || t("themes.previewTagline")}
            themeConfig={cfg}
          />
        </div>
        <p className="mt-0.5 text-[11px] font-bold text-[var(--retro-text-primary)]">{t("themes.previewPhotolog")}</p>
        <div className="mt-1 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5 text-[10px] text-[var(--retro-text-primary)]">
          {t("themes.previewPanel")} · <span className="text-[var(--retro-link)]">{t("themes.previewLink")}</span>
        </div>
      </PhotologThemeScope>

      <h2 className="m-0 text-[12px] font-bold text-[var(--retro-text-primary)]">{theme.name}</h2>
      <p className="mt-1 text-[10px] text-[var(--retro-text-secondary)]">
        {t("themes.by")}{" "}
        {author ? (
          <Link href={`/${encodeURIComponent(author.username)}`} className="retro-link font-bold">
            {author.username}
          </Link>
        ) : (
          "—"
        )}
      </p>

      <div className="mt-2">
        {isLoggedIn ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void onApply()}
            className="border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-0.5 text-[10px] font-bold text-[var(--retro-link)] hover:bg-[var(--retro-panel-bg)] disabled:opacity-50"
          >
            {busy ? t("settings.saving") : t("themes.apply")}
          </button>
        ) : (
          <Link
            href={`/login?next=/themes`}
            className="inline-block border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-0.5 text-[10px] font-bold text-[var(--retro-link)]"
          >
            {t("themes.loginToApply")}
          </Link>
        )}
      </div>
      {msg ? <p className="mt-1 text-[10px] font-bold text-[var(--retro-link)]">{msg}</p> : null}
      {err ? <p className="mt-1 text-[10px] font-bold text-red-700">{err}</p> : null}
    </article>
  );
}
