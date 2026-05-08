import Link from "next/link";

type RetroPhotoNavProps = {
  prevHref?: string;
  nextHref?: string;
  prevLabel?: string;
  nextLabel?: string;
};

/**
 * Classic &lt; previous | next &gt; row (Fotolog photo toolbar).
 */
export function RetroPhotoNav({
  prevHref,
  nextHref,
  prevLabel = "previous",
  nextLabel = "next",
}: RetroPhotoNavProps) {
  return (
    <div className="flex justify-between text-[11px] text-[var(--retro-well-fg)]">
      <div>
        {prevHref ? (
          <>
            &lt;{" "}
            <Link href={prevHref} className="retro-link">
              {prevLabel}
            </Link>
          </>
        ) : (
          <span className="text-[var(--retro-well-fg-muted)]">&lt; {prevLabel}</span>
        )}
      </div>
      <div>
        {nextHref ? (
          <>
            <Link href={nextHref} className="retro-link">
              {nextLabel}
            </Link>{" "}
            &gt;
          </>
        ) : (
          <span className="text-[var(--retro-well-fg-muted)]">{nextLabel} &gt;</span>
        )}
      </div>
    </div>
  );
}
