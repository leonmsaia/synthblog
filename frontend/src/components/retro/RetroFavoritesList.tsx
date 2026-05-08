import type { ReactNode } from "react";
import Link from "next/link";
import { RetroPanel } from "./RetroPanel";

export type RetroFavoriteContact = {
  username: string;
  href: string;
  thumbSrc?: string;
  caption?: string;
};

type RetroFavoritesListProps = {
  title: ReactNode;
  contacts: RetroFavoriteContact[];
  /** Shown when `contacts` is empty (translated string from server/parent). */
  emptyLabel: string;
};

/**
 * Friends / favorites column — compact vertical list (classic Fotolog sidebar).
 */
export function RetroFavoritesList({ title, contacts, emptyLabel }: RetroFavoritesListProps) {
  return (
    <RetroPanel title={title}>
      {contacts.length === 0 ? (
        <p className="m-0 text-center text-[10px] text-[var(--retro-muted)]">{emptyLabel}</p>
      ) : (
        <ul className="m-0 list-none space-y-2 border-t border-[var(--retro-border-light)] p-0 pt-2 text-[11px] leading-tight">
          {contacts.map((f) => (
            <li
              key={f.username}
              className="flex items-start gap-2 border-b border-[var(--retro-border-light)] pb-2 last:border-b-0"
            >
              <Link
                href={f.href}
                className="shrink-0 border border-[var(--retro-border)] bg-black shadow-none [border-radius:0]"
              >
                {f.thumbSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element -- URL externa de usuario
                  <img
                    src={f.thumbSrc}
                    alt=""
                    width={50}
                    height={50}
                    className="h-[50px] w-[50px] object-cover"
                  />
                ) : (
                  <div
                    className="h-[50px] w-[50px] bg-[var(--retro-panel-deep)]"
                    aria-hidden
                  />
                )}
              </Link>
              <div className="min-w-0 pt-0.5">
                <Link href={f.href} className="retro-link font-bold">
                  {f.username}
                </Link>
                {f.caption ? (
                  <p className="mt-0.5 text-[10px] text-[var(--retro-muted)]">{f.caption}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </RetroPanel>
  );
}
