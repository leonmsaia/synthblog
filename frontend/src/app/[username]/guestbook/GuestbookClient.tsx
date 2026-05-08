"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { formatIsoDateTime } from "@/lib/format";
import { apiFetch } from "@/lib/apiFetch";
import type { GuestbookEntry } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

const DEFAULT_AVATAR =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect fill="#ccc" width="40" height="40"/><text x="50%" y="55%" text-anchor="middle" font-size="10" fill="#666">?</text></svg>',
  );

type ListProps = {
  username: string;
  entries: GuestbookEntry[];
};

export function GuestbookEntryList({ username, entries }: ListProps) {
  const { t } = useTranslation();
  const router = useRouter();

  if (entries.length === 0) {
    return null;
  }

  return (
    <ul className="divide-y divide-[var(--retro-border-light)]">
      {entries.map((entry) => (
        <li key={entry.id} className="flex gap-2 py-2 first:pt-0">
          <img
            src={entry.author.avatar_url ?? DEFAULT_AVATAR}
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] text-[var(--retro-muted)]">
              <span className="font-bold text-[var(--retro-link)]">{entry.author.username}</span>
              <span className="text-[var(--retro-muted)]"> · {formatIsoDateTime(entry.created_at)}</span>
              {entry.can_delete ? (
                <button
                  type="button"
                  className="ml-2 text-[10px] text-[var(--retro-muted)] underline hover:text-red-600"
                  onClick={() =>
                    void deleteEntry(
                      username,
                      entry.id,
                      router,
                      t("guestbook.deleteConfirm"),
                      t("guestbook.deleteError"),
                    )
                  }
                >
                  {t("common.delete")}
                </button>
              ) : null}
            </p>
            <p className="mt-1 whitespace-pre-wrap text-[11px]">{entry.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

type SignProps = {
  username: string;
};

export function GuestbookSignForm({ username }: SignProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const text = body.trim();
    if (!text) return;
    setBusy(true);
    try {
      const payload: Record<string, unknown> = { body: text };
      if (TURNSTILE_SITE_KEY && turnstileToken) {
        payload.turnstile_token = turnstileToken;
      }
      const res = await apiFetch(`/api/guestbook/${encodeURIComponent(username)}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        errors?: Record<string, string[]>;
      };
      if (!res.ok) {
        const msg =
          typeof data.errors?.body?.[0] === "string"
            ? data.errors.body[0]
            : data.message ?? t("guestbook.signError");
        setError(msg);
        return;
      }
      setBody("");
      setTurnstileToken(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2">
      {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
      <label className="block text-[10px] text-[var(--retro-muted)]">
        {t("guestbook.message")}
        <textarea
          name="body"
          rows={4}
          maxLength={10000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="mt-1 w-full resize-y border border-[var(--retro-border)] bg-[var(--retro-bg)] p-1.5 font-mono text-[11px] text-[var(--retro-text-primary)]"
          disabled={busy}
        />
      </label>
      {TURNSTILE_SITE_KEY ? (
        <TurnstileWidget siteKey={TURNSTILE_SITE_KEY} onToken={setTurnstileToken} />
      ) : null}
      <button
        type="submit"
        disabled={busy || !body.trim() || (Boolean(TURNSTILE_SITE_KEY) && !turnstileToken)}
        className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-3 py-1 text-[11px] font-bold hover:bg-[var(--retro-border-light)] disabled:opacity-50"
      >
        {busy ? t("guestbook.sending") : t("guestbook.signAction")}
      </button>
    </form>
  );
}

async function deleteEntry(
  username: string,
  entryId: number,
  router: { refresh: () => void },
  confirmMessage: string,
  defaultErrorMessage: string,
) {
  if (!confirm(confirmMessage)) return;
  const res = await apiFetch(`/api/guestbook/${encodeURIComponent(username)}/${entryId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    alert(data.message ?? defaultErrorMessage);
    return;
  }
  router.refresh();
}
