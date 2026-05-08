"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RetroButton } from "@/components/retro";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { apiFetch } from "@/lib/apiFetch";
import { useTranslation } from "@/lib/i18n";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

export function UploadForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const [caption, setCaption] = useState("");
  const [extraTitle, setExtraTitle] = useState("");
  const [extraListening, setExtraListening] = useState("");
  const [extraCamera, setExtraCamera] = useState("");
  const [extraMood, setExtraMood] = useState("");
  const [extraLocation, setExtraLocation] = useState("");
  const [extraDedicated, setExtraDedicated] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const formEl = e.currentTarget;
      const fileInput = formEl.elements.namedItem("image") as HTMLInputElement | null;
      const file = fileInput?.files?.[0];
      if (!file) {
        setError(t("upload.selectImageError"));
        setBusy(false);
        return;
      }

      const fd = new FormData();
      if (caption.trim()) {
        fd.append("caption", caption.trim());
      }
      if (extraTitle.trim()) {
        fd.append("photolog_extras[title]", extraTitle.trim());
      }
      if (extraListening.trim()) {
        fd.append("photolog_extras[listening_to]", extraListening.trim());
      }
      if (extraCamera.trim()) {
        fd.append("photolog_extras[camera]", extraCamera.trim());
      }
      if (extraMood.trim()) {
        fd.append("photolog_extras[mood]", extraMood.trim());
      }
      if (extraLocation.trim()) {
        fd.append("photolog_extras[location]", extraLocation.trim());
      }
      if (extraDedicated.trim()) {
        fd.append("photolog_extras[dedicated_to]", extraDedicated.trim());
      }
      if (TURNSTILE_SITE_KEY && turnstileToken) {
        fd.append("turnstile_token", turnstileToken);
      }
      fd.append("image", file);

      const res = await apiFetch("/api/posts", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        message?: string;
        post?: { id: number; user?: { username: string } };
      };
      if (!res.ok) {
        setError(data.message ?? t("upload.publishError"));
        return;
      }
      if (data.post?.user?.username) {
        router.push(`/${data.post.user.username}/photo/${data.post.id}`);
        router.refresh();
      } else {
        router.push("/feed");
        router.refresh();
      }
    } catch {
      setError(t("upload.networkError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-lg space-y-2">
      {error ? <p className="text-[11px] font-bold text-red-700">{error}</p> : null}
      <div>
        <label className="mb-0.5 block font-bold" htmlFor="image">
          {t("upload.imageRequired")}
        </label>
        <input
          id="image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          required
          className="block w-full border border-[var(--retro-border)] bg-white px-1 py-1 text-[12px] file:mr-2 file:border file:border-[var(--retro-border)] file:bg-[var(--retro-panel-bg)] file:px-2 file:py-0.5 file:text-[11px]"
        />
      </div>
      <div>
        <label className="mb-0.5 block font-bold" htmlFor="caption">
          {t("upload.caption")}
        </label>
        <textarea
          id="caption"
          name="caption"
          rows={6}
          value={caption}
          onChange={(ev) => setCaption(ev.target.value)}
          className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[12px]"
        />
      </div>
      <details className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-2 py-1 text-[11px]">
        <summary className="cursor-pointer font-bold">{t("upload.extrasLegend")}</summary>
        <p className="mb-2 mt-1 text-[10px] text-[var(--retro-muted)]">{t("upload.extrasHint")}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block">
            <span className="mb-0.5 block text-[10px] font-bold">{t("upload.fieldTitle")}</span>
            <input
              value={extraTitle}
              onChange={(e) => setExtraTitle(e.target.value)}
              maxLength={120}
              className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[11px]"
            />
          </label>
          <label className="block">
            <span className="mb-0.5 block text-[10px] font-bold">{t("upload.fieldListening")}</span>
            <input
              value={extraListening}
              onChange={(e) => setExtraListening(e.target.value)}
              maxLength={120}
              className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[11px]"
            />
          </label>
          <label className="block">
            <span className="mb-0.5 block text-[10px] font-bold">{t("upload.fieldCamera")}</span>
            <input
              value={extraCamera}
              onChange={(e) => setExtraCamera(e.target.value)}
              maxLength={120}
              className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[11px]"
            />
          </label>
          <label className="block">
            <span className="mb-0.5 block text-[10px] font-bold">{t("upload.fieldMood")}</span>
            <input
              value={extraMood}
              onChange={(e) => setExtraMood(e.target.value)}
              maxLength={64}
              className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[11px]"
            />
          </label>
          <label className="block">
            <span className="mb-0.5 block text-[10px] font-bold">{t("upload.fieldLocation")}</span>
            <input
              value={extraLocation}
              onChange={(e) => setExtraLocation(e.target.value)}
              maxLength={128}
              className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[11px]"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-0.5 block text-[10px] font-bold">{t("upload.fieldDedicated")}</span>
            <input
              value={extraDedicated}
              onChange={(e) => setExtraDedicated(e.target.value)}
              maxLength={120}
              className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[11px]"
            />
          </label>
        </div>
      </details>
      {TURNSTILE_SITE_KEY ? (
        <TurnstileWidget siteKey={TURNSTILE_SITE_KEY} onToken={setTurnstileToken} />
      ) : null}
      <RetroButton type="submit" disabled={busy || (Boolean(TURNSTILE_SITE_KEY) && !turnstileToken)}>
        {busy ? "…" : t("upload.submit")}
      </RetroButton>
    </form>
  );
}
