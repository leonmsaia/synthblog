"use client";

import { AdminApiError, adminJson } from "@/lib/api/admin-client";
import { useTranslation } from "@/lib/i18n";
import { useCallback, useState } from "react";

export default function AdminSystemPage() {
  const { t } = useTranslation();
  const [health, setHealth] = useState<string | null>(null);
  const [queue, setQueue] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    setError(null);
    try {
      const j = await adminJson<unknown>("/system/health");
      setHealth(JSON.stringify(j, null, 2));
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.genericError"));
    }
  }, [t]);

  const loadQueue = useCallback(async () => {
    setError(null);
    try {
      const j = await adminJson<unknown>("/system/queue");
      setQueue(JSON.stringify(j, null, 2));
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.genericError"));
    }
  }, [t]);

  const clearCache = async () => {
    setBusy("cache");
    setError(null);
    try {
      const j = await adminJson<unknown>("/system/cache/clear", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setHealth(JSON.stringify(j, null, 2));
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.genericError"));
    } finally {
      setBusy(null);
    }
  };

  const regen = async () => {
    setBusy("media");
    setError(null);
    try {
      const j = await adminJson<unknown>("/system/media/regenerate", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setQueue(JSON.stringify(j, null, 2));
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.genericError"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <h1 className="mb-2 text-sm font-bold">{t("admin.systemPage.title")}</h1>
      {error ? <p className="mb-2 text-red-700">{error}</p> : null}
      <div className="mb-4 flex flex-wrap gap-3">
        <button
          type="button"
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-1"
          onClick={() => void loadHealth()}
        >
          {t("admin.systemPage.loadHealth")}
        </button>
        <button
          type="button"
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-1"
          onClick={() => void loadQueue()}
        >
          {t("admin.systemPage.loadQueue")}
        </button>
        <button
          type="button"
          disabled={busy === "cache"}
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-1 disabled:opacity-50"
          onClick={() => void clearCache()}
        >
          {t("admin.systemPage.clearCache")}
        </button>
        <button
          type="button"
          disabled={busy === "media"}
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-1 disabled:opacity-50"
          onClick={() => void regen()}
        >
          {t("admin.systemPage.mediaRegenerate")}
        </button>
      </div>
      {health ? (
        <section className="mb-4">
          <h2 className="mb-1 font-bold">{t("admin.systemPage.sectionHealth")}</h2>
          <pre className="overflow-x-auto border border-[var(--retro-border)] bg-white p-2 text-[11px] whitespace-pre-wrap">
            {health}
          </pre>
        </section>
      ) : null}
      {queue ? (
        <section>
          <h2 className="mb-1 font-bold">{t("admin.systemPage.sectionQueue")}</h2>
          <pre className="overflow-x-auto border border-[var(--retro-border)] bg-white p-2 text-[11px] whitespace-pre-wrap">
            {queue}
          </pre>
        </section>
      ) : null}
    </div>
  );
}
