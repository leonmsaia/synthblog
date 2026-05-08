"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";
import { useTranslation } from "@/lib/i18n";

type PhotologFavoriteButtonProps = {
  profileUsername: string;
  /** True when the signed-in user is viewing their own photolog (hide control). */
  isOwnProfile: boolean;
  hasSession: boolean;
  loginHref: string;
  initialFavorited: boolean;
};

export function PhotologFavoriteButton({
  profileUsername,
  isOwnProfile,
  hasSession,
  loginHref,
  initialFavorited,
}: PhotologFavoriteButtonProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [favorited, setFavorited] = useState(initialFavorited);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFavorited(initialFavorited);
  }, [initialFavorited]);

  if (isOwnProfile) {
    return null;
  }

  if (!hasSession) {
    return (
      <p className="m-0 text-[10px] text-[var(--retro-muted)]">
        <Link href={loginHref} className="retro-link">
          {t("photolog.favoriteLoginPrompt")}
        </Link>
      </p>
    );
  }

  async function onToggle() {
    const next = !favorited;
    setFavorited(next);
    setBusy(true);
    const path = `/api/favorites/${encodeURIComponent(profileUsername)}`;
    try {
      const res = await apiFetch(path, {
        method: next ? "POST" : "DELETE",
        body: next ? JSON.stringify({}) : undefined,
      });
      if (!res.ok) {
        setFavorited(!next);
        return;
      }
      router.refresh();
    } catch {
      setFavorited(!next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void onToggle()}
      className="border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-0.5 text-[10px] font-bold text-[var(--retro-link)] hover:bg-[var(--retro-panel-bg)] disabled:opacity-50"
    >
      {favorited ? t("photolog.removeFromFavorites") : t("photolog.addToFavorites")}
    </button>
  );
}
