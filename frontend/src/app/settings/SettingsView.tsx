"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { RetroPanel } from "@/components/retro";
import { PageShell } from "@/components/site/PageShell";
import { SettingsAppearanceForm } from "@/components/site/SettingsAppearanceForm";
import { SettingsPhotologThemeForm } from "@/components/site/SettingsPhotologThemeForm";
import { SettingsMediaUrlsForm } from "@/components/site/SettingsMediaUrlsForm";
import { SettingsProfileForm } from "@/components/site/SettingsProfileForm";
import { parseMePayload } from "@/lib/auth/parse-me-payload";
import { apiFetch, notifyAuthChanged } from "@/lib/apiFetch";
import type { User, UserSettings } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";

type Tab = "account" | "appearance" | "theme" | "profile";

function dbg(...args: unknown[]) {
  if (process.env.NODE_ENV === "development") {
    // eslint-disable-next-line no-console -- depuración solicitada para /settings
    console.debug("[settings]", ...args);
  }
}

function parseSettingsJson(json: unknown): UserSettings | null {
  if (!json || typeof json !== "object") {
    return null;
  }
  const root = json as Record<string, unknown>;
  if (root.data && typeof root.data === "object") {
    return root.data as UserSettings;
  }
  return null;
}

function emptySettings(): UserSettings {
  return {
    theme_color: null,
    background_color: null,
    font_family: null,
    font_size: null,
    profile_layout: "classic",
    bio: null,
    avatar_url: null,
    banner_url: null,
    updated_at: null,
  };
}

