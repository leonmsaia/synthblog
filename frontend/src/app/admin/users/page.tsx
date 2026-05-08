"use client";

import { AdminApiError, adminJson } from "@/lib/api/admin-client";
import { useTranslation } from "@/lib/i18n";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type AdminUser = {
  id: number;
  username: string;
  name: string;
  email: string;
  is_admin: boolean;
  deleted_at: string | null;
  is_banned?: boolean;
  banned_until?: string | null;
  ban_reason?: string | null;
};

function isBanActive(u: AdminUser): boolean {
  if (!u.is_banned) return false;
  if (!u.banned_until) return true;
  return new Date(u.banned_until).getTime() > Date.now();
}

type Paginated<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
};

export default function AdminUsersPage() {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const [withTrashed, setWithTrashed] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<AdminUser> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const qs = useMemo(() => {
    const sp = new URLSearchParams();
    sp.set("page", String(page));
    sp.set("per_page", "20");
    if (q.trim()) sp.set("q", q.trim());
    if (withTrashed) sp.set("with_trashed", "1");
    return sp.toString();
  }, [page, q, withTrashed]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await adminJson<Paginated<AdminUser>>(`/users?${qs}`);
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

  async function toggleAdmin(u: AdminUser) {
    setBusyId(u.id);
    setError(null);
    try {
      await adminJson(`/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_admin: !u.is_admin }),
      });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.errorUpdate"));
    } finally {
      setBusyId(null);
    }
  }

  async function removeUser(u: AdminUser) {
    if (!confirm(t("admin.usersPage.confirmSoftDelete", { username: u.username }))) return;
    setBusyId(u.id);
    setError(null);
    try {
      await adminJson(`/users/${u.id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.errorDelete"));
    } finally {
      setBusyId(null);
    }
  }

  async function banUser(u: AdminUser) {
    if (!confirm(t("admin.usersPage.confirmBan", { username: u.username }))) return;
    const reason = window.prompt(t("admin.usersPage.promptBanReason"), "") ?? "";
    const untilRaw = window.prompt(t("admin.usersPage.promptBanUntil"), "");
    setBusyId(u.id);
    setError(null);
    try {
      const body: Record<string, string | undefined> = {};
      if (reason.trim()) body.reason = reason.trim();
      if (untilRaw?.trim()) body.banned_until = untilRaw.trim();
      await adminJson(`/users/${u.id}/ban`, { method: "PATCH", body: JSON.stringify(body) });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.errorBan"));
    } finally {
      setBusyId(null);
    }
  }

  async function unbanUser(u: AdminUser) {
    if (!confirm(t("admin.usersPage.confirmUnban", { username: u.username }))) return;
    setBusyId(u.id);
    setError(null);
    try {
      await adminJson(`/users/${u.id}/unban`, { method: "PATCH" });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.errorUnban"));
    } finally {
      setBusyId(null);
    }
  }

  async function restoreUser(u: AdminUser) {
    setBusyId(u.id);
    setError(null);
    try {
      await adminJson(`/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ restore: true }),
      });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.errorRestore"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="mb-2 text-sm font-bold">{t("admin.usersPage.title")}</h1>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[var(--retro-muted)]">{t("admin.search")}</span>
          <input
            className="border border-[var(--retro-border)] bg-white px-2 py-1"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder={t("admin.usersPage.searchPlaceholder")}
          />
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={withTrashed}
            onChange={(e) => {
              setPage(1);
              setWithTrashed(e.target.checked);
            }}
          />
          {t("admin.common.includeTrashed")}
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
            <table className="w-full border-collapse text-left">
              <thead className="bg-[var(--retro-panel-deep)]">
                <tr>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.usersPage.columnId")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.usersPage.columnUsername")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.usersPage.columnEmail")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.usersPage.columnAdmin")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.usersPage.columnStateBan")}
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
                      {t("admin.usersPage.empty")}
                    </td>
                  </tr>
                ) : (
                  data.data.map((u) => (
                    <tr key={u.id}>
                      <td className="border border-[var(--retro-border-light)] p-1">{u.id}</td>
                      <td className="border border-[var(--retro-border-light)] p-1">
                        <Link href={`/${u.username}`} className="retro-link">
                          {u.username}
                        </Link>
                      </td>
                      <td className="border border-[var(--retro-border-light)] p-1">{u.email}</td>
                      <td className="border border-[var(--retro-border-light)] p-1">
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          className="retro-link disabled:opacity-50"
                          onClick={() => void toggleAdmin(u)}
                        >
                          {u.is_admin ? t("common.yes") : t("common.no")}
                        </button>
                      </td>
                      <td className="border border-[var(--retro-border-light)] p-1">
                        {u.deleted_at ? (
                          <span className="text-red-800">{t("admin.usersPage.deleted")}</span>
                        ) : (
                          t("admin.usersPage.active")
                        )}
                        {isBanActive(u) ? (
                          <div className="mt-1 text-xs text-amber-900">
                            {t("admin.usersPage.banned")}
                            {u.ban_reason ? ` — ${u.ban_reason}` : ""}
                          </div>
                        ) : u.is_banned && u.banned_until && new Date(u.banned_until) <= Date.now() ? (
                          <div className="mt-1 text-xs text-[var(--retro-muted)]">
                            {t("admin.usersPage.banExpiredHint")}
                          </div>
                        ) : null}
                      </td>
                      <td className="border border-[var(--retro-border-light)] p-1">
                        {u.deleted_at ? (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            className="retro-link mr-2 disabled:opacity-50"
                            onClick={() => void restoreUser(u)}
                          >
                            {t("admin.usersPage.restore")}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            className="retro-link disabled:opacity-50"
                            onClick={() => void removeUser(u)}
                          >
                            {t("admin.usersPage.delete")}
                          </button>
                        )}
                        {!u.deleted_at && u.is_banned ? (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            className="retro-link ml-2 disabled:opacity-50"
                            onClick={() => void unbanUser(u)}
                          >
                            {t("admin.usersPage.unban")}
                          </button>
                        ) : !u.deleted_at ? (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            className="retro-link ml-2 disabled:opacity-50"
                            onClick={() => void banUser(u)}
                          >
                            {t("admin.usersPage.ban")}
                          </button>
                        ) : null}
                        <Link href={`/admin/posts?q=${encodeURIComponent(u.username)}`} className="retro-link ml-2">
                          {t("admin.usersPage.postsLink")}
                        </Link>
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
