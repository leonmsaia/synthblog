"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PostView, RetroPanel } from "@/components/retro";
import { VariantPendingDevLogger } from "@/components/dev/VariantPendingDevLogger";
import { PageShell } from "@/components/site/PageShell";
import { apiFetch } from "@/lib/apiFetch";
import type { Paginated, Post } from "@/lib/api/types";
import { isPaginated } from "@/lib/api/laravel-json";
import {
  postDetailImageDimensions,
  postDetailImageSrc,
  postVariantsPending,
} from "@/lib/api/post-images";
import { useTranslation } from "@/lib/i18n";

export default function FeedView() {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState<Paginated<Post> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setError(null);
      const res = await apiFetch("/api/feed?per_page=20");
      if (cancelled) return;
      const json: unknown = await res.json().catch(() => null);
      if (!res.ok || !json || !isPaginated<Post>(json)) {
        const msg =
          typeof json === "object" &&
          json !== null &&
          "message" in json &&
          typeof (json as { message: unknown }).message === "string"
            ? (json as { message: string }).message
            : t("feed.loadError");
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
      <PageShell title={t("feed.title")}>
        <p className="text-[11px] text-[var(--retro-muted)]">{t("common.loading")}</p>
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell title={t("feed.title")}>
        <p className="text-[11px] font-bold text-red-700">{error}</p>
      </PageShell>
    );
  }

  if (!page) return null;

  return (
    <PageShell title={t("feed.title")}>
      <VariantPendingDevLogger posts={page.data} />
      <RetroPanel title={t("feed.fromFavorites")} variant="muted">
        {page.meta.total > 0 ? (
          <p className="mb-2 text-[11px] text-[var(--retro-muted)]">
            {t("feed.pageSummary", {
              current: page.meta.current_page,
              last: page.meta.last_page,
              total: page.meta.total,
            })}
          </p>
        ) : null}
        {page.data.length === 0 ? (
          <div className="space-y-2 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-3 py-3 text-center text-[11px] leading-snug text-[var(--retro-text)] [border-radius:0]">
            <p className="m-0">{t("feed.empty")}</p>
            <p className="m-0">
              <Link href="/explore" className="retro-link font-bold">
                {t("feed.emptyCta")}
              </Link>
            </p>
          </div>
        ) : (
          <ul className="m-0 list-none space-y-2 p-0">
            {page.data.map((p) => {
              const u = encodeURIComponent(p.user.username);
              const dim = postDetailImageDimensions(p);
              return (
                <li
                  key={p.id}
                  className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] [border-radius:0] [box-shadow:none]"
                >
                  <PostView
                    photoSrc={postDetailImageSrc(p)}
                    photoBlurDataUrl={p.blur_data_url}
                    photoWidth={dim.width}
                    photoHeight={dim.height}
                    photoDisplayAspectRatio={p.aspect_ratio ?? undefined}
                    photoVariantsPending={postVariantsPending(p)}
                    photoVariantsFailed={p.variants_failed === true}
                    photoLoading="lazy"
                    photoAlt={t("photolog.photoAltUser", { username: p.user.username })}
                    dateLabel={p.posted_on}
                    permalinkHref={`/${u}/photo/${p.id}`}
                    linkLabels={{
                      emailThisPhoto: t("post.emailThisPhoto"),
                      permalinkThisPhoto: t("post.permalinkThisPhoto"),
                    }}
                    caption={
                      <span className="text-[var(--retro-well-fg)]">
                        {p.caption ? (
                          <span className="whitespace-pre-wrap">{p.caption}</span>
                        ) : (
                          <span className="italic text-[var(--retro-well-fg-muted)]">{t("photolog.noCaption")}</span>
                        )}
                      </span>
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
      </RetroPanel>
    </PageShell>
  );
}
