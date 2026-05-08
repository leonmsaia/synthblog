import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api/errors";
import { getGuestbookEntries, getMe, getProfile } from "@/lib/api/endpoints";
import { getTokenFromCookies } from "@/lib/api/session";
import type { LaravelPaginationMeta } from "@/lib/api/types";
import { RetroPanel } from "@/components/retro";
import { PageShell } from "@/components/site/PageShell";
import { getServerTranslator } from "@/lib/i18n/server";
import { GuestbookEntryList, GuestbookSignForm } from "./GuestbookClient";

const PER_PAGE = 15;

type PageProps = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { username } = await params;
  return { title: `Guestbook de ${username} — Synthblog` };
}

function PaginationBar({
  username,
  meta,
  t,
}: {
  username: string;
  meta: LaravelPaginationMeta;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  if (meta.last_page <= 1) return null;

  const prev = meta.current_page > 1 ? meta.current_page - 1 : null;
  const next = meta.current_page < meta.last_page ? meta.current_page + 1 : null;
  const base = `/${encodeURIComponent(username)}/guestbook`;

  return (
    <p className="mt-2 text-center text-[10px] text-[var(--retro-muted)]">
      {prev ? (
        <Link href={`${base}?page=${prev}`} className="retro-link">
          « {t("guestbook.previous")}
        </Link>
      ) : (
        <span className="opacity-40">« {t("guestbook.previous")}</span>
      )}
      <span className="mx-2">
        {t("guestbook.pageCounter", {
          current: meta.current_page,
          last: meta.last_page,
          total: meta.total,
        })}
      </span>
      {next ? (
        <Link href={`${base}?page=${next}`} className="retro-link">
          {t("guestbook.next")} »
        </Link>
      ) : (
        <span className="opacity-40">{t("guestbook.next")} »</span>
      )}
    </p>
  );
}

export default async function GuestbookPage({ params, searchParams }: PageProps) {
  const { t } = await getServerTranslator();
  const { username } = await params;
  const { page: pageStr } = await searchParams;
  const page = Math.max(1, Number.parseInt(pageStr ?? "1", 10) || 1);

  const token = await getTokenFromCookies();

  let profile: Awaited<ReturnType<typeof getProfile>>;
  try {
    profile = await getProfile(username, token);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      notFound();
    }
    throw e;
  }

  let canSign = false;
  if (token) {
    try {
      const me = await getMe(token);
      canSign = me.username !== profile.username;
    } catch {
      canSign = false;
    }
  }

  const book = await getGuestbookEntries(username, { page, per_page: PER_PAGE }, token);

  return (
    <div className="min-h-full">
      <PageShell title={`${t("guestbook.title")} — ${profile.username}`}>
      <p className="mb-2 text-[11px]">
        <Link href={`/${encodeURIComponent(username)}`} className="retro-link">
          ← {t("guestbook.backToPhotolog", { username: profile.username })}
        </Link>
      </p>

      <RetroPanel title={t("guestbook.entries")}>
        {book.data.length === 0 ? (
          <p className="mb-2 text-[var(--retro-muted)]">{t("guestbook.empty")}</p>
        ) : null}
        <GuestbookEntryList username={username} entries={book.data} />
        <PaginationBar username={username} meta={book.meta} t={t} />
      </RetroPanel>

      <RetroPanel title={t("guestbook.sign")} variant="muted" className="mt-3">
        {!token ? (
          <p className="text-[11px] text-[var(--retro-muted)]">
            {t("guestbook.signInPrompt")}
          </p>
        ) : !canSign ? (
          <p className="text-[11px] text-[var(--retro-muted)]">
            {t("guestbook.ownGuestbookBlocked")}
          </p>
        ) : (
          <>
            <p className="mb-2 text-[11px] text-[var(--retro-muted)]">
              {t("guestbook.signHint")}
            </p>
            <GuestbookSignForm username={username} />
          </>
        )}
      </RetroPanel>
    </PageShell>
    </div>
  );
}
