import Link from "next/link";
import { RetroBlinkText } from "./RetroBlinkText";
import { RetroPanel } from "./RetroPanel";

export type GuestbookLine = {
  id: string | number;
  author: string;
  excerpt: string;
  dateLabel: string;
};

export type GuestbookPreviewLabels = {
  title: string;
  empty: string;
  viewFull: string;
};

type GuestbookPreviewProps = {
  entries: GuestbookLine[];
  viewAllHref: string;
  labels: GuestbookPreviewLabels;
  /** `dark`: sits in the black photo column (Fotolog-style cyan copy). */
  surface?: "light" | "dark";
  /** Solo texto corto del enlace “ver guestbook” (tema photolog). */
  blinkViewFullLink?: boolean;
};

function EntryList({
  entries,
  meta,
  author,
  excerpt,
  empty,
  emptyText,
  indexMeta,
}: {
  entries: GuestbookLine[];
  meta: string;
  author: string;
  excerpt: string;
  empty: string;
  emptyText: string;
  indexMeta: string;
}) {
  if (entries.length === 0) {
    return <p className={empty}>{emptyText}</p>;
  }
  return (
    <ul className="m-0 list-none p-0">
      {entries.map((e, i) => (
        <li
          key={e.id}
          className="border-b border-[var(--retro-border)] py-1.5 last:border-b-0"
        >
          <p className={`m-0 text-[10px] ${meta}`}>
            <span className={`mr-1 font-mono text-[9px] ${indexMeta}`}>#{i + 1}</span>
            <span className={`font-bold ${author}`}>{e.author}</span> · {e.dateLabel}
          </p>
          <p className={`mt-0.5 mb-0 line-clamp-3 pl-2 text-[11px] leading-tight ${excerpt}`}>{e.excerpt}</p>
        </li>
      ))}
    </ul>
  );
}

/**
 * Short guestbook strip (Fotolog-style “latest signatures”).
 */
export function GuestbookPreview({
  entries,
  viewAllHref,
  labels,
  surface = "light",
  blinkViewFullLink = false,
}: GuestbookPreviewProps) {
  const viewFullLabel = blinkViewFullLink ? (
    <RetroBlinkText>{labels.viewFull}</RetroBlinkText>
  ) : (
    labels.viewFull
  );

  const footer = (
    <p className="mb-0 mt-2 text-center">
      <Link href={viewAllHref} className="retro-link text-[10px] font-bold">
        {viewFullLabel}
      </Link>
    </p>
  );

  if (surface === "dark") {
    return (
      <div className="retro-guestbook-dark">
        <div className="retro-guestbook-dark__head">{labels.title}</div>
        <div className="retro-guestbook-dark__body">
          <EntryList
            entries={entries}
            meta="text-[var(--retro-well-fg-muted)]"
            author="text-[var(--retro-link)] font-bold"
            excerpt="text-[var(--retro-well-fg)]"
            empty="text-[var(--retro-well-fg-muted)]"
            emptyText={labels.empty}
            indexMeta="text-[var(--retro-well-fg-muted)]"
          />
          {footer}
        </div>
      </div>
    );
  }

  return (
    <RetroPanel title={labels.title}>
      <EntryList
        entries={entries}
        meta="text-[var(--retro-muted)]"
        author="text-[var(--retro-link)]"
        excerpt="text-[var(--retro-text-primary)]"
        empty="text-[var(--retro-muted)]"
        emptyText={labels.empty}
        indexMeta="text-[var(--retro-muted)]"
      />
      {footer}
    </RetroPanel>
  );
}
