import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { searchPhotologs } from "@/lib/api/endpoints";
import { getTokenFromCookies } from "@/lib/api/session";
import { getServerTranslator } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getServerTranslator();
  return { title: t("meta.findTitle") };
}

type FindPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function FindPhotologPage({ searchParams }: FindPageProps) {
  const { t } = await getServerTranslator();
  const sp = await searchParams;
  const raw = typeof sp.q === "string" ? sp.q : "";
  const q = raw.trim();
  const token = await getTokenFromCookies();
  const results = q !== "" ? await searchPhotologs(q, token) : [];

  return (
    <PageShell title={t("find.title")}>
      <p className="mb-2 border border-dashed border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-1.5 text-[11px] leading-snug text-[var(--retro-text)]">
        {t("find.intro")}
      </p>
      <form method="get" action="/find" className="mb-3 flex flex-wrap items-stretch gap-1">
        <input
          name="q"
          type="text"
          defaultValue={raw}
          maxLength={64}
          placeholder={t("nav.findPhotologPlaceholder")}
          aria-label={t("nav.findPhotologAria")}
          className="max-w-md min-w-0 flex-1 border border-[var(--retro-border)] bg-[var(--retro-bg)] px-2 py-1 text-[12px] text-[var(--retro-text)] [border-radius:0]"
          autoComplete="off"
        />
        <button
          type="submit"
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-3 py-1 text-[11px] font-bold uppercase text-[var(--retro-link)] [border-radius:0] hover:bg-[var(--retro-panel-deep)]"
        >
          {t("nav.findPhotologSubmit")}
        </button>
      </form>
      <p className="mb-3 text-[10px] text-[var(--retro-muted)]">{t("find.hint")}</p>

      <div className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)]">
        <div className="border-b border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-1 text-[11px] font-bold text-[var(--retro-text)]">
          {t("find.resultsHeading")}
          {q !== "" ? (
            <span className="ml-2 font-normal text-[var(--retro-muted)]">
              — <span className="font-mono">{q}</span>
            </span>
          ) : null}
        </div>
        <div className="p-2">
          {q === "" ? (
            <p className="m-0 text-[11px] text-[var(--retro-muted)]">{t("find.emptyNoQuery")}</p>
          ) : results.length === 0 ? (
            <p className="m-0 text-[11px] text-[var(--retro-muted)]">{t("find.emptyNone")}</p>
          ) : (
            <table className="w-full border-collapse text-left text-[11px]">
              <thead>
                <tr className="border-b border-[var(--retro-border)] text-[var(--retro-muted)]">
                  <th className="py-1 pr-2 font-bold">{t("find.colUser")}</th>
                  <th className="py-1 pr-2 font-bold">{t("find.colName")}</th>
                  <th className="py-1 font-bold">{t("find.colAccount")}</th>
                </tr>
              </thead>
              <tbody>
                {results.map((row) => (
                  <tr key={row.username} className="border-b border-[var(--retro-border-light)] last:border-0">
                    <td className="py-1 pr-2 align-top font-mono">
                      <Link href={`/${encodeURIComponent(row.username)}`} className="retro-link font-bold">
                        {row.username}
                      </Link>
                    </td>
                    <td className="py-1 pr-2 align-top text-[var(--retro-text)]">{row.name}</td>
                    <td className="py-1 align-top text-[var(--retro-muted)]">
                      {row.is_gold ? t("find.accountGold") : t("find.accountFree")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <p className="mt-3 text-[10px] text-[var(--retro-muted)]">
        {t("find.footHint")}{" "}
        <Link href="/explore" className="retro-link">
          {t("nav.explore")}
        </Link>
        {" · "}
        <Link href="/" className="retro-link">
          {t("nav.home")}
        </Link>
      </p>
    </PageShell>
  );
}
