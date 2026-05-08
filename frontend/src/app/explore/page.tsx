import Link from "next/link";
import { getExploreLatest, getExplorePopular } from "@/lib/api/endpoints";
import { getTokenFromCookies } from "@/lib/api/session";
import { RetroPanel, RetroPostImage } from "@/components/retro";
import {
  postListImageDimensions,
  postListImageSrc,
  postVariantsPending,
} from "@/lib/api/post-images";
import { PageShell } from "@/components/site/PageShell";
import { VariantPendingDevLogger } from "@/components/dev/VariantPendingDevLogger";
import { getServerTranslator } from "@/lib/i18n/server";

export const metadata = {
  title: "Explorar — Synthblog",
};

type ExplorePageProps = {
  searchParams: Promise<{ sort?: string }>;
};

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const { t } = await getServerTranslator();
  const sp = await searchParams;
  const sort = sp.sort === "popular" ? "popular" : "latest";
  const token = await getTokenFromCookies();
  const page =
    sort === "popular"
      ? await getExplorePopular({ per_page: 24 }, token)
      : await getExploreLatest({ per_page: 24 }, token);

  return (
    <PageShell title={t("explore.title")}>
      <VariantPendingDevLogger posts={page.data} />
      <div className="mb-2 flex flex-wrap gap-2 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-1.5 text-[11px]">
        <span className="font-bold text-[var(--retro-muted)]">{t("explore.sort")}</span>
        <Link href="/explore?sort=latest" className={sort === "latest" ? "font-bold text-[var(--retro-text)]" : "retro-link"}>
          {t("explore.latest")}
        </Link>
        <span className="text-[var(--retro-muted)]">|</span>
        <Link
          href="/explore?sort=popular"
          className={sort === "popular" ? "font-bold text-[var(--retro-text)]" : "retro-link"}
        >
          {t("explore.popular")}
        </Link>
      </div>

      <RetroPanel title={sort === "popular" ? t("explore.popularPosts") : t("explore.latestPosts")}>
        {page.data.length === 0 ? (
          <p className="text-[var(--retro-muted)]">{t("explore.empty")}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {page.data.map((p) => {
              const d = postListImageDimensions(p);
              return (
              <li key={p.id} className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] p-1 [border-radius:var(--retro-radius)]">
                <Link href={`/${p.user.username}/photo/${p.id}`} className="block w-full">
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
                    variant="grid"
                  />
                </Link>
                <p className="mt-1 truncate text-center text-[10px]">
                  <Link href={`/${p.user.username}`} className="retro-link">
                    {p.user.username}
                  </Link>
                </p>
              </li>
            );
            })}
          </ul>
        )}
      </RetroPanel>
    </PageShell>
  );
}
