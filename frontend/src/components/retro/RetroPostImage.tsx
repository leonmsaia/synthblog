"use client";

import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import Image from "next/image";

export type RetroPostImageVariant = "thumb" | "grid" | "main";

type RetroPostImageProps = {
  /** Public URL from API; if missing or invalid, show retro empty cell. */
  src: string | null | undefined;
  /** LQIP from API (`blur_data_url`); only used when a valid `data:image/...` URL. */
  blurDataUrl?: string | null | undefined;
  /** Intrinsic dimensions of `src` (matches API variant widths/heights). */
  width?: number | null | undefined;
  height?: number | null | undefined;
  /** CSS aspect-ratio fallback when width/height unknown (e.g. API `aspect_ratio`). */
  displayAspectRatio?: number | null | undefined;
  alt: string;
  variant: RetroPostImageVariant;
  className?: string;
  /** When true (main only), skip outer border — use inside `RetroPhotoFrame` which draws the Fotolog frame. */
  embedInPhotoFrame?: boolean;
  /** Default `lazy`; use `eager` for the primary image on post detail. */
  loading?: "lazy" | "eager";
  /** Async variants not ready: subtle copy over loading state. */
  variantsPending?: boolean;
  variantsFailed?: boolean;
};

function isNonEmptyString(s: string | null | undefined): boolean {
  return typeof s === "string" && s.trim().length > 0;
}

