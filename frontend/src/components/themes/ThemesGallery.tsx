"use client";

import type { Paginated, SharedTheme } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";
import { CommunityThemeCard } from "./CommunityThemeCard";

type Props = {
  initial: Paginated<SharedTheme>;
  isLoggedIn: boolean;
};

export function ThemesGallery({ initial, isLoggedIn }: Props) {
  const { t } = useTranslation();

  if (initial.data.length === 0) {
    return <p className="text-[11px] text-[var(--retro-muted)]">{t("themes.empty")}</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {initial.data.map((row) => (
        <CommunityThemeCard key={row.id} theme={row} isLoggedIn={isLoggedIn} />
      ))}
    </div>
  );
}
