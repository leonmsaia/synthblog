"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProfileMoodKey } from "@/lib/api/types";
import { apiFetch } from "@/lib/apiFetch";
import { useTranslation } from "@/lib/i18n";

type FieldErrors = Partial<Record<"bio" | "location" | "website" | "status_message", string>>;

type LaravelErrorPayload = {
  errors?: Record<string, string[]>;
  message?: string;
};

function pickFieldErrors(body: unknown): FieldErrors {
  if (typeof body !== "object" || body === null) return {};
  const errors = (body as LaravelErrorPayload).errors;
  if (!errors || typeof errors !== "object") return {};
  const out: FieldErrors = {};
  for (const key of ["bio", "location", "website", "status_message"] as const) {
    const msgs = errors[key];
    if (Array.isArray(msgs) && typeof msgs[0] === "string") {
      out[key] = msgs[0];
    }
  }
  return out;
}

const MOOD_KEYS: (ProfileMoodKey | "")[] = [
  "",
  "happy",
  "sad",
  "bored",
  "angry",
  "love",
  "sleepy",
  "hyper",
  "dead_inside",
];

type SettingsProfileFormProps = {
  initialBio: string;
  initialLocation: string;
  initialWebsite: string;
  initialStatusMessage: string;
  initialMoodKey?: ProfileMoodKey | null;
};

export function SettingsProfileForm({
  initialBio,
  initialLocation,
  initialWebsite,
  initialStatusMessage,
  initialMoodKey = null,
}: SettingsProfileFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [bio, setBio] = useState(initialBio);
  const [location, setLocation] = useState(initialLocation);
  const [website, setWebsite] = useState(initialWebsite);
  const [statusMessage, setStatusMessage] = useState(initialStatusMessage);
  const [moodKey, setMoodKey] = useState<ProfileMoodKey | "">(initialMoodKey ?? "");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [savedNotice, setSavedNotice] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    setSavedNotice(false);
    try {
      const res = await apiFetch("/api/profile", {
        method: "PATCH",
        headers: { Accept: "application/json" },
        body: JSON.stringify({
          bio: bio.trim() === "" ? null : bio,
          location: location.trim() === "" ? null : location,
          website: website.trim() === "" ? null : website,
          status_message: statusMessage.trim() === "" ? null : statusMessage,
          theme_config: {
            mood_key: moodKey === "" ? null : moodKey,
          },
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setFieldErrors(pickFieldErrors(data));
        const msg =
          typeof data === "object" &&
          data !== null &&
          "message" in data &&
          typeof (data as { message: unknown }).message === "string"
            ? (data as { message: string }).message
            : t("settings.couldNotSave");
        setFormError(msg);
        return;
      }
      setSavedNotice(true);
      router.refresh();
    } catch {
      setFormError(t("settings.networkError"));
    } finally {
      setSaving(false);
    }
  }

  const errCls = "text-[10px] text-[#a44] mt-0.5";

  return (
    <form onSubmit={onSubmit} className="mt-3 border-t border-[var(--retro-border-light)] pt-3">
      <p className="mb-2 font-bold">{t("settings.editProfileTitle")}</p>
      {savedNotice ? (
        <p className="mb-2 text-[11px] font-bold text-[var(--retro-link)]">{t("settings.savedPlain")}</p>
      ) : null}
      {formError ? <p className="mb-2 text-[11px] text-[#a44]">{formError}</p> : null}
      <table className="w-full border-collapse text-[11px]">
        <tbody>
          <tr className="border-b border-[var(--retro-border-light)] align-top">
            <th className="py-1 pr-2 text-left font-bold">{t("settings.bio")}</th>
            <td className="py-1">
              <textarea
                name="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
                maxLength={5000}
                className="w-full border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5 font-mono text-[11px] text-[var(--retro-text)] [border-radius:var(--retro-radius)]"
              />
              {fieldErrors.bio ? <p className={errCls}>{fieldErrors.bio}</p> : null}
            </td>
          </tr>
          <tr className="border-b border-[var(--retro-border-light)] align-top">
            <th className="py-1 pr-2 text-left font-bold">{t("settings.location")}</th>
            <td className="py-1">
              <input
                name="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                maxLength={128}
                className="w-full border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5 font-mono text-[11px] [border-radius:var(--retro-radius)]"
              />
              {fieldErrors.location ? <p className={errCls}>{fieldErrors.location}</p> : null}
            </td>
          </tr>
          <tr className="border-b border-[var(--retro-border-light)] align-top">
            <th className="py-1 pr-2 text-left font-bold">{t("settings.web")}</th>
            <td className="py-1">
              <input
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                maxLength={512}
                placeholder="https://…"
                className="w-full border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5 font-mono text-[11px] [border-radius:var(--retro-radius)]"
              />
              {fieldErrors.website ? <p className={errCls}>{fieldErrors.website}</p> : null}
            </td>
          </tr>
          <tr className="border-b border-[var(--retro-border-light)] align-top">
            <th className="py-1 pr-2 text-left font-bold">{t("settings.moodPreset")}</th>
            <td className="py-1">
              <select
                value={moodKey}
                onChange={(e) => setMoodKey((e.target.value || "") as ProfileMoodKey | "")}
                className="w-full border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5 font-mono text-[11px] [border-radius:var(--retro-radius)]"
              >
                {MOOD_KEYS.map((k) => (
                  <option key={k || "none"} value={k}>
                    {k === "" ? t("settings.moodNone") : t(`mood.${k}` as "mood.happy")}
                  </option>
                ))}
              </select>
            </td>
          </tr>
          <tr className="align-top">
            <th className="py-1 pr-2 text-left font-bold">{t("settings.status")}</th>
            <td className="py-1">
              <input
                name="status_message"
                value={statusMessage}
                onChange={(e) => setStatusMessage(e.target.value)}
                maxLength={255}
                className="w-full border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1 py-0.5 font-mono text-[11px] [border-radius:var(--retro-radius)]"
              />
              {fieldErrors.status_message ? (
                <p className={errCls}>{fieldErrors.status_message}</p>
              ) : null}
              <p className="mt-0.5 text-[9px] text-[var(--retro-muted)]">{t("settings.statusHint")}</p>
            </td>
          </tr>
        </tbody>
      </table>
      <p className="mt-2">
        <button
          type="submit"
          disabled={saving}
          className="border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-3 py-1 text-[11px] font-bold text-[var(--retro-text)] [border-radius:var(--retro-radius)] disabled:opacity-60"
        >
          {saving ? t("settings.saving") : t("settings.saveChanges")}
        </button>
      </p>
    </form>
  );
}
