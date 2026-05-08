import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api/errors";
import { getFavorites, getGuestbookEntries, getPost, getProfile, getUserPosts } from "@/lib/api/endpoints";
import { getTokenFromCookies } from "@/lib/api/session";
import { formatIsoDateTime } from "@/lib/format";
import { photologActivityLine } from "@/lib/photolog-activity";
import {
  CommentList,
  FotologTemplate,
  GuestbookPreview,
  PhotologFavoriteButton,
  PhotologRetroExtras,
  PostView,
  ProfileSidebar,
  RetroCommentBox,
  RetroCursorTrail,
  RetroMainColumn,
  RetroPostImage,
} from "@/components/retro";
import type { ProfileMoodKey } from "@/lib/api/types";
import type { Dictionary, DictionaryKey } from "@/lib/i18n/types";
import {
  postDetailImageDimensions,
  postDetailImageSrc,
  postListImageDimensions,
  postListImageSrc,
  postVariantsPending,
} from "@/lib/api/post-images";
import type { GuestbookLine, ProfileFavorite } from "@/components/retro";
import { VariantPendingDevLogger } from "@/components/dev/VariantPendingDevLogger";
import { PhotologTaglineEffects } from "@/components/photolog/PhotologTaglineEffects";
import { profileTagline } from "@/lib/photolog-theme";
import type { PublicProfile } from "@/lib/api/types";
import { getServerTranslator } from "@/lib/i18n/server";

