import type { ReactNode } from "react";
import Link from "next/link";
import { RetroPhotoFrame } from "./RetroPhotoFrame";
import { RetroPhotoNav } from "./RetroPhotoNav";

type PostViewProps = {
  photoSrc: string | null | undefined;
  photoBlurDataUrl?: string | null | undefined;
  photoWidth?: number | null | undefined;
  photoHeight?: number | null | undefined;
  photoDisplayAspectRatio?: number | null | undefined;
  photoVariantsPending?: boolean;
  photoVariantsFailed?: boolean;
  photoLoading?: "lazy" | "eager";
  photoAlt: string;
  /** Shown under image in the dark caption well (Fotolog used cyan on black) */
  caption: ReactNode;
  dateLabel: string;
  prevHref?: string;
  nextHref?: string;
  permalinkHref?: string;
  emailPhotoHref?: string;
  /** Under-image links (server `t()`). */
  linkLabels: {
    emailThisPhoto: string;
    permalinkThisPhoto: string;
  };
  /** Below caption: comments, ads placeholder, guestbook embed area */
  belowPhoto?: ReactNode;
};

/**
 * Main photolog entry: prev/next, large image, caption, optional blocks underneath.
 */
export function PostView({
  photoSrc,
  photoBlurDataUrl,
  photoWidth,
  photoHeight,
  photoDisplayAspectRatio,
  photoVariantsPending = false,
  photoVariantsFailed = false,
  photoLoading = "eager",
  photoAlt,
  caption,
  dateLabel,
  prevHref,
  nextHref,
  permalinkHref,
  emailPhotoHref,
  linkLabels,
  belowPhoto,
}: PostViewProps) {
  const nav = <RetroPhotoNav prevHref={prevHref} nextHref={nextHref} />;

  const footer = (
    <>
      <ul className="mb-1.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px]">
        {emailPhotoHref && (
          <li>
            <a href={emailPhotoHref} className="retro-link">
              {linkLabels.emailThisPhoto}
            </a>
          </li>
        )}
        {permalinkHref && (
          <li>
            <Link href={permalinkHref} className="retro-link">
              {linkLabels.permalinkThisPhoto}
            </Link>
          </li>
        )}
      </ul>
      <div className="text-[11px] text-[var(--retro-well-fg-muted)]">{dateLabel}</div>
      <div id="caption" className="mt-1">
        {caption}
      </div>
      <hr className="my-2 border-[var(--retro-border)]" />
      {belowPhoto}
    </>
  );

  return (
    <RetroPhotoFrame
      src={photoSrc}
      blurDataUrl={photoBlurDataUrl}
      imageWidth={photoWidth}
      imageHeight={photoHeight}
      displayAspectRatio={photoDisplayAspectRatio}
      variantsPending={photoVariantsPending}
      variantsFailed={photoVariantsFailed}
      imageLoading={photoLoading}
      alt={photoAlt}
      topBar={nav}
      footer={footer}
    />
  );
}