function isValidImageSrc(s: string): boolean {
  const t = s.trim();
  if (!t) return false;
  if (t.startsWith("data:")) {
    return /^data:image\//i.test(t);
  }
  if (t.startsWith("/")) {
    return t.length > 1;
  }
  try {
    const u = new URL(t);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function isUsableBlurDataUrl(s: string): boolean {
  const t = s.trim();
  return t.startsWith("data:image/") && t.length > 32;
}

/**
 * API image with retro borders, optional Next/Image blur placeholder, and responsive sizing.
 */
export function RetroPostImage({
  src,
  blurDataUrl,
  width: intrinsicWidth,
  height: intrinsicHeight,
  displayAspectRatio,
  alt,
  variant,
  className = "",
  embedInPhotoFrame = false,
  loading = "lazy",
  variantsPending = false,
  variantsFailed = false,
}: RetroPostImageProps) {
  const [phase, setPhase] = useState<"loading" | "ok" | "error">("loading");
  const [reloadAttempt, setReloadAttempt] = useState(0);

  const rawSrc = src?.trim() ?? "";
  const srcOk = isNonEmptyString(src) && isValidImageSrc(rawSrc);

  const blurTrimmed = blurDataUrl?.trim() ?? "";
  const hasBlurDataUrl = isUsableBlurDataUrl(blurTrimmed);
  const placeholder = hasBlurDataUrl ? "blur" : "empty";
  const blurDataURLProp = hasBlurDataUrl ? blurTrimmed : undefined;

  const w =
    intrinsicWidth != null && intrinsicWidth > 0 ? intrinsicWidth : undefined;
  const h =
    intrinsicHeight != null && intrinsicHeight > 0 ? intrinsicHeight : undefined;
  const hasDims = w != null && h != null;

  const effectiveSrc = srcOk
    ? reloadAttempt > 0
      ? `${rawSrc}${rawSrc.includes("?") ? "&" : "?"}sb=${reloadAttempt}`
      : rawSrc
    : "";

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    if (!isNonEmptyString(src)) {
      console.warn("[RetroPostImage] missing src", { variant, alt });
    } else if (!isValidImageSrc(rawSrc)) {
      console.warn("[RetroPostImage] invalid src", { variant, alt, src: String(src).slice(0, 120) });
    }
  }, [src, rawSrc, variant, alt]);

  useEffect(() => {
    setPhase("loading");
    setReloadAttempt(0);
  }, [rawSrc]);

  const aspectStyle: CSSProperties | undefined =
    hasDims
      ? undefined
      : displayAspectRatio != null &&
          Number.isFinite(displayAspectRatio) &&
          displayAspectRatio > 0
        ? { aspectRatio: String(displayAspectRatio) }
        : variant === "thumb"
          ? { aspectRatio: "4 / 3" }
          : variant === "grid"
            ? { aspectRatio: "4 / 3" }
            : undefined;

  if (!srcOk) {
    if (variant === "main" && embedInPhotoFrame) {
      return (
        <div
          className={`flex min-h-[100px] w-full items-center justify-center text-[11px] text-[var(--retro-well-fg-muted)] ${className}`.trim()}
          role="img"
          aria-label={alt}
        >
          No image
        </div>
      );
    }
    return (
      <div
        className={[
          "flex items-center justify-center border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] text-center text-[10px] text-[var(--retro-muted)] [border-radius:var(--retro-radius)]",
          variant === "thumb" &&
            "aspect-video w-full min-h-[72px] sm:aspect-auto sm:h-[75px] sm:w-[100px] sm:min-h-0 sm:max-w-[100px] sm:shrink-0",
          variant === "grid" && "aspect-[4/3] w-full min-h-[100px]",
          variant === "main" &&
            "min-h-[120px] w-full max-w-full py-8 lg:max-w-[640px]",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        style={aspectStyle}
        role="img"
        aria-label={alt}
      >
        No image
      </div>
    );
  }

  const shell =
    variant === "thumb"
      ? "relative w-full overflow-hidden sm:w-[100px] sm:max-w-[100px] sm:shrink-0"
      : variant === "grid"
        ? "relative w-full overflow-hidden"
        : embedInPhotoFrame
          ? "relative min-h-[min(35vh,240px)] w-full max-w-full overflow-hidden lg:mx-auto lg:max-w-[640px]"
          : "relative w-full max-w-full overflow-hidden lg:mx-auto lg:max-w-[640px]";

  const frameBorder =
    variant === "main" && embedInPhotoFrame
      ? "border-0 bg-transparent [border-radius:0]"
      : "border border-[var(--retro-border)] bg-black [border-radius:var(--retro-radius)]";

  const imgClassWithDims =
    variant === "thumb"
      ? "relative z-[1] h-full w-full object-cover sm:h-[75px] sm:w-[100px]"
      : variant === "grid"
        ? "relative z-[1] aspect-[4/3] w-full object-cover"
        : "relative z-[1] mx-auto block h-auto w-full max-h-[min(70vh,520px)] object-contain";

  const imgClassFill =
    variant === "thumb"
      ? "z-[1] object-cover"
      : variant === "grid"
        ? "z-[1] object-cover"
        : "z-[1] object-contain max-h-[min(70vh,520px)]";

  const sizes =
    variant === "thumb"
      ? "(max-width: 640px) 100vw, 100px"
      : variant === "grid"
        ? "(max-width: 768px) 100vw, 50vw"
        : "(max-width: 1024px) 100vw, 640px";

  const showLoadingOverlay = phase === "loading" && placeholder === "empty";
  const imageOpacityClass =
    placeholder === "blur"
      ? ""
      : phase === "ok"
        ? "opacity-100"
        : "opacity-0";

  function buildImageProps(imgClass: string) {
    return {
      src: effectiveSrc,
      alt,
      unoptimized: true as const,
      loading,
      priority: loading === "eager",
      placeholder,
      blurDataURL: blurDataURLProp,
      className: `${imgClass} ${imageOpacityClass} transition-opacity duration-150`.trim(),
      onLoadingComplete: () => setPhase("ok"),
      onError: () => {
        if (reloadAttempt < 1) {
          setReloadAttempt((n) => n + 1);
          setPhase("loading");
        } else {
          setPhase("error");
        }
      },
    };
  }

  return (
    <div
      className={`${shell} ${frameBorder} ${className}`.trim()}
      style={aspectStyle}
    >
      {phase === "error" ? (
        <div className="flex min-h-[72px] w-full items-center justify-center p-2 text-center text-[10px] text-[var(--retro-muted)] sm:min-h-[75px]">
          Could not load image
        </div>
      ) : (
        <>
          {showLoadingOverlay && (
            <div
              className={
                variant === "main"
                  ? "flex min-h-[min(35vh,240px)] w-full items-center justify-center border-b border-[var(--retro-border)] bg-black text-[11px] text-[var(--retro-well-fg-muted)]"
                  : "absolute inset-0 z-[2] flex items-center justify-center bg-black text-[10px] text-[var(--retro-well-fg-muted)]"
              }
              aria-live="polite"
            >
              {variantsPending ? "Preparando miniaturas…" : "Loading…"}
            </div>
          )}
          {variantsPending && hasBlurDataUrl ? (
            <div
              className={
                variant === "main"
                  ? "pointer-events-none absolute inset-0 z-[2] flex items-end justify-center bg-gradient-to-t from-black/80 to-transparent pb-2 text-[10px] text-[var(--retro-well-fg-muted)]"
                  : "pointer-events-none absolute inset-0 z-[2] flex items-center justify-center bg-black/35 text-[9px] text-[var(--retro-well-fg-muted)]"
              }
              aria-live="polite"
            >
              Preparando miniaturas…
            </div>
          ) : null}
          {variantsFailed ? (
            <p className="absolute bottom-0 left-0 right-0 z-[2] bg-black/70 py-0.5 text-center text-[9px] text-[var(--retro-well-fg-muted)]">
              Vista previa no disponible · foto original
            </p>
          ) : null}
          {hasDims ? (
            <Image key={effectiveSrc} width={w} height={h} {...buildImageProps(imgClassWithDims)} />
          ) : (
            <Image key={effectiveSrc} fill sizes={sizes} {...buildImageProps(imgClassFill)} />
          )}
        </>
      )}
    </div>
  );
}
