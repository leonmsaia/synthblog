import type { ReactNode } from "react";

/** Centered fixed-width shell for most app pages (Fotolog-style). */
export function PageShell({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="photolog-page-container px-2 pb-8 sm:px-3">
      {title ? (
        <h1 className="mb-2 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-1.5 text-sm font-bold">
          {title}
        </h1>
      ) : null}
      {children}
    </div>
  );
}
