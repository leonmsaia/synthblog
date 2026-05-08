import Link from "next/link";
import type { ReactNode } from "react";
import type { RetroNavItem } from "./RetroHorizontalNav";

type RetroSiteFooterProps = {
  links?: RetroNavItem[];
  /** e.g. copyright line */
  children?: ReactNode;
  /** When `children` omitted, render this line (pass from server `t()`). */
  defaultCopyright?: ReactNode;
  /** `aria-label` for the link row */
  footerNavAriaLabel?: string;
};

/**
 * Classic footer — muted row, small blue links, separator pipes.
 */
export function RetroSiteFooter({
  links = [],
  children,
  defaultCopyright,
  footerNavAriaLabel = "Footer",
}: RetroSiteFooterProps) {
  return (
    <footer className="mt-1 border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-1 text-center text-[10px] text-[var(--retro-muted)] shadow-none [border-radius:0]">
      {links.length > 0 ? (
        <nav aria-label={footerNavAriaLabel} className="mb-1 flex flex-wrap items-center justify-center gap-x-1">
          {links.map((item, i) => (
            <span key={item.href + item.label} className="inline-flex items-center">
              {i > 0 ? <span className="mx-1 text-[var(--retro-border-light)]">|</span> : null}
              <Link href={item.href} className="retro-link">
                {item.label}
              </Link>
            </span>
          ))}
        </nav>
      ) : null}
      {children ?? defaultCopyright ?? (
        <p>© {new Date().getFullYear()} Synthblog</p>
      )}
    </footer>
  );
}
