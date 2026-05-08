import type { ReactNode } from "react";

type RetroLayoutProps = {
  /** Top bar (logo + global links) */
  nav?: ReactNode;
  /**
   * When false, skip outer max-width wrapper (use inside `FotologTemplate` or another shell).
   */
  contained?: boolean;
  /** Centered page title / photolog name */
  title?: ReactNode;
  /** Subtitle row (e.g. About · username) */
  subtitle?: ReactNode;
  /** Main photolog area (photo + caption + guestbook section) */
  main: ReactNode;
  /** Right column on desktop — profile, favorites, links */
  sidebar: ReactNode;
  /** Optional left column — e.g. recent thumbnails (desktop only) */
  leftAside?: ReactNode;
};

/**
 * Fixed-width centered shell on large screens; single column on small screens.
 * Mirrors the classic Fotolog 3-column table: recent | main | favorites.
 */
export function RetroLayout({
  nav,
  contained = true,
  title,
  subtitle,
  main,
  sidebar,
  leftAside,
}: RetroLayoutProps) {
  const gridCols = leftAside
    ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]"
    : "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]";

  const body = (
    <>
      {(title || subtitle) && (
        <table className="mb-1 w-full border-collapse border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] text-[var(--retro-text-primary)] shadow-none [border-radius:0]">
          <tbody>
            {title && (
              <tr>
                <td className="px-2 py-1 text-center">
                  <h1 className="text-[14px] font-bold">{title}</h1>
                </td>
              </tr>
            )}
            {subtitle && (
              <tr>
                <td className="border-t border-[var(--retro-border)] px-2 py-1 text-center text-[10px] text-[var(--retro-muted)]">
                  {subtitle}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}

        <div
          className={`flex max-w-full min-w-0 flex-col gap-0 overflow-x-hidden lg:grid lg:items-start lg:gap-0 ${gridCols}`}
        >
          {leftAside && (
            <aside className="order-3 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] p-[6px] shadow-none [border-radius:0] lg:order-1 lg:border-r-0">
              {leftAside}
            </aside>
          )}

          <div
            className={[
              "order-1 min-w-0 border border-[var(--retro-border)] bg-[var(--retro-photo-well)] shadow-none [border-radius:0] lg:order-2",
              leftAside ? "lg:border-x-0" : "lg:border-r-0",
            ].join(" ")}
          >
            {main}
          </div>

          <aside className="order-2 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] p-[6px] shadow-none [border-radius:0] lg:order-3 lg:border-l-0">
            {sidebar}
          </aside>
        </div>
    </>
  );

  return (
    <div className={contained ? "min-h-full pb-3" : ""}>
      {nav}
      {contained ? (
        <div className="photolog-page-container px-1 sm:px-2">{body}</div>
      ) : (
        body
      )}
    </div>
  );
}
