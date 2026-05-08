"use client";

import { AdminApiError, adminJson } from "@/lib/api/admin-client";
import { useTranslation } from "@/lib/i18n";
import { useCallback, useEffect, useMemo, useState } from "react";

type AdminMedia = {
  id: number;
  post_id: number | null;
  path: string;
  disk: string;
  variant: string | null;
  size: number;
};

type Paginated<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
};

type CleanupResult = {
  disk: string;
  deleted: number;
  failed: number;
  orphan_files: number;
};

export default function AdminMediaPage() {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const [orphansOnly, setOrphansOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<AdminMedia> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [cleanupMsg, setCleanupMsg] = useState<string | null>(null);

  const qs = useMemo(() => {
    const p = new URLSearchParams();
    p.set("page", String(page));
    p.set("per_page", "30");
    if (q.trim()) p.set("q", q.trim());
    if (orphansOnly) p.set("orphans_only", "1");
    return p.toString();
  }, [page, q, orphansOnly]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await adminJson<Paginated<AdminMedia>>(`/media?${qs}`);
      setData(json);
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.loadFailed"));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [qs, t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function deleteAsset(m: AdminMedia) {
    if (!confirm(t("admin.mediaPage.confirmDelete", { id: m.id }))) return;
    setBusyId(m.id);
    try {
      await adminJson(`/media/${m.id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.mediaPage.errorDelete"));
    } finally {
      setBusyId(null);
    }
  }

  async function cleanupOrphans() {
    setCleanupMsg(null);
    try {
      const res = await adminJson<CleanupResult>("/media/cleanup-orphans", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setCleanupMsg(
        t("admin.mediaPage.cleanupSummary", {
          orphans: res.orphan_files,
          deleted: res.deleted,
          failed: res.failed,
          disk: res.disk,
        }),
      );
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.errorCleanup"));
    }
  }

  function formatBytes(n: number): string {
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MiB`;
  }

  return (
    <div>
      <h1 className="mb-2 text-sm font-bold">{t("admin.mediaPage.title")}</h1>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[var(--retro-muted)]">{t("admin.mediaPage.searchLabel")}</span>
          <input
            className="border border-[var(--retro-border)] bg-white px-2 py-1"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
          />
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={orphansOnly}
            onChange={(e) => {
              setPage(1);
              setOrphansOnly(e.target.checked);
            }}
          />
          {t("admin.mediaPage.orphansOnly")}
        </label>
        <button
          type="button"
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-1"
          onClick={() => void load()}
        >
          {t("admin.common.refresh")}
        </button>
        <button type="button" className="retro-link" onClick={() => void cleanupOrphans()}>
          {t("admin.mediaPage.cleanupOrphans")}
        </button>
      </div>
      {cleanupMsg ? <p className="mb-2 text-[var(--retro-muted)]">{cleanupMsg}</p> : null}
      {error ? <p className="mb-2 text-red-700">{error}</p> : null}
      {loading ? <p>{t("common.loading")}</p> : null}
      {!loading && data ? (
        <>
          <div className="overflow-x-auto border border-[var(--retro-border)]">
            <table className="w-full border-collapse text-left">
              <thead className="bg-[var(--retro-panel-deep)]">
                <tr>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.mediaPage.columnId")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.mediaPage.columnPostId")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.mediaPage.columnDisk")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.mediaPage.columnVariant")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.mediaPage.columnSize")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.mediaPage.columnPath")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.mediaPage.deleteColumnHeader")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.data.length === 0 ? (
                  <tr>
                    <td
                      className="border border-[var(--retro-border-light)] p-2 text-[var(--retro-muted)]"
                      colSpan={7}
                    >
                      {t("admin.mediaPage.empty")}
                    </td>
                  </tr>
                ) : (
                  data.data.map((m) => (
                    <tr key={m.id}>
                      <td className="border border-[var(--retro-border-light)] p-1">{m.id}</td>
                      <td className="border border-[var(--retro-border-light)] p-1">
                        {m.post_id ?? t("admin.common.emptyCell")}
                      </td>
                      <td className="border border-[var(--retro-border-light)] p-1">{m.disk}</td>
                      <td className="border border-[var(--retro-border-light)] p-1">
                        {m.variant ?? t("admin.common.emptyCell")}
                      </td>
                      <td className="border border-[var(--retro-border-light)] p-1">
                        {formatBytes(m.size)}
                      </td>
                      <td className="max-w-[320px] break-all border border-[var(--retro-border-light)] p-1">
                        {m.path}
                      </td>
                      <td className="border border-[var(--retro-border-light)] p-1">
                        <button
                          type="button"
                          disabled={busyId === m.id}
                          className="retro-link disabled:opacity-40"
                          onClick={() => void deleteAsset(m)}
                        >
                          {t("admin.mediaPage.delete")}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              className="retro-link disabled:opacity-40"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              {t("admin.common.previous")}
            </button>
            <span>
              {t("admin.common.pageCounter", {
                current: data.meta.current_page,
                last: data.meta.last_page,
                total: data.meta.total,
              })}
            </span>
            <button
              type="button"
              className="retro-link disabled:opacity-40"
              disabled={data.meta.current_page >= data.meta.last_page}
              onClick={() => setPage((p) => p + 1)}
            >
              {t("admin.common.next")}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
