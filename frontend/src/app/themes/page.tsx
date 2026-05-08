import { getPublicThemes } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenFromCookies } from "@/lib/api/session";
import type { LaravelPaginationLinks, LaravelPaginationMeta, Paginated, SharedTheme } from "@/lib/api/types";
import { PageShell } from "@/components/site/PageShell";
import { ThemesGallery } from "@/components/themes/ThemesGallery";
import { getServerTranslator } from "@/lib/i18n/server";

export const metadata = {
  title: "Themes — Synthblog",
};

function emptyThemesPage(): Paginated<SharedTheme> {
  const meta: LaravelPaginationMeta = {
    current_page: 1,
    from: null,
    last_page: 1,
    per_page: 18,
    to: null,
    total: 0,
  };
  const links: LaravelPaginationLinks = {
    first: null,
    last: null,
    prev: null,
    next: null,
  };
  return { data: [], links, meta };
}

export default async function ThemesPage() {
  const { t } = await getServerTranslator();
  const token = await getTokenFromCookies();
  let page: Paginated<SharedTheme> = emptyThemesPage();
  try {
    page = await getPublicThemes({ per_page: 18 }, token);
  } catch (e) {
    if (!(e instanceof ApiError)) {
      throw e;
    }
  }

  return (
    <PageShell title={t("themes.title")}>
      <p className="mb-3 max-w-[640px] text-[11px] leading-snug text-[var(--retro-muted)]">{t("themes.intro")}</p>
      <ThemesGallery initial={page} isLoggedIn={Boolean(token)} />
    </PageShell>
  );
}
