import { RetroPanel } from "./RetroPanel";

export type RetroComment = {
  id: string | number;
  authorUsername: string;
  body: string;
  createdAtLabel: string;
};

type CommentListProps = {
  comments: RetroComment[];
  title: string;
  emptyLabel: string;
};

/**
 * Simple stacked comments — bordered rows, no avatars, no bubbles.
 */
export function CommentList({
  comments,
  title,
  emptyLabel,
}: CommentListProps) {
  if (comments.length === 0) {
    return (
      <RetroPanel title={title}>
        <p className="m-0 text-[var(--retro-muted)]">{emptyLabel}</p>
      </RetroPanel>
    );
  }

  return (
    <RetroPanel title={title}>
      <ul className="m-0 list-none p-0">
        {comments.map((c, i) => (
          <li
            key={c.id}
            className="border-b border-[var(--retro-border)] bg-[var(--retro-panel-deep)] py-1.5 pl-1 pr-1 last:border-b-0 [border-radius:0] [box-shadow:none]"
          >
            <p className="m-0 text-[10px] text-[var(--retro-muted)]">
              <span className="mr-1 font-mono text-[9px] text-[var(--retro-text-secondary)]">
                c{i + 1}
              </span>
              <span className="font-bold text-[var(--retro-link)]">{c.authorUsername}</span> ·{" "}
              {c.createdAtLabel}
            </p>
            <p className="mt-0.5 mb-0 whitespace-pre-wrap text-[var(--retro-text)]">{c.body}</p>
          </li>
        ))}
      </ul>
    </RetroPanel>
  );
}
