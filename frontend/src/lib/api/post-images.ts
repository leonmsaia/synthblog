import type { Post } from "./types";

/** True unless API explicitly reports variants ready (`variants_generated === true`). */
export function postVariantsPending(p: Post): boolean {
  return p.variants_generated !== true;
}

/**
 * Feed, explore, profile sidebar: thumb → medium → original (original only when variants missing).
 * Blur placeholder still applies when `blur_data_url` is set.
 */
export function postListImageSrc(p: Post): string | null {
  const t = p.image_thumb_url?.trim();
  const m = p.image_medium_url?.trim();
  const o = p.image_url?.trim();
  return t || m || o || null;
}

/** Photolog main cell: medium for detail, original as fallback. */
export function postDetailImageSrc(p: Post): string | null {
  return p.image_medium_url?.trim() || p.image_url?.trim() || null;
}

/**
 * Intrinsic size for the URL from {@link postListImageSrc} only — never mixes variant dimensions.
 * If the chosen URL has no width/height, returns {} (use `aspect_ratio` on the image component).
 */
export function postListImageDimensions(p: Post): { width?: number; height?: number } {
  const src = postListImageSrc(p);
  if (!src) {
    return {};
  }
  const url = src.trim();
  const thumb = p.image_thumb_url?.trim();
  const medium = p.image_medium_url?.trim();
  const orig = p.image_url?.trim();
  if (thumb && url === thumb && p.image_thumb_width && p.image_thumb_height) {
    return { width: p.image_thumb_width, height: p.image_thumb_height };
  }
  if (medium && url === medium && p.image_medium_width && p.image_medium_height) {
    return { width: p.image_medium_width, height: p.image_medium_height };
  }
  if (orig && url === orig && p.image_width && p.image_height) {
    return { width: p.image_width, height: p.image_height };
  }
  return {};
}

/**
 * Intrinsic size for the URL from {@link postDetailImageSrc} only — never mixes variant dimensions.
 */
export function postDetailImageDimensions(p: Post): { width?: number; height?: number } {
  const src = postDetailImageSrc(p);
  if (!src) {
    return {};
  }
  const url = src.trim();
  const medium = p.image_medium_url?.trim();
  const orig = p.image_url?.trim();
  if (medium && url === medium && p.image_medium_width && p.image_medium_height) {
    return { width: p.image_medium_width, height: p.image_medium_height };
  }
  if (orig && url === orig && p.image_width && p.image_height) {
    return { width: p.image_width, height: p.image_height };
  }
  return {};
}
