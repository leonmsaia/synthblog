"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RetroButton } from "@/components/retro";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { apiFetch, notifyAuthChanged } from "@/lib/apiFetch";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

async function fetchMeOk(): Promise<boolean> {
  const r = await apiFetch("/api/auth/me");
  return r.ok;
}

export function RegisterForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!cancelled && (await fetchMeOk())) {
        router.replace("/feed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username,
          name,
          email,
          password,
          password_confirmation: passwordConfirmation,
          ...(TURNSTILE_SITE_KEY ? { turnstile_token: turnstileToken ?? "" } : {}),
        }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) {
        setError(data.message ?? "No se pudo registrar");
        return;
      }
      router.push("/feed");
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
        <label className="mb-0.5 block font-bold" htmlFor="username">
          Usuario
        </label>
        <input
          id="username"
          name="username"
          required
          pattern="[a-zA-Z0-9_]+"
          title="Letras, números y guión bajo"
          value={username}
          onChange={(ev) => setUsername(ev.target.value)}
          className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[12px]"
        />
      </div>
      <div>
        <label className="mb-0.5 block font-bold" htmlFor="name">
          Nombre visible
        </label>
        <input
          id="name"
          name="name"
          required
          value={name}
          onChange={(ev) => setName(ev.target.value)}
          className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[12px]"
        />
      </div>
      <div>
        <label className="mb-0.5 block font-bold" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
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
          required
          value={password}
          onChange={(ev) => setPassword(ev.target.value)}
          className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[12px]"
        />
      </div>
      <div>
        <label className="mb-0.5 block font-bold" htmlFor="password_confirmation">
          Repetir contraseña
        </label>
        <input
          id="password_confirmation"
          name="password_confirmation"
          type="password"
          required
          value={passwordConfirmation}
          onChange={(ev) => setPasswordConfirmation(ev.target.value)}
          className="w-full border border-[var(--retro-border)] px-1 py-0.5 text-[12px]"
        />
      </div>
      {TURNSTILE_SITE_KEY ? (
        <TurnstileWidget siteKey={TURNSTILE_SITE_KEY} onToken={setTurnstileToken} />
      ) : null}
      <RetroButton type="submit" disabled={busy || (Boolean(TURNSTILE_SITE_KEY) && !turnstileToken)}>
        {busy ? "…" : "Registrarme"}
      </RetroButton>
    </form>
  );
}
