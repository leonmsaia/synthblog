"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";
import { useTranslation } from "@/lib/i18n";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { RetroButton } from "./RetroButton";
import { RetroPanel } from "./RetroPanel";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type RetroCommentBoxProps = {
  title?: string;
  postId: number;
  /** Si el servidor detectó cookie de sesión (token). */
  hasSession: boolean;
  loginHref?: string;
  loginPrompt?: string;
  isCommentable: boolean;
  closedMessage?: string;
  placeholder?: string;
};

function flattenApiErrors(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }
  const o = payload as Record<string, unknown>;
  const errors = o.errors;
  if (typeof errors !== "object" || errors === null) {
    return null;
  }
  const lines: string[] = [];
  for (const v of Object.values(errors as Record<string, unknown>)) {
    if (Array.isArray(v)) {
      lines.push(...v.map(String));
    }
  }
  return lines.length > 0 ? lines.join(" ") : null;
}

/**
 * Formulario de comentarios (BFF `/api/posts/:id/comments`), estilo retro.
 */
export function RetroCommentBox({
  title,
  postId,
  hasSession,
  loginHref = "/login",
  loginPrompt,
  isCommentable,
  closedMessage,
  placeholder,
}: RetroCommentBoxProps) {
  const { t } = useTranslation();
  const finalTitle = title ?? t("comments.post");
  const finalLoginPrompt = loginPrompt ?? t("comments.loginPrompt");
  const finalClosedMessage = closedMessage ?? t("comments.closed");
  const finalPlaceholder = placeholder ?? t("comments.placeholder");
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const onSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setError(null);
      setSubmitting(true);
      try {
        const payload: Record<string, unknown> = { body };
        if (TURNSTILE_SITE_KEY && turnstileToken) {
          payload.turnstile_token = turnstileToken;
        }
        const res = await apiFetch(`/api/posts/${postId}/comments`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        let data: unknown = null;
        try {
          data = await res.json();
        } catch {
          data = null;
        }
        if (!res.ok) {
          const fromPayload =
            flattenApiErrors(data) ||
            (typeof data === "object" &&
            data !== null &&
            "message" in data &&
            typeof (data as { message: unknown }).message === "string"
              ? (data as { message: string }).message
              : null);
          setError(fromPayload || `${t("comments.publishError")} (${res.status}).`);
          return;
        }
        setBody("");
        setTurnstileToken(null);
        router.refresh();
      } catch {
        setError(t("comments.networkError"));
      } finally {
        setSubmitting(false);
      }
    },
    [body, postId, router, turnstileToken],
  );

  if (!hasSession) {
    return (
      <RetroPanel title={finalTitle}>
        <p className="mb-1 text-[11px] text-[var(--retro-muted)]">{finalLoginPrompt}</p>
        <Link href={loginHref} className="retro-link text-[11px] font-bold">
          {t("common.login")}
        </Link>
      </RetroPanel>
    );
  }

  if (!isCommentable) {
    return (
      <RetroPanel title={finalTitle}>
        <p className="text-[11px] text-[var(--retro-muted)]">{finalClosedMessage}</p>
      </RetroPanel>
    );
  }

  return (
    <RetroPanel title={finalTitle}>
      <form onSubmit={onSubmit} className="space-y-1.5">
        {error ? (
          <p className="border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-1.5 py-1 text-[11px] text-[var(--retro-text)] shadow-none [border-radius:0]">
            {error}
          </p>
        ) : null}
        <textarea
          name="body"
          rows={4}
          value={body}
          onChange={(ev) => setBody(ev.target.value)}
          disabled={submitting}
          placeholder={finalPlaceholder}
          className="w-full resize-y border border-[var(--retro-border)] bg-white px-1.5 py-1 text-[12px] text-[var(--retro-text)] shadow-none [border-radius:0] disabled:opacity-60"
        />
        {TURNSTILE_SITE_KEY ? (
          <TurnstileWidget siteKey={TURNSTILE_SITE_KEY} onToken={setTurnstileToken} />
        ) : null}
        <RetroButton
          type="submit"
          disabled={submitting || (Boolean(TURNSTILE_SITE_KEY) && !turnstileToken)}
        >
          {submitting ? t("comments.publishing") : t("comments.post")}
        </RetroButton>
      </form>
    </RetroPanel>
  );
}
