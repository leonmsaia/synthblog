"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RetroButton } from "@/components/retro";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { apiFetch, notifyAuthChanged } from "@/lib/apiFetch";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

async function fetchMeOk(): Promise<boolean> {
  const r = await apiFetch("/api/auth/me");
  return r.ok;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") ?? "/feed";
  const safeNext = nextUrl.startsWith("/") ? nextUrl : "/feed";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!cancelled && (await fetchMeOk())) {
        router.replace(safeNext);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router, safeNext]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email,
          password,
          ...(TURNSTILE_SITE_KEY ? { turnstile_token: turnstileToken ?? "" } : {}),
        }),
      });
      const data = (await res.json()) as { message?: string; user?: unknown };
      if (!res.ok) {
        setError(data.message ?? "Error al iniciar sesión");
        return;
      }
      router.push(safeNext);
      router.refresh();
      queueMicrotask(() => {
        notifyAuthChanged();
      });
    } catch {
      setError("Error de red");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-2">
      {error ? <p className="text-[11px] font-bold text-red-700">{error}</p> : null}
      <div>
        <label className="mb-0.5 block font-bold" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(ev) => setEmail(ev.target.value)}
          className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[12px]"
        />
      </div>
      <div>
        <label className="mb-0.5 block font-bold" htmlFor="password">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(ev) => setPassword(ev.target.value)}
          className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[12px]"
        />
      </div>
      {TURNSTILE_SITE_KEY ? (
        <TurnstileWidget siteKey={TURNSTILE_SITE_KEY} onToken={setTurnstileToken} />
      ) : null}
      <RetroButton type="submit" disabled={busy || (Boolean(TURNSTILE_SITE_KEY) && !turnstileToken)}>
        {busy ? "…" : "Entrar"}
      </RetroButton>
    </form>
  );
}
