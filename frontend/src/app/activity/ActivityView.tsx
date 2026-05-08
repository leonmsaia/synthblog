"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RetroPanel } from "@/components/retro";
import { PageShell } from "@/components/site/PageShell";
import { apiFetch, notifyActivitySeen } from "@/lib/apiFetch";
import type { ActivityFeedItem, Paginated } from "@/lib/api/types";
import { isPaginated } from "@/lib/api/laravel-json";
import { useTranslation } from "@/lib/i18n";
import type { Dictionary, DictionaryKey } from "@/lib/i18n/types";

function activityHref(row: ActivityFeedItem): string | null {
  const meta = row.metadata ?? {};
  const postId = typeof meta.post_id === "number" ? meta.post_id : row.subject.id;

  switch (row.type) {
    case "post_created":
      return `/${encodeURIComponent(row.actor.username)}/photo/${postId}`;
    case "comment_created": {
      const owner =
        typeof meta.post_author_username === "string" ? meta.post_author_username : row.actor.username;
      return `/${encodeURIComponent(owner)}/photo/${postId}`;
    }
    case "favorited": {
      const u =
        typeof meta.favorited_username === "string"
          ? meta.favorited_username
          : row.target?.username ?? row.actor.username;
      return `/${encodeURIComponent(u)}`;
    }
    case "guestbook_signed": {
      const profile =
        typeof meta.profile_username === "string" ? meta.profile_username : row.target?.username;
      if (!profile) return null;
      return `/${encodeURIComponent(profile)}/guestbook`;
    }
    default:
      return null;
  }
}

function activityLine(
  row: ActivityFeedItem,
  t: (k: DictionaryKey<Dictionary>, p?: Record<string, string | number>) => string,
): string {
  const actor = row.actor.username;
  const meta = row.metadata ?? {};
  const owner =
    typeof meta.post_author_username === "string" ? (meta.post_author_username as string) : "";
  const favorited =
    typeof meta.favorited_username === "string" ? (meta.favorited_username as string) : row.target?.username ?? "";
  const profile =
    typeof meta.profile_username === "string" ? (meta.profile_username as string) : row.target?.username ?? "";

  switch (row.type) {
    case "post_created":
      return t("activity.postCreated", { actor });
    case "comment_created":
      return row.targets_viewer
        ? t("activity.commentCreatedYours", { actor })
        : t("activity.commentCreatedOther", { actor, owner });
    case "favorited":
      return row.targets_viewer
        ? t("activity.favoritedYou", { actor })
        : t("activity.favoritedOther", { actor, target: favorited });
    case "guestbook_signed":
      return row.targets_viewer
        ? t("activity.guestbookSignedYours", { actor })
        : t("activity.guestbookSignedOther", { actor, owner: profile });
    default:
      return row.type;
  }
}

export default function ActivityView() {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState<Paginated<ActivityFeedItem> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await apiFetch("/api/activity/mark-seen", { method: "POST" });
      if (cancelled || !res.ok) {
        return;
      }
      notifyActivitySeen();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setError(null);
      const res = await apiFetch("/api/activity?per_page=20");
      if (cancelled) return;
      const json: unknown = await res.json().catch(() => null);
      if (!res.ok || !json || !isPaginated<ActivityFeedItem>(json)) {
        const msg =
          typeof json === "object" &&
          json !== null &&
          "message" in json &&
          typeof (json as { message: unknown }).message === "string"
            ? (json as { message: string }).message
            : t("activity.loadError");
        setError(msg);
        return;
      }
      setPage(json);
    })();
    return () => {
      cancelled = true;
    };
  }, [t]);

  if (!page && !error) {
    return (
      <PageShell title={t("activity.title")}>
        <p className="text-[11px] text-[var(--retro-muted)]">{t("common.loading")}</p>
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell title={t("activity.title")}>
        <p className="text-[11px] font-bold text-red-700">{error}</p>
      </PageShell>
    );
  }

  if (!page) return null;

  return (
    <PageShell title={t("activity.title")}>
      <RetroPanel title={t("activity.panelTitle")} variant="muted">
        {page.meta.total > 0 ? (
          <p className="mb-2 text-[10px] text-[var(--retro-muted)]">
            {t("activity.pageSummary", {
              current: page.meta.current_page,
              last: page.meta.last_page,
              total: page.meta.total,
            })}
          </p>
        ) : null}
        {page.data.length === 0 ? (
          <p className="m-0 text-[11px] text-[var(--retro-muted)]">{t("activity.empty")}</p>
        ) : (
          <ul className="m-0 list-none divide-y divide-[var(--retro-border-light)] border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] p-0 text-[11px] leading-tight [border-radius:0]">
            {page.data.map((row) => {
              const href = activityHref(row);
              const line = activityLine(row, t);
              const ts = row.created_at.slice(0, 16).replace("T", " ");
              return (
                <li key={`${row.type}-${row.subject.type}-${row.subject.id}-${row.created_at}`} className="flex gap-2 px-2 py-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={row.actor.avatar_url}
                    alt=""
                    width={28}
                    height={28}
                    className="mt-0.5 h-[28px] w-[28px] shrink-0 border border-[var(--retro-border)] bg-black object-cover [border-radius:0]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-[10px] text-[var(--retro-muted)]">{ts}</p>
                    <p className="m-0 mt-0.5">
                      {href ? (
                        <Link href={href} className="retro-link">
                          {line}
                        </Link>
                      ) : (
                        <span className="text-[var(--retro-text)]">{line}</span>
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </RetroPanel>
    </PageShell>
  );
}
