"use client";

import { AdminApiError, adminJson } from "@/lib/api/admin-client";
import { useTranslation, type Dictionary, type DictionaryKey } from "@/lib/i18n";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type AdminReport = {
  id: number;
  target_type: string;
  target_id: number;
  reason: string;
  message: string | null;
  status: string;
  created_at: string | null;
  reporter: { id: number; username: string; email: string } | null;
};

type Paginated<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
};

function quickHidePath(targetType: string, targetId: number): string | null {
  switch (targetType) {
    case "post":
      return `/posts/${targetId}/hide`;
    case "comment":
      return `/comments/${targetId}/hide`;
    case "guestbook_entry":
      return `/guestbook-entries/${targetId}/hide`;
    default:
      return null;
  }
}

function quickBanPath(targetType: string, targetId: number): string | null {
  return targetType === "user" ? `/users/${targetId}/ban` : null;
}

function formatReportStatus(status: string, t: (k: DictionaryKey<Dictionary>) => string): string {
  const key = `admin.reportsPage.status.${status}` as DictionaryKey<Dictionary>;
  const out = t(key);
  return out === key ? status : out;
}

export default function AdminReportsPage() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<string>("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<AdminReport> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const qs = useMemo(() => {
    const p = new URLSearchParams();
    p.set("page", String(page));
    p.set("per_page", "20");
    if (status) p.set("status", status);
    return p.toString();
  }, [page, status]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await adminJson<Paginated<AdminReport>>(`/reports?${qs}`);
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

  async function patchReport(r: AdminReport, action: "review" | "dismiss") {
    setBusyId(r.id);
    setError(null);
    try {
      await adminJson(`/reports/${r.id}/${action}`, { method: "PATCH" });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.genericError"));
    } finally {
      setBusyId(null);
    }
  }

  async function quickHide(r: AdminReport) {
    const path = quickHidePath(r.target_type, r.target_id);
    if (!path) return;
    const reason = window.prompt(t("admin.reportsPage.promptHideReason"), r.reason) ?? "";
    setBusyId(r.id);
    setError(null);
    try {
      await adminJson(path, {
        method: "PATCH",
        body: JSON.stringify({ reason: reason.trim() || undefined }),
      });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.genericError"));
    } finally {
      setBusyId(null);
    }
  }

  async function quickBan(r: AdminReport) {
    const path = quickBanPath(r.target_type, r.target_id);
    if (!path) return;
    const reason = window.prompt(t("admin.reportsPage.promptBanReason"), r.reason) ?? "";
    const untilRaw = window.prompt(t("admin.reportsPage.promptBanUntil"), "");
    setBusyId(r.id);
    setError(null);
    try {
      const body: Record<string, string | undefined> = {};
      if (reason.trim()) body.reason = reason.trim();
      if (untilRaw?.trim()) body.banned_until = untilRaw.trim();
      await adminJson(path, { method: "PATCH", body: JSON.stringify(body) });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.genericError"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="mb-2 text-sm font-bold">{t("admin.reportsPage.title")}</h1>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[var(--retro-muted)]">{t("admin.reportsPage.filterStatus")}</span>
          <select
            className="border border-[var(--retro-border)] bg-white px-2 py-1"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
          >
            <option value="">{t("admin.reportsPage.all")}</option>
            <option value="pending">{t("admin.reportsPage.status.pending")}</option>
            <option value="reviewed">{t("admin.reportsPage.status.reviewed")}</option>
            <option value="dismissed">{t("admin.reportsPage.status.dismissed")}</option>
          </select>
        </label>
        <button
          type="button"
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-1"
          onClick={() => void load()}
        >
          {t("admin.common.refresh")}
        </button>
      </div>
      {error ? <p className="mb-2 text-red-700">{error}</p> : null}
      {loading ? <p>{t("common.loading")}</p> : null}
      {!loading && data ? (
        <>
          <div className="overflow-x-auto border border-[var(--retro-border)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[var(--retro-panel-deep)]">
                <tr>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.reportsPage.columnId")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.reportsPage.columnTarget")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.reportsPage.columnReason")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.reportsPage.columnStatus")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.reportsPage.columnReporter")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.data.length === 0 ? (
                  <tr>
                    <td
                      className="border border-[var(--retro-border-light)] p-2 text-[var(--retro-muted)]"
                      colSpan={6}
                    >
                      {t("admin.reportsPage.empty")}
                    </td>
                  </tr>
                ) : (
                  data.data.map((r) => (
                    <tr key={r.id}>
                      <td className="border border-[var(--retro-border-light)] p-1">{r.id}</td>
                      <td className="border border-[var(--retro-border-light)] p-1">
                        <span className="font-mono text-xs">
                          {r.target_type} #{r.target_id}
                        </span>
                        {r.target_type === "post" ? (
                          <Link href={`/admin/posts?q=${r.target_id}`} className="retro-link ml-1 text-xs">
                            {t("admin.reportsPage.openPosts")}
                          </Link>
                        ) : null}
                      </td>
                      <td className="max-w-[200px] border border-[var(--retro-border-light)] p-1">
                        <div className="truncate">{r.reason}</div>
                        {r.message ? <div className="truncate text-[var(--retro-muted)]">{r.message}</div> : null}
                      </td>
                      <td className="border border-[var(--retro-border-light)] p-1">
                        {formatReportStatus(r.status, t)}
                      </td>
                      <td className="border border-[var(--retro-border-light)] p-1 text-xs">
                        {r.reporter ? (
                          <>
                            <Link href={`/admin/users?q=${encodeURIComponent(r.reporter.email)}`} className="retro-link">
                              {r.reporter.username}
                            </Link>
                          </>
                        ) : (
                          <span className="text-[var(--retro-muted)]">{t("admin.reportsPage.guest")}</span>
                        )}
                      </td>
                      <td className="border border-[var(--retro-border-light)] p-1 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busyId === r.id || r.status !== "pending"}
                          className="retro-link mr-1 disabled:opacity-40"
                          onClick={() => void patchReport(r, "review")}
                        >
                          {t("admin.reportsPage.review")}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id || r.status !== "pending"}
                          className="retro-link mr-1 disabled:opacity-40"
                          onClick={() => void patchReport(r, "dismiss")}
                        >
                          {t("admin.reportsPage.dismiss")}
                        </button>
                        {quickHidePath(r.target_type, r.target_id) ? (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            className="retro-link mr-1 disabled:opacity-40"
                            onClick={() => void quickHide(r)}
                          >
                            {t("admin.reportsPage.hide")}
                          </button>
                        ) : null}
                        {quickBanPath(r.target_type, r.target_id) ? (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            className="retro-link disabled:opacity-40"
                            onClick={() => void quickBan(r)}
                          >
                            {t("admin.reportsPage.ban")}
                          </button>
                        ) : null}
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
