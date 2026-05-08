"use client";

import Link from "next/link";
import type { User } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";
import { RetroRandomPhotologLink } from "@/components/retro/RetroRandomPhotologLink";
import { LogoutButton } from "./LogoutButton";

type SiteNavProps = {
  me: User | null;
  /** Actividades no vistas (solo UI retro); 0 si no aplica. */
  activityUnreadCount?: number;
};

function Tier2Link({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="site-nav-tier2-link">
      {children}
    </Link>
  );
}

function Tier2Sep() {
  return <span className="site-nav-tier2-sep">|</span>;
}

export function SiteNav({ me, activityUnreadCount = 0 }: SiteNavProps) {
  const { t } = useTranslation();

  return (
    <nav className="mb-1 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Nivel 1: barra negra — marca, búsqueda (visual), auth */}
      <div className="site-nav-tier1 w-full">
        <div className="photolog-page-container flex w-full flex-col gap-1 px-[6px] py-1 sm:flex-row sm:items-center sm:gap-2">
          <div className="flex shrink-0 items-baseline gap-1 text-[12px] leading-none">
            <Link href="/" className="site-nav-tier1-brand">
              FOTOLOG
            </Link>
            <span className="site-nav-tier1-sub text-[10px]">{t("nav.synthblogLabel")}</span>
          </div>
          <form
            action="/find"
            method="get"
            title={t("nav.searchHint")}
            className="flex min-w-0 flex-1 justify-center sm:px-[6px]"
          >
            <div className="flex w-full max-w-md border border-[#333333] bg-[#111111] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <input
                type="text"
                name="q"
                maxLength={64}
                placeholder={t("nav.findPhotologPlaceholder")}
                aria-label={t("nav.findPhotologAria")}
                className="site-nav-tier1-search min-w-0 flex-1 rounded-none border-0 bg-transparent px-1 py-0.5 text-[11px] outline-none"
                autoComplete="off"
              />
              <button
                type="submit"
                className="shrink-0 border-l border-[#333333] bg-[#222222] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#cccccc] hover:bg-[#2a2a2a]"
              >
                {t("nav.findPhotologSubmit")}
              </button>
            </div>
          </form>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1 text-[12px] leading-tight sm:min-w-[10rem]">
            {me ? (
              <span className="inline-flex flex-wrap items-center gap-1 text-[#cccccc]">
                <span>
                  {t("nav.hello")}{" "}
                  <Link href={`/${me.username}`} className="site-nav-tier2-link font-bold">
                    {me.username}
                  </Link>
                </span>
                <LogoutButton />
              </span>
            ) : (
              <span className="inline-flex flex-wrap items-center gap-0.5">
                <Link href="/login" className="site-nav-tier2-link">
                  {t("common.login")}
                </Link>
                <span className="text-[#888888]">·</span>
                <Link href="/register" className="site-nav-tier2-link">
                  {t("common.register")}
                </Link>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Nivel 2: barra gris oscura — solo navegación global */}
      <div className="site-nav-tier2 w-full">
        <div className="photolog-page-container flex w-full flex-wrap items-center gap-y-0.5 px-[6px] py-1 leading-tight">
          <Tier2Link href="/">{t("nav.home")}</Tier2Link>
          <Tier2Sep />
          <Tier2Link href="/explore">{t("nav.explore")}</Tier2Link>
          <Tier2Sep />
          <RetroRandomPhotologLink />
          <Tier2Sep />
          <Tier2Link href="/themes">{t("nav.themes")}</Tier2Link>
          <Tier2Sep />
          <Tier2Link href="/feed">{t("nav.feed")}</Tier2Link>
          {me ? (
            <>
              <Tier2Sep />
              <Tier2Link href="/activity">
                {t("nav.activity")}
                {activityUnreadCount > 0 ? (
                  <span className="ml-0.5 font-mono text-[10px] font-bold uppercase text-red-600" aria-label={t("nav.activityNewAria")}>
                    {" "}
                    {t("nav.activityBadgeNew")}
                  </span>
                ) : null}
              </Tier2Link>
            </>
          ) : null}
          <Tier2Sep />
          <Tier2Link href="/upload">{t("nav.upload")}</Tier2Link>
          {me ? (
            <>
              <Tier2Sep />
              <Tier2Link href={`/${me.username}`}>{t("nav.myPhotolog")}</Tier2Link>
              <Tier2Sep />
              <Tier2Link href="/settings">{t("nav.settings")}</Tier2Link>
            </>
          ) : null}
        </div>
      </div>
    </nav>
  );
}
