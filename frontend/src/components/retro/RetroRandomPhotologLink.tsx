"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";
import { useTranslation } from "@/lib/i18n";

export function RetroRandomPhotologLink() {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const goRandom = useCallback(async () => {
    setBusy(true);
    try {
      const res = await apiFetch("/api/explore/random-profile");
      const raw: unknown = await res.json().catch(() => null);
      const uname =
        typeof raw === "object" &&
        raw !== null &&
        "data" in raw &&
        typeof (raw as { data: unknown }).data === "object" &&
        (raw as { data: { username?: unknown } }).data !== null &&
        typeof (raw as { data: { username?: string } }).data.username === "string"
          ? (raw as { data: { username: string } }).data.username
          : null;
      if (!res.ok || !uname) {
        return;
      }
      router.push(`/${encodeURIComponent(uname)}`);
    } finally {
      setBusy(false);
    }
  }, [router]);

  return (
    <button
      type="button"
      onClick={() => void goRandom()}
      disabled={busy}
      className="site-nav-tier2-link cursor-pointer border-0 bg-transparent p-0 font-[inherit] disabled:opacity-50"
    >
      {busy ? "…" : t("nav.randomPhotolog")}
    </button>
  );
}
