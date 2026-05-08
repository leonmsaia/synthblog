import type { ReactNode } from "react";
import type { PhotologProfileStats } from "@/lib/api/types";
import { formatPhotologVisitCounter } from "@/lib/photolog-stats";
import { RetroLayout } from "./RetroLayout";
import { RetroSiteFooter } from "./RetroSiteFooter";
import type { RetroNavItem } from "./RetroHorizontalNav";

export type FotologChromeLabels = {
  visitsSince: string;
  statsIntro: string;
  statsPhotos: string;
  statsGuestbook: string;
  statsFavorites: string;
};

type FotologTemplateProps = {
  /** Ancho máximo del photolog (p. ej. personalización por usuario). */
  containerClassName?: string;
  /** Título del photolog (p. ej. `user's photolog`). */
  title: ReactNode;
  /** Frase opcional encima del título. */
  tagline?: ReactNode;
  /**
   * Una sola línea de navegación local (migas), p. ej. Home · usuario · Guestbook.
   * La barra global (Feed, Explore, etc.) vive en `SiteNav`.
   */
  breadcrumb?: ReactNode;
  leftAside?: ReactNode;
  main: ReactNode;
  sidebar: ReactNode;
  /** Counters from `GET /profiles/{username}` (`data.stats`). */
  stats: PhotologProfileStats;
  /** Etiquetas ya traducidas (servidor o padre con `t()`). */
  labels: FotologChromeLabels;
  footerLinks?: RetroNavItem[];
  footer?: ReactNode;
  /** Copyright / tagline row when `footer` is omitted */
  footerCopyright?: ReactNode;
  footerNavAriaLabel?: string;
};

/**
 * Caparazón photolog: título, tagline, estadísticas y una línea de migas.
 * La navegación principal global vive solo en `SiteNavWrapper`.
 */
export function FotologTemplate({
  containerClassName = "w-full px-1 pb-3 sm:px-2",
  title,
  tagline,
  breadcrumb,
  leftAside,
  main,
  sidebar,
  stats,
  labels,
  footerLinks,
  footer,
  footerCopyright,
  footerNavAriaLabel,
}: FotologTemplateProps) {
  const visitCounter = formatPhotologVisitCounter(stats.visits);

  return (
    <div className={containerClassName}>
      <div className="retro-fotolog-chrome">
        <div className="retro-fotolog-chrome__row retro-fotolog-chrome__row--title">
          <h1>{title}</h1>
          {tagline ? (
            <div className="retro-fotolog-chrome__tagline text-[11px] font-bold italic text-[var(--retro-link)]">
              {tagline}
            </div>
          ) : null}
        </div>
        <div className="retro-fotolog-chrome__row text-[10px] text-[var(--retro-muted)]">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
            <span>
              {labels.visitsSince}{" "}
              <strong className="font-bold text-[var(--retro-text)]">{visitCounter}</strong>
            </span>
            <span>
              {labels.statsIntro} {labels.statsPhotos}{" "}
              <strong className="font-bold text-[var(--retro-text)]">{stats.posts}</strong> | {labels.statsGuestbook}{" "}
              <strong className="font-bold text-[var(--retro-text)]">{stats.guestbook}</strong> | {labels.statsFavorites}{" "}
              <strong className="font-bold text-[var(--retro-text)]">{stats.favorites}</strong>
            </span>
          </div>
        </div>
        {breadcrumb ? (
          <div className="retro-fotolog-chrome__row text-center text-[10px] text-[var(--retro-muted)]">
            {breadcrumb}
          </div>
        ) : null}
      </div>
      <RetroLayout contained={false} leftAside={leftAside} main={main} sidebar={sidebar} />
      <RetroSiteFooter
        links={footerLinks}
        footerNavAriaLabel={footerNavAriaLabel}
        defaultCopyright={footerCopyright}
      >
        {footer}
      </RetroSiteFooter>
    </div>
  );
}
