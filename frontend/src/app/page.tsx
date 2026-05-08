import Link from "next/link";
import { ApiError } from "@/lib/api/errors";
import { getExploreFeatured, getExploreLatest } from "@/lib/api/endpoints";
import type { FeaturedPhotolog, Post } from "@/lib/api/types";
import { RetroAsciiBlock, RetroPanel, RetroPostImage } from "@/components/retro";
import { photologActivityLine } from "@/lib/photolog-activity";
import type { Dictionary, DictionaryKey } from "@/lib/i18n/types";
import {
  postListImageDimensions,
  postListImageSrc,
  postVariantsPending,
} from "@/lib/api/post-images";
import { PageShell } from "@/components/site/PageShell";
import { VariantPendingDevLogger } from "@/components/dev/VariantPendingDevLogger";
import { getServerTranslator } from "@/lib/i18n/server";

export default async function HomePage() {
  const { t } = await getServerTranslator();
  let posts: Post[] = [];
  let featured: FeaturedPhotolog[] = [];
  let apiError: string | null = null;
  try {
    const page = await getExploreLatest({ per_page: 8 });
    posts = page.data;
  } catch (e) {
    apiError = e instanceof ApiError ? e.message : t("home.loadError");
  }
  try {
    featured = await getExploreFeatured({ limit: 10 });
  } catch {
    featured = [];
  }

  return (
    <PageShell title={t("home.title")}>
      <VariantPendingDevLogger posts={posts} />
      <RetroPanel title={t("home.aboutTitle")} variant="muted">
        <RetroAsciiBlock text={t("home.asciiIntro")} className="mb-2" />
        <p className="mb-2">
          {t("home.aboutBody")}{" "}
          <Link href="/register" className="retro-link">
            {t("home.createAccount")}
          </Link>{" "}
          o{" "}
          <Link href="/explore" className="retro-link">
            {t("home.exploreRecent")}
          </Link>
          .
        </p>
      </RetroPanel>

      <div className="mt-3">
        <RetroPanel title={t("home.featuredPhotologs")} variant="muted">
          <p className="mb-2 text-[11px] text-[var(--retro-muted)]">{t("home.featuredHint")}</p>
          {featured.length === 0 ? (
            <p className="text-[var(--retro-muted)]">{t("home.featuredEmpty")}</p>
          ) : (
            <ul className="flex flex-wrap gap-x-3 gap-y-2 text-[11px]">
              {featured.map((f) => (
                <li key={f.username} className="max-w-full min-w-0">
                  <Link href={`/${encodeURIComponent(f.username)}`} className="retro-link font-bold">
                    {f.username}
                  </Link>
                  {f.tagline ? (
                    <span className="text-[var(--retro-muted)]"> — {f.tagline}</span>
                  ) : null}
                  <span className="block text-[10px] text-[var(--retro-muted)]">
                    {t("home.featuredPostsLabel", { count: f.recent_posts_count })}
                    {f.photolog_activity ? (
                      <span className="mt-0.5 block font-mono text-[9px] text-[var(--retro-link)]">
                        {photologActivityLine(
                          t as (key: DictionaryKey<Dictionary>, p?: Record<string, string | number>) => string,
                          f.photolog_activity,
                        )}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </RetroPanel>
      </div>

      <div className="mt-3">
        <RetroPanel title={t("home.latestSitePosts")} variant="default">
          {apiError ? (
            <p className="text-[var(--retro-muted)]">{apiError}</p>
          ) : posts.length === 0 ? (
            <p className="text-[var(--retro-muted)]">{t("home.empty")}</p>
          ) : (
            <ul className="divide-y divide-[var(--retro-border-light)]">
              {posts.map((p) => {
                const d = postListImageDimensions(p);
                return (
                <li key={p.id} className="flex flex-col gap-2 py-2 sm:flex-row sm:items-start">
                  <RetroPostImage
                    src={postListImageSrc(p)}
                    blurDataUrl={p.blur_data_url}
                    width={d.width}
                    height={d.height}
                    displayAspectRatio={p.aspect_ratio ?? undefined}
                    variantsPending={postVariantsPending(p)}
                    variantsFailed={p.variants_failed === true}
                    loading="lazy"
                    alt=""
                    variant="thumb"
                  />
                  <div className="min-w-0 flex-1">
                    <Link href={`/${p.user.username}/photo/${p.id}`} className="retro-link font-bold">
                      {t("home.photoId", { id: p.id })}
                    </Link>
                    <div className="text-[10px] text-[var(--retro-muted)]">
                      {t("common.by")}{" "}
                      <Link href={`/${p.user.username}`} className="retro-link">
                        {p.user.username}
                      </Link>{" "}
                      · {p.posted_on}
                    </div>
                    {p.caption ? (
                      <p className="mt-1 line-clamp-2 text-[11px]">{p.caption}</p>
                    ) : null}
                  </div>
                </li>
              );
              })}
            </ul>
          )}
        </RetroPanel>
      </div>
    </PageShell>
  );
}
