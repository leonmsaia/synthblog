import type { ReactNode } from "react";
import Link from "next/link";
import type { ProfileDividerStyle, ProfileMoodKey } from "@/lib/api/types";
import { MOOD_GLYPH } from "@/lib/mood";
import { RetroAsciiBlock } from "./RetroAsciiBlock";
import { RetroFavoritesList } from "./RetroFavoritesList";
import { RetroPanel } from "./RetroPanel";
import { RetroProfileDivider } from "./RetroProfileDivider";
import { RetroProfileStamps } from "./RetroProfileStamps";

export type ProfileFavorite = {
  username: string;
  href: string;
  thumbSrc?: string;
  caption?: string;
};

/** All visible chrome strings come from `getServerTranslator` / `useTranslation` (no hardcoded locale). */
export type ProfileSidebarCopy = {
  followersWord: string;
  locationFieldWord: string;
  guestbookShort: string;
  tierGold: string;
  tierStandard: string;
  tierGoldTitle: string;
  tierStandardTitle: string;
  /** Full sentence when owner quota applies; omit or null to hide. */
  photosQuotaLine?: string | null;
};

type ProfileSidebarProps = {
  username: string;
  displayName: string;
  copy: ProfileSidebarCopy;
  /** URL de avatar personalizado (user settings / Fotolog). */
  avatarUrl?: string | null;
  bio?: string | null;
  location?: string | null;
  website?: string | null;
  followersCount?: number;
  isGold?: boolean;
  /** Shown only for the profile owner (from API when logged in as this user). */
  maxPostsPerDay?: number;
  postsRemainingToday?: number;
  favorites?: ProfileFavorite[];
  guestbookHref: string;
  extraLinks?: ReactNode;
  /** Si false, oculta el bloque Friends/Favorites (tema photolog). */
  showFavoritesBlock?: boolean;
  /** Título del panel (p. ej. username + Friends/Favorites + contador), ya traducido. */
  favoritesPanelTitle?: ReactNode;
  /** Texto vacío del panel de favoritos. */
  favoritesEmptyLabel?: string;
  /** Bloque opcional “última actividad” del photolog (servidor con `t()`). */
  photologFreshness?: ReactNode;
  /** ASCII decorativo desde `theme_config` (photolog). */
  asciiArt?: string | null;
  moodKey?: ProfileMoodKey | null;
  /** Etiqueta ya traducida (`t('mood.*')`). */
  moodLabel?: string | null;
  dividerStyle?: ProfileDividerStyle;
  profileStamps?: string[];
  topFriends?: ProfileFavorite[];
  topFriendsTitle?: ReactNode;
  topFriendsEmpty?: string;
};

/**
 * Right column: member info, Friends/Favorites thumbnails, guestbook link.
 */
export function ProfileSidebar({
  username,
  displayName,
  copy,
  avatarUrl,
  bio,
  location,
  website,
  followersCount,
  isGold,
  maxPostsPerDay,
  postsRemainingToday,
  favorites = [],
  guestbookHref,
  extraLinks,
  showFavoritesBlock = true,
  favoritesPanelTitle,
  favoritesEmptyLabel,
  photologFreshness,
  asciiArt,
  moodKey,
  moodLabel,
  dividerStyle,
  profileStamps,
  topFriends,
  topFriendsTitle,
  topFriendsEmpty,
}: ProfileSidebarProps) {
  const showQuota =
    maxPostsPerDay != null &&
    maxPostsPerDay > 0 &&
    postsRemainingToday != null &&
    copy.photosQuotaLine != null &&
    copy.photosQuotaLine !== "";

  return (
    <div className="space-y-1.5 text-[11px] leading-tight">
      {asciiArt != null && asciiArt.trim() !== "" ? (
        <RetroAsciiBlock text={asciiArt} className="mb-0.5" />
      ) : null}
      <RetroPanel title={`${username}`}>
        {avatarUrl ? (
          <div className="mb-1.5 flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- URL externa de usuario */}
            <img
              src={avatarUrl}
              alt=""
              className="max-h-24 max-w-full border border-[var(--retro-border)] bg-black object-contain shadow-none [border-radius:0]"
            />
          </div>
        ) : null}
        <p className="font-bold text-[var(--retro-text)]">{displayName}</p>
        {moodKey && moodLabel ? (
          <p className="mt-1 text-[10px] text-[var(--retro-muted)]">
            <span className="font-mono text-[var(--retro-text)]" title={moodLabel}>
              {MOOD_GLYPH[moodKey] ?? "·"}
            </span>{" "}
            <span className="italic text-[var(--retro-link)]">{moodLabel}</span>
          </p>
        ) : null}
        <RetroProfileDivider style={dividerStyle} />
        <p className="mt-1.5">
          {isGold ? (
            <span
              className="inline-block border border-[#8a7618] bg-[#f5e6a6] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#3d3206]"
              title={copy.tierGoldTitle}
            >
              {copy.tierGold}
            </span>
          ) : (
            <span
              className="inline-block border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--retro-muted)]"
              title={copy.tierStandardTitle}
            >
              {copy.tierStandard}
            </span>
          )}
        </p>
        {followersCount != null && (
          <p className="mt-1 text-[var(--retro-muted)]">
            {copy.followersWord}:{" "}
            <span className="font-bold text-[var(--retro-text)]">
              {followersCount}
            </span>
          </p>
        )}
        {photologFreshness ? <div className="mt-1.5">{photologFreshness}</div> : null}
        {showQuota ? (
          <p className="mt-1.5 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] px-1.5 py-1 text-[10px] leading-tight text-[var(--retro-text)] shadow-none [border-radius:0]">
            {copy.photosQuotaLine}
          </p>
        ) : null}
        {location?.trim() && (
          <p className="mt-1.5 text-[var(--retro-muted)]">
            <span className="font-bold text-[var(--retro-text)]">{copy.locationFieldWord}:</span>{" "}
            {location.trim()}
          </p>
        )}
        {bio && (
          <p className="mt-1.5 whitespace-pre-wrap text-[var(--retro-muted)]">
            {bio}
          </p>
        )}
        {website && (
          <p className="mt-1.5 break-all">
            <a
              href={website}
              target="_blank"
              rel="noreferrer"
              className="retro-link"
            >
              {website.replace(/^https?:\/\//, "")}
            </a>
          </p>
        )}
        <p className="mt-1.5">
          <Link href={guestbookHref} className="retro-link font-bold">
            {copy.guestbookShort}
          </Link>
        </p>
        {extraLinks}
        {profileStamps && profileStamps.length > 0 ? (
          <RetroProfileStamps urls={profileStamps} />
        ) : null}
      </RetroPanel>

      {topFriends != null && topFriendsTitle && topFriendsEmpty ? (
        <RetroFavoritesList
          title={topFriendsTitle}
          contacts={topFriends}
          emptyLabel={topFriendsEmpty}
        />
      ) : null}

      {showFavoritesBlock && favoritesPanelTitle && favoritesEmptyLabel ? (
        <RetroFavoritesList
          title={favoritesPanelTitle}
          contacts={favorites}
          emptyLabel={favoritesEmptyLabel}
        />
      ) : null}
    </div>
  );
}
