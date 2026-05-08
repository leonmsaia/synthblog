import { RetroPanel } from "@/components/retro";
import { PageShell } from "@/components/site/PageShell";
import { getServerTranslator } from "@/lib/i18n/server";
import { UploadForm } from "./UploadForm";

export const metadata = {
  title: "Subir — Synthblog",
};

export default async function UploadPage() {
  const { t } = await getServerTranslator();
  return (
    <PageShell title={t("upload.newPostTitle")}>
      <RetroPanel title={t("upload.panelTitle")} variant="muted">
        <p className="mb-2 text-[11px] text-[var(--retro-muted)]">
          {t("upload.hint")}
        </p>
        <UploadForm />
      </RetroPanel>
    </PageShell>
  );
}
