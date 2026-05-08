"use client";

import { AdminApiError, adminJson } from "@/lib/api/admin-client";
import { useTranslation } from "@/lib/i18n";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";

type AdminPost = {
  id: number;
  user_id: number;
  caption: string | null;
  posted_on: string;
  deleted_at: string | null;
  is_hidden?: boolean;
  hidden_reason?: string | null;
  user?: { id: number; username: string };
};

type Paginated<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
};

function AdminPostsContent() {
  const { t } = useTranslation();
  const sp = useSearchParams();
  const initialQ = sp.get("q") ?? "";

  const [q, setQ] = useState(initialQ);
  const [withTrashed, setWithTrashed] = useState(true);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<AdminPost> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const qs = useMemo(() => {
    const p = new URLSearchParams();
    p.set("page", String(page));
    p.set("per_page", "20");
    if (q.trim()) p.set("q", q.trim());
    if (withTrashed) p.set("with_trashed", "1");
    return p.toString();
  }, [page, q, withTrashed]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await adminJson<Paginated<AdminPost>>(`/posts?${qs}`);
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

  async function softDelete(post: AdminPost) {
    if (!confirm(t("admin.postsPage.confirmSoftDelete", { id: post.id }))) return;
    setBusyId(post.id);
    try {
      await adminJson(`/posts/${post.id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.genericError"));
    } finally {
      setBusyId(null);
    }
  }

  async function toggleHidden(post: AdminPost) {
    setBusyId(post.id);
    setError(null);
    try {
      if (post.is_hidden) {
        await adminJson(`/posts/${post.id}/unhide`, { method: "PATCH" });
      } else {
        const reason = window.prompt(t("admin.postsPage.promptHideReason"), "") ?? "";
        await adminJson(`/posts/${post.id}/hide`, {
          method: "PATCH",
          body: JSON.stringify({ reason: reason.trim() || undefined }),
        });
      }
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.genericError"));
    } finally {
      setBusyId(null);
    }
  }

  async function hardDelete(post: AdminPost) {
    if (!confirm(t("admin.postsPage.confirmHardDelete", { id: post.id }))) return;
    setBusyId(post.id);
    try {
      await adminJson(`/posts/${post.id}?force=1`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e instanceof AdminApiError ? e.message : t("admin.common.genericError"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="mb-2 text-sm font-bold">{t("admin.postsPage.title")}</h1>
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
                    {t("admin.postsPage.columnId")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.postsPage.columnAuthor")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.postsPage.columnDate")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.postsPage.columnStateMod")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.postsPage.columnCaption")}
                  </th>
                  <th className="border border-[var(--retro-border-light)] p-1">
                    {t("admin.postsPage.columnView")}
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
                      colSpan={7}
                    >
                      {t("admin.postsPage.empty")}
                    </td>
                  </tr>
                ) : (
                  data.data.map((post) => {
                    const uname = post.user?.username ?? "?";
                    return (
                      <tr key={post.id}>
                        <td className="border border-[var(--retro-border-light)] p-1">{post.id}</td>
                        <td className="border border-[var(--retro-border-light)] p-1">{uname}</td>
                        <td className="border border-[var(--retro-border-light)] p-1">{post.posted_on}</td>
                        <td className="border border-[var(--retro-border-light)] p-1">
                          {post.deleted_at ? (
                            <span className="text-red-800">{t("admin.postsPage.trashed")}</span>
                          ) : (
                            t("admin.postsPage.active")
                          )}
                          {post.is_hidden ? (
                            <div className="mt-1 text-xs text-amber-900">
                              {t("admin.postsPage.hidden")}
                              {post.hidden_reason ? `: ${post.hidden_reason}` : ""}
                            </div>
                          ) : null}
                        </td>
                        <td className="max-w-[240px] truncate border border-[var(--retro-border-light)] p-1">
                          {post.caption ?? t("admin.common.emptyCell")}
                        </td>
                        <td className="border border-[var(--retro-border-light)] p-1">
                          <Link href={`/${uname}/photo/${post.id}`} className="retro-link">
                            {t("admin.postsPage.view")}
                          </Link>
                        </td>
                        <td className="border border-[var(--retro-border-light)] p-1 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={busyId === post.id || !!post.deleted_at}
                            className="retro-link mr-2 disabled:opacity-40"
                            onClick={() => void toggleHidden(post)}
                          >
                            {post.is_hidden ? t("admin.postsPage.unhide") : t("admin.postsPage.hide")}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === post.id || !!post.deleted_at}
                            className="retro-link mr-2 disabled:opacity-40"
                            onClick={() => void softDelete(post)}
                          >
                            {t("admin.postsPage.softDelete")}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === post.id}
                            className="retro-link disabled:opacity-40"
                            onClick={() => void hardDelete(post)}
                          >
                            {t("admin.postsPage.forceDelete")}
                          </button>
                        </td>
                      </tr>
                    );
                  })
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

export default function AdminPostsPage() {
  const { t } = useTranslation();
  return (
    <Suspense fallback={<p>{t("common.loading")}</p>}>
      <AdminPostsContent />
    </Suspense>
  );
}