type PageProps = {
  params: Promise<{ username: string; id: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { username, id } = await params;
  const { t } = await getServerTranslator();
  return { title: t("meta.photoTitle", { username, id }) };
}

export default async function UserPhotoPage({ params }: PageProps) {
  const { t } = await getServerTranslator();
  const { username, id } = await params;
  const u = encodeURIComponent(username);
  const postId = Number(id);
  if (!Number.isFinite(postId) || postId < 1) {
    notFound();
  }

  const token = await getTokenFromCookies();

  let post: Awaited<ReturnType<typeof getPost>>;
  try {
    post = await getPost(postId, token);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      notFound();
    }
    throw e;
  }

  if (post.user.username !== username) {
    notFound();
  }

  const list = await getUserPosts(username, { per_page: 100 }, token);
  const postsForDevLog =
    list.data.some((p) => p.id === post.id) ? list.data : [post, ...list.data];

  let profileTheme: PublicProfile;
  try {
    profileTheme = await getProfile(username, token);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      notFound();
    }
    throw e;
  }

  const theme = profileTheme.photolog_theme;
  const tc = profileTheme.theme_config;
  const showRecentColumn = tc?.show_recent_photos !== false && theme?.show_recent_photos !== false;
  const showGuestbookPreviewBlock =
    tc?.show_guestbook_preview !== false && theme?.show_guestbook_preview !== false;
  const showFriendsBlock = tc?.show_friends !== false && theme?.show_friends !== false;
  const tagline = profileTagline(profileTheme);
  const bannerUrl = tc?.banner_url ?? theme?.banner_url ?? null;
  const idx = list.data.findIndex((p) => p.id === postId);
  const prev = idx > 0 ? list.data[idx - 1] : null;
  const next = idx >= 0 && idx < list.data.length - 1 ? list.data[idx + 1] : null;

  const comments = post.comments ?? [];
  const mainPhotoDim = postDetailImageDimensions(post);

  let gbLines: GuestbookLine[] = [];
  try {
    const gb = await getGuestbookEntries(username, { per_page: 4 }, token);
    gbLines = gb.data.map((e) => ({
      id: e.id,
      author: e.author.username,
      excerpt: e.body.length > 160 ? `${e.body.slice(0, 160)}…` : e.body,
      dateLabel: formatIsoDateTime(e.created_at),
    }));
  } catch {
    gbLines = [];
  }

  let sidebarFavorites: ProfileFavorite[] = [];
  try {
    const favList = await getFavorites(username, token);
    sidebarFavorites = favList.map((f) => ({
      username: f.username,
      href: f.photolog_url.startsWith("/") ? f.photolog_url : `/${encodeURIComponent(f.username)}`,
      thumbSrc: f.avatar_url ?? undefined,
    }));
  } catch {
    sidebarFavorites = [];
  }

  const favoritesOwnerUsername = profileTheme.username;
  const favoritesCount = profileTheme.favorites_count;
  const favoritesPanelTitle = (
    <>
      {favoritesOwnerUsername}&apos;s{" "}
      <span className="text-[var(--retro-link)]">{t("photolog.friendsFavorites")}</span>
      {typeof favoritesCount === "number" && favoritesCount > 0 ? (
        <span className="text-[var(--retro-muted)]">
          {" "}
          — {t("photolog.favoritesCountLabel", { count: favoritesCount })}
        </span>
      ) : null}
    </>
  );

  const isOwnPhotolog = typeof profileTheme.max_posts_per_day === "number";

  const innerShell = "photolog-page-container w-full min-w-0 px-1 pb-3 sm:px-2";
  const photologChromeLabels = {
    visitsSince: t("photolog.visitsSince", { year: 2004 }),
    statsIntro: t("photolog.stats.intro"),
    statsPhotos: t("photolog.stats.photos"),
    statsGuestbook: t("photolog.stats.guestbook"),
    statsFavorites: t("photolog.stats.favorites"),
  };

  const photologFreshness =
    profileTheme.latest_post_at != null && profileTheme.latest_post_at !== "" ? (
      <div className="border-t border-[var(--retro-border-light)] pt-1.5 text-[10px] leading-snug">
        <p className="m-0 text-[var(--retro-muted)]">
          <span className="font-bold text-[var(--retro-text)]">{t("photolog.lastUpdateLabel")}</span>{" "}
          {formatIsoDateTime(profileTheme.latest_post_at)}
        </p>
        <p className="m-0 mt-0.5 font-mono text-[9px] text-[var(--retro-link)]">
          {photologActivityLine(
            t as (key: DictionaryKey<Dictionary>, params?: Record<string, string | number>) => string,
            profileTheme.photolog_activity,
          )}
        </p>
        {profileTheme.photolog_updated_today ? (
          <p className="m-0 mt-0.5 font-bold uppercase tracking-wide text-red-600">{t("photolog.updatedToday")}</p>
        ) : null}
      </div>
    ) : (
      <div className="border-t border-[var(--retro-border-light)] pt-1.5 text-[10px] leading-snug">
        <p className="m-0 italic text-[var(--retro-muted)]">{t("photolog.noRecentPhotoActivity")}</p>
      </div>
    );

  const moodKeyPhoto = (tc?.mood_key ?? null) as ProfileMoodKey | null;
  const moodKeysPhoto: ProfileMoodKey[] = [
    "happy",
    "sad",
    "bored",
    "angry",
    "love",
    "sleepy",
    "hyper",
    "dead_inside",
  ];
  const moodLabelPhoto =
    moodKeyPhoto && moodKeysPhoto.includes(moodKeyPhoto)
      ? t(`mood.${moodKeyPhoto}` as DictionaryKey<Dictionary>)
      : null;
  const showTopFriendsPhoto =
    tc?.show_top_friends !== false &&
    Array.isArray(profileTheme.top_friends) &&
    profileTheme.top_friends.length > 0;
  const topFriendsMappedPhoto = showTopFriendsPhoto
    ? profileTheme.top_friends!.map((f) => ({
        username: f.username,
        href: `/${encodeURIComponent(f.username)}`,
        thumbSrc: f.avatar_url,
      }))
    : undefined;
  const topFriendsPanelTitlePhoto = (
    <>
      {profileTheme.username}&apos;s{" "}
      <span className="text-[var(--retro-link)]">{t("photolog.topFriendsHeading")}</span>
    </>
  );

  const sidebarCopyPhoto = {
    followersWord: t("photolog.followers"),
    locationFieldWord: t("settings.location"),
    guestbookShort: t("photolog.sidebarGuestbook"),
    tierGold: t("photolog.tierGold"),
    tierStandard: t("photolog.tierStandard"),
    tierGoldTitle: t("photolog.tierGold"),
    tierStandardTitle: t("photolog.tierStandard"),
    photosQuotaLine:
      isOwnPhotolog &&
      typeof profileTheme.max_posts_per_day === "number" &&
      typeof profileTheme.posts_remaining_today === "number"
        ? t("photolog.photosQuotaToday", {
            remaining: profileTheme.posts_remaining_today,
            max: profileTheme.max_posts_per_day,
          })
        : null,
  };

  const guestbookPreviewLabelsPhoto = {
    title: t("guestbook.title"),
    empty: t("guestbook.previewEmpty"),
    viewFull: t("guestbook.viewFull"),
  };

  const postLinkLabelsPhoto = {
    emailThisPhoto: t("post.emailThisPhoto"),
    permalinkThisPhoto: t("post.permalinkThisPhoto"),
  };

  const footerCopyrightPhoto = t("footer.copyrightLine", {
    year: new Date().getFullYear(),
    layout: t("footer.classicLayout"),
    disclaimer: t("footer.notAffiliated"),
  });

  return (
    <div className="min-h-full">
      <RetroCursorTrail enabled={tc?.cursor_sparkles === true} />
      {bannerUrl ? (
        <div className="mb-1 overflow-hidden border border-[var(--retro-border)] bg-[var(--retro-bg)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- banner del perfil */}
          <img src={bannerUrl} alt="" className="max-h-28 w-full object-cover" />
        </div>
      ) : null}
      <div className={innerShell}>
    <FotologTemplate
      title={
        <span>
          {t("photolog.title", { username })}
          <span className="ml-2 text-[11px] font-normal text-[var(--retro-muted)]">· {t("photolog.viewPhoto", { id: post.id })}</span>
        </span>
      }
      footerCopyright={footerCopyrightPhoto}
      footerNavAriaLabel={t("footer.navAria")}
      tagline={
        tagline ? <PhotologTaglineEffects text={tagline} themeConfig={tc} /> : undefined
      }
      stats={profileTheme.stats}
      labels={photologChromeLabels}
      breadcrumb={
        <>
          <Link href="/" className="retro-link">
            {t("nav.home")}
          </Link>{" "}
          ·{" "}
          <Link href={`/${u}`} className="retro-link">
            {username}
          </Link>{" "}
          ·{" "}
          <Link href={`/${u}/guestbook`} className="retro-link">
            {t("guestbook.title")}
          </Link>
        </>
      }
      footerLinks={[
        { href: "/", label: t("nav.home") },
        { href: "/explore", label: t("nav.explore") },
        { href: `/${u}`, label: t("photolog.pageShort") },
        { href: "https://archive.org", label: t("footer.archiveLink") },
      ]}
      leftAside={
        showRecentColumn ? (
        <div className="text-center text-[11px]">
          <h3 className="mb-2 font-bold leading-tight">
            <Link href={`/${u}`} className="retro-link">
              {t("photolog.recentPhotos")}
            </Link>
          </h3>
          <ul className="space-y-2">
            {list.data.slice(0, 12).map((p) => {
              const thumbDim = postListImageDimensions(p);
              return (
              <li key={p.id}>
                <Link
                  href={`/${u}/photo/${p.id}`}
                  className={`block ${p.id === postId ? "border border-[var(--retro-link)]" : ""}`}
                >
                  <RetroPostImage
                    src={postListImageSrc(p)}
                    blurDataUrl={p.blur_data_url}
                    width={thumbDim.width}
                    height={thumbDim.height}
                    displayAspectRatio={p.aspect_ratio ?? undefined}
                    variantsPending={postVariantsPending(p)}
                    variantsFailed={p.variants_failed === true}
                    loading="lazy"
                    alt=""
                    variant="thumb"
                  />
                </Link>
                <br />
                <span
                  className={
                    p.id === postId
                      ? "font-bold text-[var(--retro-link)]"
                      : "text-[var(--retro-muted)]"
                  }
                >
                  {p.posted_on}
                </span>
              </li>
            );
            })}
          </ul>
        </div>
        ) : undefined
      }
      main={
        <>
        <VariantPendingDevLogger posts={postsForDevLog} />
        <RetroMainColumn>
        <PostView
          photoSrc={postDetailImageSrc(post)}
          photoBlurDataUrl={post.blur_data_url}
          photoWidth={mainPhotoDim.width}
          photoHeight={mainPhotoDim.height}
          photoDisplayAspectRatio={post.aspect_ratio ?? undefined}
          photoVariantsPending={postVariantsPending(post)}
          photoVariantsFailed={post.variants_failed === true}
          photoLoading="eager"
          photoAlt={t("photolog.photoAltUser", { username: post.user.username })}
          dateLabel={post.posted_on}
          prevHref={prev ? `/${u}/photo/${prev.id}` : undefined}
          nextHref={next ? `/${u}/photo/${next.id}` : undefined}
          permalinkHref={`/${u}/photo/${post.id}`}
          caption={
            <>
              <span className="whitespace-pre-wrap text-[var(--retro-well-fg)]">
                {post.caption ?? (
                  <span className="italic text-[var(--retro-well-fg-muted)]">{t("photolog.noCaption")}</span>
                )}
              </span>
              <PhotologRetroExtras
                extras={post.photolog_extras}
                t={
                  t as (key: DictionaryKey<Dictionary>, params?: Record<string, string | number>) => string
                }
              />
            </>
          }
          linkLabels={postLinkLabelsPhoto}
          belowPhoto={
            <div className="space-y-3 bg-black px-2 py-3">
              {showGuestbookPreviewBlock ? (
              <GuestbookPreview
                entries={gbLines}
                viewAllHref={`/${u}/guestbook`}
                labels={guestbookPreviewLabelsPhoto}
                surface="dark"
                blinkViewFullLink={tc?.enable_blink === true}
              />
              ) : null}
              <CommentList
                title={t("comments.title")}
                emptyLabel={t("comments.empty")}
                comments={comments.map((c) => ({
                  id: c.id,
                  authorUsername: c.user.username,
                  body: c.body,
                  createdAtLabel: formatIsoDateTime(c.created_at),
                }))}
              />
              <RetroCommentBox
                postId={post.id}
                hasSession={Boolean(token)}
                isCommentable={post.is_commentable !== false}
                loginHref={`/login?next=/${u}/photo/${postId}`}
                loginPrompt={t("comments.loginPrompt")}
              />
            </div>
          }
        />
        </RetroMainColumn>
        </>
      }
      sidebar={
        <ProfileSidebar
          username={post.user.username}
          displayName={post.user.name}
          copy={sidebarCopyPhoto}
          avatarUrl={profileTheme.photolog_theme?.avatar_url}
          bio={profileTheme.bio}
          location={profileTheme.location}
          website={profileTheme.website}
          followersCount={profileTheme.followers_count}
          isGold={profileTheme.is_gold ?? post.user.is_gold}
          maxPostsPerDay={profileTheme.max_posts_per_day}
          postsRemainingToday={profileTheme.posts_remaining_today}
          guestbookHref={`/${u}/guestbook`}
          favorites={sidebarFavorites}
          favoritesPanelTitle={favoritesPanelTitle}
          favoritesEmptyLabel={t("photolog.favoritesEmpty")}
          showFavoritesBlock={showFriendsBlock}
          photologFreshness={photologFreshness}
          asciiArt={tc?.ascii_art ?? null}
          moodKey={moodKeyPhoto && moodKeysPhoto.includes(moodKeyPhoto) ? moodKeyPhoto : null}
          moodLabel={moodLabelPhoto}
          dividerStyle={tc?.divider_style ?? "none"}
          profileStamps={tc?.profile_stamps}
          topFriends={topFriendsMappedPhoto}
          topFriendsTitle={topFriendsMappedPhoto ? topFriendsPanelTitlePhoto : undefined}
          topFriendsEmpty={topFriendsMappedPhoto ? t("photolog.topFriendsEmpty") : undefined}
          extraLinks={
            <div className="mt-2">
              <PhotologFavoriteButton
                profileUsername={post.user.username}
                isOwnProfile={isOwnPhotolog}
                hasSession={Boolean(token)}
                loginHref={`/login?next=/${u}/photo/${postId}`}
                initialFavorited={profileTheme.viewer_has_favorited === true}
              />
            </div>
          }
        />
      }
    />
      </div>
    </div>
  );
}
