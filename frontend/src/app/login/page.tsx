import { Suspense } from "react";
import Link from "next/link";
import { RetroPanel } from "@/components/retro";
import { PageShell } from "@/components/site/PageShell";
import { getServerTranslator } from "@/lib/i18n/server";
import { LoginForm } from "./LoginForm";

export const metadata = {
  title: "Iniciar sesión — Synthblog",
};

export default async function LoginPage() {
  const { t } = await getServerTranslator();
  return (
    <PageShell title={t("auth.loginTitle")}>
      <RetroPanel title={t("auth.credentials")}>
        <Suspense fallback={<p className="text-[var(--retro-muted)]">{t("common.loading")}</p>}>
          <LoginForm />
        </Suspense>
      </RetroPanel>
      <p className="mt-2 text-[11px]">
        {t("auth.noAccount")}{" "}
        <Link href="/register" className="retro-link">
          {t("auth.registerAction")}
        </Link>
        .
      </p>
    </PageShell>
  );
}
