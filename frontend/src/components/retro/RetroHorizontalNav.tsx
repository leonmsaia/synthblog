import Link from "next/link";

export type RetroNavItem = {
  href: string;
  label: string;
};

type RetroHorizontalNavProps = {
  items: RetroNavItem[];
  /** Visually separate the last items (e.g. account) */
  emphasisFromIndex?: number;
  /** Sit flush under header inside shared chrome (no extra margin / outer border). */
  embedded?: boolean;
};

/**
 * Compact horizontal links — bordered strip, no pills, no mega-menu.
 */
export function RetroHorizontalNav({
  items,
  emphasisFromIndex,
  embedded,
}: RetroHorizontalNavProps) {
  const shell = embedded
    ? "mb-0 border-0 border-t border-[var(--retro-border-light)] bg-[var(--retro-panel-bg)] px-1 py-0.5"
    : "mb-1 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5";

  return (
    <nav className={shell} aria-label="Primary">
      <ul className="flex flex-wrap items-center gap-x-1 gap-y-0 text-[10px]">
        {items.map((item, i) => (
          <li key={item.href + item.label} className="flex items-center">
            {i > 0 ? (
              <span className="mr-1 text-[var(--retro-border)]" aria-hidden>
                |
              </span>
            ) : null}
            <Link
              href={item.href}
              className={
                emphasisFromIndex != null && i >= emphasisFromIndex
                  ? "retro-link font-bold"
                  : "retro-link"
              }
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
