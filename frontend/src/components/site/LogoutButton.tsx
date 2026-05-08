"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RetroButton } from "@/components/retro";
import { apiFetch, notifyAuthChanged } from "@/lib/apiFetch";
import { useTranslation } from "@/lib/i18n";

export function LogoutButton() {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onLogout() {
    setBusy(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      notifyAuthChanged();
      router.push("/login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <RetroButton type="button" onClick={onLogout} disabled={busy}>
      {busy ? "…" : t("common.logout")}
    </RetroButton>
  );
}
