"use client";

import { useEffect } from "react";

/**
 * En desarrollo: si `/storage/` responde 404, avisa por consola (enlace simbólico Laravel).
 */
export function StoragePublicHint() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/storage/", { method: "HEAD", cache: "no-store" });
        if (cancelled || res.status !== 404) {
          return;
        }
        console.warn(
          "[synthblog] /storage responde 404. Con FILESYSTEM_DISK=public en Laravel suele faltar el enlace público: php artisan storage:link",
        );
      } catch {
        // ignorar (CORS, red, etc.)
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
