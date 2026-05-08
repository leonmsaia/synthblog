"use client";

import { useEffect } from "react";
import type { Post } from "@/lib/api/types";
import { postVariantsPending } from "@/lib/api/post-images";

/** Warn if variants stay pending longer than this (async image pipeline / queue). */
const PENDING_WARNING_MS = 120_000;

type VariantPendingDevLoggerProps = {
  posts: Post[];
};

/**
 * In development, logs a console warning when posts still lack generated variants
 * long after publish — often means the queue worker is not running.
 */
export function VariantPendingDevLogger({ posts }: VariantPendingDevLoggerProps) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") {
      return;
    }

    const now = Date.now();
    for (const p of posts) {
      if (!postVariantsPending(p) || p.variants_failed === true) {
        continue;
      }
      const ts = p.published_at ? Date.parse(p.published_at) : NaN;
      if (!Number.isFinite(ts)) {
        continue;
      }
      const ageSec = Math.round((now - ts) / 1000);
      if (now - ts > PENDING_WARNING_MS) {
        console.warn(
          `[synthblog] Post ${p.id} image variants still pending after ${ageSec}s — check API /api/health/queue and that the queue worker is running.`,
        );
      }
    }
  }, [posts]);

  return null;
}
