import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api/errors";
import {
  getFavorites,
  getGuestbookEntries,
  getPost,
  getProfile,
  getUserPosts,
} from "@/lib/api/endpoints";
import { getTokenFromCookies } from "@/lib/api/session";
import { PhotologTaglineEffects } from "@/components/photolog/PhotologTaglineEffects";
import { profileTagline } from "@/lib/photolog-theme";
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
  RetroPanel,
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
import type { GuestbookLine, ProfileFavorite, RetroComment } from "@/components/retro";
import { VariantPendingDevLogger } from "@/components/dev/VariantPendingDevLogger";
import { getServerTranslator } from "@/lib/i18n/server";

type PageProps = {
  params: Promise<{ username: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { username } = await params;
  const { t } = await getServerTranslator();
  return { title: t("meta.photologTitle", { username }) };
}

export default async function UserPhotologPage({ params }: PageProps) {
  const { t } = await getServerTranslator();
  const { username } = await params;
  const u = encodeURIComponent(username);
  const token = await getTokenFromCookies();

  let profile: Awaited<ReturnType<typeof getProfile>>;
  try {
    profile = await getProfile(username, token);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      notFound();
    }
    throw e;
  }

  const postsPage = await getUserPosts(username, { per_page: 20 }, token);
  const posts = postsPage.data;
  const latest = posts[0];
  const localToday = profile.local_date_today;
  const todaysPost = posts.find((p) => p.posted_on === localToday);
  const showTodaysBanner =
    Boolean(latest && todaysPost && latest.id === todaysPost.id);
  const showTodaysAside =
    Boolean(todaysPost && latest && todaysPost.id !== latest.id);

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

  const isOwnPhotolog = typeof profile.max_posts_per_day === "number";
  const favoritesPanelTitle = (
    <>
      {profile.username}&apos;s{" "}
      <span className="text-[var(--retro-link)]">{t("photolog.friendsFavorites")}</span>
      {typeof profile.favorites_count === "number" && profile.favorites_count > 0 ? (
        <span className="text-[var(--retro-muted)]">
          {" "}
          — {t("photolog.favoritesCountLabel", { count: profile.favorites_count })}
        </span>
      ) : null}
    </>
  );

  let commentRows: RetroComment[] = [];
  if (latest) {
    const full = await getPost(latest.id, token).catch(() => null);
    commentRows =
      full?.comments?.map((c) => ({
        id: c.id,
        authorUsername: c.user.username,
        body: c.body,
        createdAtLabel: formatIsoDateTime(c.created_at),
      })) ?? [];
  }

  const theme = profile.photolog_theme;
  const tc = profile.theme_config;
  const showRecentColumn = tc?.show_recent_photos !== false && theme?.show_recent_photos !== false;
  const showGuestbookPreviewBlock =
    tc?.show_guestbook_preview !== false && theme?.show_guestbook_preview !== false;
  const showFriendsBlock = tc?.show_friends !== false && theme?.show_friends !== false;
  const tagline = profileTagline(profile);
  const bannerUrl = tc?.banner_url ?? theme?.banner_url ?? null;
  const containerClassName = "photolog-page-container w-full min-w-0 px-1 pb-3 sm:px-2";
  const photologChromeLabels = {
    visitsSince: t("photolog.visitsSince", { year: 2004 }),
    statsIntro: t("photolog.stats.intro"),
    statsPhotos: t("photolog.stats.photos"),
    statsGuestbook: t("photolog.stats.guestbook"),
    statsFavorites: t("photolog.stats.favorites"),
  };

  const photologFreshness =
    profile.latest_post_at != null && profile.latest_post_at !== "" ? (
      <div className="border-t border-[var(--retro-border-light)] pt-1.5 text-[10px] leading-snug">
        <p className="m-0 text-[var(--retro-muted)]">
          <span className="font-bold text-[var(--retro-text)]">{t("photolog.lastUpdateLabel")}</span>{" "}
          {formatIsoDateTime(profile.latest_post_at)}
        </p>
        <p className="m-0 mt-0.5 font-mono text-[9px] text-[var(--retro-link)]">
          {photologActivityLine(
            t as (key: DictionaryKey<Dictionary>, params?: Record<string, string | number>) => string,
            profile.photolog_activity,
          )}
        </p>
        {profile.photolog_updated_today ? (
          <p className="m-0 mt-0.5 font-bold uppercase tracking-wide text-red-600">{t("photolog.updatedToday")}</p>
        ) : null}
      </div>
    ) : (
      <div className="border-t border-[var(--retro-border-light)] pt-1.5 text-[10px] leading-snug">
        <p className="m-0 italic text-[var(--retro-muted)]">{t("photolog.noRecentPhotoActivity")}</p>
      </div>
    );

  const moodKey = (tc?.mood_key ?? null) as ProfileMoodKey | null;
  const moodKeys: ProfileMoodKey[] = [
    "happy",
    "sad",
    "bored",
    "angry",
    "love",
    "sleepy",
    "hyper",
    "dead_inside",
  ];
  const moodLabel =
    moodKey && moodKeys.includes(moodKey)
      ? t(`mood.${moodKey}` as DictionaryKey<Dictionary>)
      : null;

  const showTopFriendsPanel =
    tc?.show_top_friends !== false &&
    Array.isArray(profile.top_friends) &&
    profile.top_friends.length > 0;
  const topFriendsMapped = showTopFriendsPanel
    ? profile.top_friends!.map((f) => ({
        username: f.username,
        href: `/${encodeURIComponent(f.username)}`,
        thumbSrc: f.avatar_url,
      }))
    : undefined;
  const topFriendsPanelTitle = (
    <>
      {profile.username}&apos;s{" "}
      <span className="text-[var(--retro-link)]">{t("photolog.topFriendsHeading")}</span>
    </>
  );

  const sidebarCopy = {
    followersWord: t("photolog.followers"),
    locationFieldWord: t("settings.location"),
    guestbookShort: t("photolog.sidebarGuestbook"),
    tierGold: t("photolog.tierGold"),
    tierStandard: t("photolog.tierStandard"),
    tierGoldTitle: t("photolog.tierGold"),
    tierStandardTitle: t("photolog.tierStandard"),
    photosQuotaLine:
      isOwnPhotolog &&
      typeof profile.max_posts_per_day === "number" &&
      typeof profile.posts_remaining_today === "number"
        ? t("photolog.photosQuotaToday", {
            remaining: profile.posts_remaining_today,
            max: profile.max_posts_per_day,
          })
        : null,
  };

  const guestbookPreviewLabels = {
    title: t("guestbook.title"),
    empty: t("guestbook.previewEmpty"),
    viewFull: t("guestbook.viewFull"),
  };

  const postLinkLabels = {
    emailThisPhoto: t("post.emailThisPhoto"),
    permalinkThisPhoto: t("post.permalinkThisPhoto"),
  };

  const footerCopyright = t("footer.copyrightLine", {
    year: new Date().getFullYear(),
    layout: t("footer.classicLayout"),
    disclaimer: t("footer.notAffiliated"),
  });

  return (
    <div className={`${containerClassName} max-w-full min-w-0 overflow-x-hidden`}>
      <RetroCursorTrail enabled={tc?.cursor_sparkles === true} />
      {bannerUrl ? (
        <div className="mb-1 overflow-hidden border border-[var(--retro-border)] bg-[var(--retro-bg)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- URL de banner del usuario */}
          <img src={bannerUrl} alt="" className="max-h-28 w-full object-cover" />
        </div>
      ) : null}
      <FotologTemplate
        containerClassName="w-full"
        title={t("photolog.title", { username: profile.username })}
        footerCopyright={footerCopyright}
        footerNavAriaLabel={t("footer.navAria")}
        tagline={
          tagline ? <PhotologTaglineEffects text={tagline} themeConfig={tc} /> : undefined
        }
        stats={profile.stats}
        labels={photologChromeLabels}
        breadcrumb={
          <>
            <Link href="/" className="retro-link">
              {t("nav.home")}
            </Link>{" "}
            ·{" "}
            <Link href={`/${u}`} className="retro-link">
              {profile.username}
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
        { href: "/register", label: t("common.register") },
        { href: "https://archive.org", label: t("footer.archiveLink") },
      ]}
      leftAside={
        showRecentColumn ? (
        <div className="text-center text-[11px] text-[var(--retro-text)]">
          <h3 className="mb-2 font-bold leading-tight">
            {profile.username}&apos;s
            <br />
            <span className="text-[var(--retro-link)]">{t("photolog.recentPhotos")}</span>
          </h3>
          {posts.length === 0 ? (
            <p className="text-[var(--retro-muted)]">{t("photolog.noThumbnails")}</p>
          ) : (
            <ul className="space-y-2">
              {posts.map((p, i) => {
                const thumbDim = postListImageDimensions(p);
                return (
                <li key={p.id}>
                  <Link
                    href={`/${u}/photo/${p.id}`}
                    className={`block ${i === 0 ? "border border-[var(--retro-link)]" : ""}`}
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
                      i === 0
                        ? "font-bold text-[var(--retro-link)]"
                        : "text-[var(--retro-muted)]"
                    }
                  >
                    {p.posted_on}
                    {i === 0 ? " »" : ""}
                  </span>
                </li>
              );
              })}
            </ul>
          )}
        </div>
        ) : undefined
      }
      main={
        <>
          <VariantPendingDevLogger posts={posts} />
          <RetroMainColumn>
          {profile.status_message?.trim() ? (
            <div className="mb-2 border border-[var(--retro-border)] bg-[var(--retro-panel-deep)] px-2 py-2 text-center [box-shadow:inset_0_1px_0_rgba(255,255,255,0.06)]">
              <p className="text-[9px] font-bold uppercase tracking-widest text-[var(--retro-muted)]">
                {t("photolog.state")}
              </p>
              <p className="mt-1 text-[13px] italic leading-snug text-[var(--retro-link)]">
                &ldquo;{profile.status_message.trim()}&rdquo;
              </p>
            </div>
          ) : null}

          {posts.length > 0 && !todaysPost ? (
            <p className="mb-2 border border-dashed border-[var(--retro-border)] bg-[var(--retro-panel-bg)] py-1.5 text-center text-[10px] italic text-[var(--retro-muted)]">
              {t("photolog.noPhotoToday")} · {localToday}
            </p>
          ) : null}

          {showTodaysAside && todaysPost ? (
            <div className="mb-2">
              <RetroPanel title={`${t("photolog.photoOfDay")} (${localToday})`}>
                <Link
                  href={`/${u}/photo/${todaysPost.id}`}
                  className="block max-w-[200px] border border-[var(--retro-border)] bg-black"
                >
                  <RetroPostImage
                    src={postListImageSrc(todaysPost)}
                    blurDataUrl={todaysPost.blur_data_url}
                    width={postListImageDimensions(todaysPost).width}
                    height={postListImageDimensions(todaysPost).height}
                    displayAspectRatio={todaysPost.aspect_ratio ?? undefined}
                    variantsPending={postVariantsPending(todaysPost)}
                    variantsFailed={todaysPost.variants_failed === true}
                    loading="lazy"
                    alt=""
                    variant="thumb"
                  />
                </Link>
                <p className="mt-1 text-[10px] text-[var(--retro-muted)]">
                  <Link href={`/${u}/photo/${todaysPost.id}`} className="retro-link">
                    {t("photolog.viewPhoto", { id: todaysPost.id })}
                  </Link>
                </p>
              </RetroPanel>
            </div>
          ) : null}

          {latest ? (
            <>
              {showTodaysBanner ? (
                <p className="mb-1 border border-[var(--retro-border)] bg-[var(--retro-panel-bg)] py-1 text-center text-[11px] font-bold text-[var(--retro-link)]">
                  {t("photolog.photoOfDay")} · {localToday}
                </p>
              ) : null}
              <PostView
                photoSrc={postDetailImageSrc(latest)}
                photoBlurDataUrl={latest.blur_data_url}
                photoWidth={postDetailImageDimensions(latest).width}
                photoHeight={postDetailImageDimensions(latest).height}
                photoDisplayAspectRatio={latest.aspect_ratio ?? undefined}
                photoVariantsPending={postVariantsPending(latest)}
                photoVariantsFailed={latest.variants_failed === true}
                photoLoading="eager"
                photoAlt={t("photolog.photoAltUser", { username: profile.username })}
                dateLabel={latest.posted_on}
                prevHref={undefined}
                nextHref={posts[1] ? `/${u}/photo/${posts[1].id}` : undefined}
                permalinkHref={`/${u}/photo/${latest.id}`}
                caption={
                  <>
                    <span className="text-[var(--retro-well-fg)]">
                      {latest.caption ? (
                        <span className="whitespace-pre-wrap">{latest.caption}</span>
                      ) : (
                        <span className="italic text-[var(--retro-well-fg-muted)]">
                          {t("photolog.noCaption")}
                        </span>
                      )}
                    </span>
                    <PhotologRetroExtras
                      extras={latest.photolog_extras}
                      t={
                        t as (key: DictionaryKey<Dictionary>, params?: Record<string, string | number>) => string
                      }
                    />
                  </>
                }
                linkLabels={postLinkLabels}
                belowPhoto={
                  <div className="space-y-3 bg-black px-2 py-3">
                    {showGuestbookPreviewBlock ? (
                    <GuestbookPreview
                      entries={gbLines}
                      viewAllHref={`/${u}/guestbook`}
                      labels={guestbookPreviewLabels}
                      surface="dark"
                      blinkViewFullLink={tc?.enable_blink === true}
                    />
                    ) : null}
                    <CommentList
                      comments={commentRows}
                      title={t("comments.title")}
                      emptyLabel={t("comments.empty")}
                    />
                    <RetroCommentBox
                      postId={latest.id}
                      hasSession={Boolean(token)}
                      isCommentable={latest.is_commentable !== false}
                      loginHref={`/login?next=/${u}`}
                      loginPrompt={t("comments.loginPrompt")}
                    />
                  </div>
                }
              />
            </>
          ) : (
            <div className="p-6 text-center text-sm text-[var(--retro-text-primary)]">
              {t("photolog.noPhotosYet")}
            </div>
          )}
        </RetroMainColumn>
        </>
      }
      sidebar={
        <ProfileSidebar
          username={profile.username}
          displayName={profile.name}
          copy={sidebarCopy}
          avatarUrl={theme?.avatar_url}
          bio={profile.bio}
          location={profile.location}
          website={profile.website}
          followersCount={profile.followers_count}
          isGold={profile.is_gold}
          maxPostsPerDay={profile.max_posts_per_day}
          postsRemainingToday={profile.posts_remaining_today}
          guestbookHref={`/${u}/guestbook`}
          favorites={sidebarFavorites}
          favoritesPanelTitle={favoritesPanelTitle}
          favoritesEmptyLabel={t("photolog.favoritesEmpty")}
          showFavoritesBlock={showFriendsBlock}
          photologFreshness={photologFreshness}
          asciiArt={tc?.ascii_art ?? null}
          moodKey={moodKey && moodKeys.includes(moodKey) ? moodKey : null}
          moodLabel={moodLabel}
          dividerStyle={tc?.divider_style ?? "none"}
          profileStamps={tc?.profile_stamps}
          topFriends={topFriendsMapped}
          topFriendsTitle={topFriendsMapped ? topFriendsPanelTitle : undefined}
          topFriendsEmpty={topFriendsMapped ? t("photolog.topFriendsEmpty") : undefined}
          extraLinks={
            <div className="mt-2">
              <PhotologFavoriteButton
                profileUsername={profile.username}
                isOwnProfile={isOwnPhotolog}
                hasSession={Boolean(token)}
                loginHref={`/login?next=/${u}`}
                initialFavorited={profile.viewer_has_favorited === true}
              />
            </div>
          }
        />
      }
    />
    </div>
  );
}
