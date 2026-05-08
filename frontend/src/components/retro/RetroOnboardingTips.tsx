"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import type { OnboardingState, User } from "@/lib/api/types";
import { apiFetch, notifyAuthChanged } from "@/lib/apiFetch";
import { useTranslation } from "@/lib/i18n";

function CheckRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex gap-1 text-[10px] leading-tight">
      <span className={ok ? "text-[var(--retro-link)]" : "text-[var(--retro-muted)]"}>
        {ok ? "[x]" : "[ ]"}
      </span>
      <span className={ok ? "text-[var(--retro-muted)] line-through" : ""}>{label}</span>
    </li>
  );
}

export function RetroOnboardingTips({ me }: { me: User | null }) {
  const { t } = useTranslation();
  const [dismissing, setDismissing] = useState(false);
  const ob = me?.onboarding as OnboardingState | null | undefined;

  const dismiss = useCallback(async () => {
    setDismissing(true);
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ theme_config: { onboarding_dismissed: true } }),
      });
      notifyAuthChanged();
    } finally {
      setDismissing(false);
    }
  }, []);

  if (!me || !ob || ob.dismissed || ob.completed >= ob.total) {
    return null;
  }

  const c = ob.checklist;

  return (
    <div className="photolog-page-container mb-1 border border-[#7a9ab8] bg-[#e8f0ff] px-[6px] py-1.5 text-[var(--retro-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
      <div className="flex flex-wrap items-start justify-between gap-1">
        <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-[#345]">
          ★ {t("onboarding.panelTitle")}{" "}
          <span className="font-mono normal-case text-[var(--retro-muted)]">
            ({ob.completed}/{ob.total})
          </span>
        </p>
        <button
          type="button"
          onClick={() => void dismiss()}
          disabled={dismissing}
          className="border border-[#7a9ab8] bg-[#f4f8ff] px-1.5 py-0.5 text-[10px] font-bold text-[#234] [border-radius:0] disabled:opacity-50"
        >
          {dismissing ? "…" : t("onboarding.dismiss")}
        </button>
      </div>
      <p className="mt-1 text-[10px] leading-snug text-[#456]">{t("onboarding.hint")}</p>
      <ul className="mt-1.5 list-none space-y-0.5 p-0">
        <CheckRow ok={Boolean(c?.first_photo)} label={t("onboarding.task.photo")} />
        <CheckRow ok={Boolean(c?.customize_theme)} label={t("onboarding.task.theme")} />
        <CheckRow ok={Boolean(c?.favorites)} label={t("onboarding.task.favorites")} />
        <CheckRow ok={Boolean(c?.guestbook)} label={t("onboarding.task.guestbook")} />
        <CheckRow ok={Boolean(c?.tagline)} label={t("onboarding.task.tagline")} />
      </ul>
      <p className="mt-1.5 text-[10px]">
        <Link href="/upload" className="retro-link font-bold">
          {t("nav.upload")}
        </Link>
        {" · "}
        <Link href="/settings" className="retro-link font-bold">
          {t("nav.settings")}
        </Link>
        {" · "}
        <Link href="/explore" className="retro-link font-bold">
          {t("nav.explore")}
        </Link>
      </p>
    </div>
  );
}
