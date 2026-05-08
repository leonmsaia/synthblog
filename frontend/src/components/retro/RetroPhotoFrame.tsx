import type { ImgHTMLAttributes, ReactNode } from "react";
import { RetroPostImage } from "./RetroPostImage";

type RetroPhotoFrameProps = {
  /** Large central image URL from API (nullable). */
  src: string | null | undefined;
  /** LQIP data URL from API (optional). */
  blurDataUrl?: string | null | undefined;
  /** Intrinsic size of `src` (e.g. medium variant dimensions). */
  imageWidth?: number | null | undefined;
  imageHeight?: number | null | undefined;
  displayAspectRatio?: number | null | undefined;
  variantsPending?: boolean;
  variantsFailed?: boolean;
  /** Primary photo on detail pages should load eagerly. */
  imageLoading?: "lazy" | "eager";
  alt: string;
  /** Optional caption area below the image */
  footer?: ReactNode;
  /** prev / next or tools row above image */
  topBar?: ReactNode;
  /** Unused — kept for API compatibility with older call sites. */
  imgProps?: Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt">;
};

/**
 * Large central photo with thick retro border / inset (Fotolog main cell).
 */
export function RetroPhotoFrame({
  src,
  blurDataUrl,
  imageWidth,
  imageHeight,
  displayAspectRatio,
  variantsPending = false,
  variantsFailed = false,
  imageLoading = "eager",
  alt,
  footer,
  topBar,
}: RetroPhotoFrameProps) {
  return (
    <div className="text-[var(--retro-well-fg)]">
      {topBar && (
        <div className="flex justify-between border-b border-[var(--retro-border)] bg-black px-2 py-1 text-[11px] shadow-none [border-radius:0]">
          {topBar}
        </div>
      )}
      <div className="flex justify-center bg-black p-1.5">
        <div className="inline-block w-full max-w-full border border-[var(--retro-border)] bg-black p-0.5 shadow-none [border-radius:0] sm:max-w-[min(100%,640px)]">
          <RetroPostImage
            src={src}
            blurDataUrl={blurDataUrl}
            width={imageWidth}
            height={imageHeight}
            displayAspectRatio={displayAspectRatio}
            variantsPending={variantsPending}
            variantsFailed={variantsFailed}
            loading={imageLoading}
            alt={alt}
            variant="main"
            embedInPhotoFrame
          />
        </div>
      </div>
      {footer && (
        <div className="border-t border-[var(--retro-border)] bg-black px-2 py-1.5 text-[12px] leading-snug shadow-none [border-radius:0]">
          {footer}
        </div>
      )}
    </div>
  );
}