export default function SettingsView() {
  const { language, setLanguage, t } = useTranslation();
  const mayCommitRef = useRef(true);
  const [tab, setTab] = useState<Tab>("account");
  const [me, setMe] = useState<User | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [languageSaved, setLanguageSaved] = useState(false);
  const [languageSaving, setLanguageSaving] = useState(false);
  const [languageSaveError, setLanguageSaveError] = useState<string | null>(null);
  const languageSavedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mayCommitRef.current = true;
    let cancelled = false;

    async function loadMeOnce(): Promise<User | null> {
      const tryFetch = async (): Promise<Response> => apiFetch("/api/auth/me");

      let res = await tryFetch();
      if (res.status === 429) {
        dbg("GET /api/auth/me 429, retry after delay");
        await new Promise((r) => setTimeout(r, 1600));
        if (!mayCommitRef.current || cancelled) {
          return null;
        }
        res = await tryFetch();
      }

      dbg("GET /api/auth/me status", res.status);

      if (!mayCommitRef.current || cancelled) {
        return null;
      }

      if (res.status === 429 || res.status === 503) {
        dbg("GET /api/auth/me still throttled / unavailable");
        return null;
      }

      let raw: unknown;
      try {
        raw = await res.json();
      } catch (e) {
        dbg("GET /api/auth/me JSON parse error", e);
        return null;
      }

      dbg("GET /api/auth/me JSON", raw);

      if (!res.ok) {
        dbg("GET /api/auth/me not ok");
        return null;
      }

      const user = parseMePayload(raw);
      dbg("parsed user", user);
      if (!user) {
        return null;
      }
      return user;
    }

    async function loadSettingsOnce(): Promise<UserSettings> {
      const res = await apiFetch("/api/settings");
      dbg("GET /api/settings status", res.status);
      if (!res.ok) {
        return emptySettings();
      }
      const raw: unknown = await res.json().catch(() => null);
      dbg("GET /api/settings JSON", raw);
      return parseSettingsJson(raw) ?? emptySettings();
    }

    void (async () => {
      setLoading(true);
      setError(null);
      const user = await loadMeOnce();
      if (!mayCommitRef.current || cancelled) {
        return;
      }
      if (!user) {
        setMe(null);
        setSettings(null);
        setError(t("settings.accountLoadError"));
        setLoading(false);
        return;
      }
      setMe(user);
      if (user.language === "en" || user.language === "es") {
        setLanguage(user.language);
      }
      const s = await loadSettingsOnce();
      if (!mayCommitRef.current || cancelled) {
        return;
      }
      setSettings(s);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
      mayCommitRef.current = false;
    };
  }, [setLanguage, t]);

  useEffect(() => {
    return () => {
      if (languageSavedTimerRef.current != null) {
        clearTimeout(languageSavedTimerRef.current);
      }
    };
  }, []);

  async function onLanguageChange(next: "en" | "es") {
    if (next === language) {
      return;
    }
    const previous = language;
    setLanguageSaveError(null);
    setLanguageSaved(false);
    if (languageSavedTimerRef.current != null) {
      clearTimeout(languageSavedTimerRef.current);
      languageSavedTimerRef.current = null;
    }
    setLanguage(next);
    setMe((m) => (m ? { ...m, language: next } : null));
    setLanguageSaving(true);
    try {
      const res = await apiFetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ language: next }),
      });
      const raw: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setLanguage(previous);
        setMe((m) => (m ? { ...m, language: previous } : null));
        const msg =
          typeof raw === "object" &&
          raw !== null &&
          "message" in raw &&
          typeof (raw as { message: unknown }).message === "string"
            ? (raw as { message: string }).message
            : t("settings.couldNotSave");
        setLanguageSaveError(msg);
        return;
      }
      const nextMe = parseMePayload(raw);
      if (nextMe) {
        setMe(nextMe);
        if (nextMe.language === "en" || nextMe.language === "es") {
          setLanguage(nextMe.language);
        }
      }
      setLanguageSaved(true);
      notifyAuthChanged();
      languageSavedTimerRef.current = setTimeout(() => {
        setLanguageSaved(false);
        languageSavedTimerRef.current = null;
      }, 3200);
    } catch {
      setLanguage(previous);
      setMe((m) => (m ? { ...m, language: previous } : null));
      setLanguageSaveError(t("settings.networkError"));
    } finally {
      setLanguageSaving(false);
    }
  }

  if (loading) {
    return (
      <PageShell title={t("settings.accountTitle")}>
        <p className="text-[11px] text-[var(--retro-muted)]">{t("common.loading")}</p>
      </PageShell>
    );
  }

  if (error || !me) {
    return (
      <PageShell title={t("settings.accountTitle")}>
        <p className="text-[11px] font-bold text-red-700">{error ?? t("settings.sessionUnavailable")}</p>
        <p className="mt-2 text-[11px]">
          <Link href="/login?next=/settings" className="retro-link">
            {t("settings.goToLogin")}
          </Link>
        </p>
      </PageShell>
    );
  }

  const s = settings ?? emptySettings();

  const tabBtn = (id: Tab, label: string) => (
    <button
      type="button"
      key={id}
      onClick={() => setTab(id)}
      className={`border border-[var(--retro-border)] px-2 py-0.5 text-[11px] font-bold ${
        tab === id ? "bg-[var(--retro-link)] text-white" : "bg-[var(--retro-panel-bg)] text-[var(--retro-text)]"
      }`}
    >
      {label}
    </button>
  );

  return (
    <PageShell title={t("settings.accountTitle")}>
      <div className="mb-3 flex flex-wrap gap-1">
        {tabBtn("account", t("settings.accountTab"))}
        {tabBtn("appearance", t("settings.appearanceTab"))}
        {tabBtn("theme", t("settings.themeTab"))}
        {tabBtn("profile", t("settings.profileTab"))}
      </div>

      {tab === "account" ? (
        <RetroPanel title={t("settings.yourAccount")}>
          <table className="w-full border-collapse text-[11px]">
            <tbody>
              <tr className="border-b border-[var(--retro-border-light)]">
                <th className="py-1 text-left font-bold">{t("settings.username")}</th>
                <td className="py-1">
                  <Link href={`/${me.username}`} className="retro-link">
                    {me.username}
                  </Link>
                </td>
              </tr>
              <tr className="border-b border-[var(--retro-border-light)]">
                <th className="py-1 text-left font-bold">{t("settings.name")}</th>
                <td className="py-1">{me.name}</td>
              </tr>
              <tr className="border-b border-[var(--retro-border-light)]">
                <th className="py-1 text-left font-bold">{t("settings.email")}</th>
                <td className="py-1">{me.email}</td>
              </tr>
              <tr className="border-b border-[var(--retro-border-light)]">
                <th className="py-1 text-left font-bold">{t("settings.goldAccount")}</th>
                <td className="py-1">{me.is_gold ? t("common.yes") : t("common.no")}</td>
              </tr>
              <tr>
                <th className="py-1 text-left font-bold">{t("settings.timezone")}</th>
                <td className="py-1">{me.timezone ?? "—"}</td>
              </tr>
            </tbody>
          </table>
          <div className="mt-3 border-t border-[var(--retro-border-light)] pt-2">
            <p className="mb-1 text-[10px] font-bold">{t("settings.languageTitle")}</p>
            <label className="mb-1 block text-[10px]">{t("settings.languageLabel")}</label>
            <select
              className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5 text-[11px] disabled:opacity-60"
              value={language}
              disabled={languageSaving}
              title={t("settings.save")}
              aria-label={t("settings.languageLabel")}
              aria-busy={languageSaving}
              onChange={(ev) => void onLanguageChange(ev.target.value as "en" | "es")}
            >
              <option value="en">{t("settings.languageEnglish")}</option>
              <option value="es">{t("settings.languageSpanish")}</option>
            </select>
            {languageSaving ? (
              <p className="mt-1 text-[10px] text-[var(--retro-muted)]">{t("settings.saving")}</p>
            ) : null}
            {languageSaveError ? (
              <p className="mt-1 text-[10px] font-bold text-red-700">{languageSaveError}</p>
            ) : null}
            {languageSaved ? (
              <p className="mt-1 text-[10px] font-bold text-[var(--retro-link)]" role="status">
                {t("settings.saved")}
              </p>
            ) : null}
          </div>
        </RetroPanel>
      ) : null}

      {tab === "appearance" ? (
        <RetroPanel title={t("settings.appearanceTitle")}>
          <p className="mb-3 text-[10px] text-[var(--retro-muted)]">{t("settings.appearanceHint", { themeTab: t("settings.themeTab") })}</p>
          <SettingsAppearanceForm
            initial={s}
            onSaved={(next) => setSettings((prev) => ({ ...(prev ?? emptySettings()), ...next }))}
          />
        </RetroPanel>
      ) : null}

      {tab === "theme" ? (
        <RetroPanel title={t("settings.themeTitle")}>
          <SettingsPhotologThemeForm
            initial={me.profile?.theme_config}
            photologUsername={me.username}
            chrome={{ font_size: s.font_size, profile_layout: s.profile_layout ?? "classic" }}
            onSaved={(nextUser) => setMe(nextUser)}
          />
        </RetroPanel>
      ) : null}

      {tab === "profile" ? (
        <RetroPanel title={t("settings.profileTitle")}>
          <div className="mb-3 text-[10px] text-[var(--retro-muted)]">{t("settings.profileHint")}</div>
          <SettingsMediaUrlsForm
            initialAvatar={s.avatar_url ?? ""}
            initialBanner={s.banner_url ?? ""}
            onSaved={(next) => setSettings((prev) => ({ ...(prev ?? emptySettings()), ...next }))}
          />
          <SettingsProfileForm
            initialBio={me.profile?.bio ?? s.bio ?? ""}
            initialLocation={me.profile?.location ?? ""}
            initialWebsite={me.profile?.website ?? ""}
            initialStatusMessage={me.profile?.status_message ?? ""}
            initialMoodKey={me.profile?.theme_config?.mood_key ?? null}
          />
        </RetroPanel>
      ) : null}
    </PageShell>
  );
}
