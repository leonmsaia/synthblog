/** Result row from `GET /profiles/search` (retro directory lookup). */
export type PhotologSearchHit = {
  username: string;
  name: string;
  is_gold: boolean;
};

/** Matches `PublicUserResource` from Laravel. */
export type PublicUser = {
  id: number;
  username: string;
  name: string;
  is_gold: boolean;
  /** Gravatar identicon URL from API. */
  avatar_url?: string;
};

/** Tema Fotolog (perfil, JSON `profiles.theme_config` + resolución API). */
export type ProfilePhotologBackgroundType = "color" | "tile" | "repeat-x" | "repeat-y" | "glitter";

export type ProfileMoodKey =
  | "happy"
  | "sad"
  | "bored"
  | "angry"
  | "love"
  | "sleepy"
  | "hyper"
  | "dead_inside";

export type ProfileDividerStyle = "none" | "stars" | "hearts" | "cyber" | "glitter_line";

export type PhotologActivity = {
  level: "today" | "active" | "recent" | "quiet";
  seconds_since: number | null;
};

export type ProfileThemeConfig = {
  background_color: string;
  /** Fondo de página: color sólido o textura (URL). */
  background_type?: ProfilePhotologBackgroundType;
  background_image_url?: string | null;
  text_color: string;
  link_color: string;
  panel_color: string;
  border_color: string;
  font_family: string;
  tagline: string;
  banner_media_asset_id: number | null;
  banner_url?: string | null;
  show_recent_photos: boolean;
  show_friends: boolean;
  show_guestbook_preview: boolean;
  /** Efectos retro (solo photolog): parpadeo en tagline / enlace guestbook. */
  enable_blink?: boolean;
  /** Marquesina CSS en el tagline (altura acotada). */
  enable_marquee?: boolean;
  /** Bloque ASCII decorativo (sidebar); máx. ~1000 caracteres en validación API. */
  ascii_art?: string | null;
  onboarding_dismissed?: boolean;
  mood_key?: ProfileMoodKey | null;
  top_friend_user_ids?: number[];
  profile_stamps?: string[];
  divider_style?: ProfileDividerStyle;
  cursor_sparkles?: boolean;
  show_top_friends?: boolean;
};

/** Matches `ProfileResource`. */
export type Profile = {
  bio: string | null;
  location?: string | null;
  website: string | null;
  status_message?: string | null;
  is_public: boolean;
  theme_config?: ProfileThemeConfig;
};

/** Tema compartido (tabla `themes`, API `/api/themes`). */
export type SharedTheme = {
  id: number;
  name: string;
  config: Partial<ProfileThemeConfig> & Record<string, unknown>;
  is_public: boolean;
  created_at: string | null;
  author?: PublicUser;
};

export type CreateSharedThemeBody = {
  name: string;
  is_public: boolean;
  config: Partial<ProfileThemeConfig>;
};

/** PATCH /api/profile (partial update). */
export type UpdateProfileBody = {
  bio?: string | null;
  location?: string | null;
  website?: string | null;
  status_message?: string | null;
  language?: "en" | "es";
  theme_config?: Partial<ProfileThemeConfig>;
};

/** Checklist for first-session tips panel (`OnboardingPresenter`). */
export type OnboardingState = {
  dismissed: boolean;
  checklist: Record<string, boolean>;
  completed: number;
  total: number;
};

/** Matches `UserResource` (authenticated). */
export type User = {
  id: number;
  username: string;
  name: string;
  email: string;
  language?: "en" | "es";
  /** Present on authenticated `/auth/me`; admins see `true` when elevated. */
  is_admin?: boolean;
  /** Raw moderation flag from API (ban may be time-limited via banned_until). */
  is_banned?: boolean;
  is_gold: boolean;
  max_posts_per_day?: number;
  timezone: string | null;
  profile?: Profile | null;
  onboarding?: OnboardingState | null;
};

/** Public photolog customization (from `user_settings`, exposed on profile). */
export type PhotologTheme = {
  theme_color: string | null;
  background_color: string | null;
  font_family: string | null;
  font_size: string | null;
  profile_layout: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  text_color?: string | null;
  panel_color?: string | null;
  border_color?: string | null;
  tagline?: string | null;
  show_recent_photos?: boolean;
  show_friends?: boolean;
  show_guestbook_preview?: boolean;
};

/** GET/PATCH `/api/settings` (BFF → Laravel). */
export type UserSettings = PhotologTheme & {
  bio: string | null;
  updated_at?: string | null;
};

export type PatchUserSettingsBody = Partial<
  Pick<
    UserSettings,
    | "theme_color"
    | "background_color"
    | "font_family"
    | "font_size"
    | "profile_layout"
    | "bio"
    | "avatar_url"
    | "banner_url"
  >
>;

/** Aggregated counters for the photolog chrome (GET /profiles/{username}). */
export type PhotologProfileStats = {
  posts: number;
  /** Users who have favorited this photolog (incoming). */
  favorites: number;
  guestbook: number;
  visits: number;
};

/** Matches `PublicProfileResource` (GET /profiles/{username}). */
export type PublicProfile = {
  id: number;
  username: string;
  name: string;
  is_gold: boolean;
  bio: string | null;
  location?: string | null;
  website: string | null;
  status_message?: string | null;
  is_public: boolean;
  /** Owner's local calendar date (Y-m-d) for "today" highlights. */
  local_date_today: string;
  /** Present when the authenticated user is the profile owner. */
  max_posts_per_day?: number;
  posts_remaining_today?: number;
  followers_count?: number;
  /** Outgoing: photologs this user has starred (sidebar / Friends list). */
  favorites_count?: number;
  /** Present when the viewer is authenticated and is not the profile owner. */
  viewer_has_favorited?: boolean;
  /** Real counts for the photolog header (posts, incoming favorites, guestbook, visits). */
  stats: PhotologProfileStats;
  /** Most recent visible post time (ISO8601). */
  latest_post_at?: string | null;
  /** True when that post falls on the owner's `local_date_today`. */
  photolog_updated_today?: boolean;
  photolog_activity?: PhotologActivity;
  top_friends?: { id: number; username: string; avatar_url: string }[];
  profile?: Profile | null;
  photolog_theme?: PhotologTheme | null;
  theme_config?: ProfileThemeConfig | null;
};

/** GET `/profiles/{username}/favorites` — starred photologs for sidebar. */
export type FavoriteUser = {
  id: number;
  username: string;
  avatar_url: string | null;
  /** Path to photolog, e.g. `/username`. */
  photolog_url: string;
};

/** Matches `PostResource`. */
export type PhotologExtras = {
  title?: string;
  listening_to?: string;
  camera?: string;
  mood?: string;
  location?: string;
  dedicated_to?: string;
};

export type Post = {
  id: number;
  caption: string | null;
  photolog_extras?: PhotologExtras | null;
  posted_on: string;
  published_at: string | null;
  /** Public URL of the post image (S3/MinIO or local). */
  image_url: string | null;
  image_thumb_url?: string | null;
  image_medium_url?: string | null;
  /** LQIP JPEG data URL from thumb metadata (optional for legacy posts). */
  blur_data_url?: string | null;
  /** Display dimensions after EXIF orientation (original asset). */
  image_width?: number | null;
  image_height?: number | null;
  image_thumb_width?: number | null;
  image_thumb_height?: number | null;
  image_medium_width?: number | null;
  image_medium_height?: number | null;
  aspect_ratio?: number | null;
  orientation?: string | null;
  /** Listing / discovery visibility (optional until migration applied). */
  is_listed?: boolean;
  is_commentable?: boolean;
  /** Moderation: hidden posts are omitted from public lists and return 404 on show. */
  is_hidden?: boolean;
  /** False while async variant generation is in progress (omit or true for legacy payloads). */
  variants_generated?: boolean | null;
  variants_failed?: boolean | null;
  user: PublicUser;
  comments_count?: number;
  /** Present on authenticated feed: author is in viewer's starred contacts. */
  is_favorite?: boolean;
  comments?: Comment[];
};

/** Matches `CommentResource`. */
export type Comment = {
  id: number;
  body: string;
  created_at: string;
  user: PublicUser;
};

/** Matches `GuestbookEntryResource`. */
export type GuestbookEntry = {
  id: number;
  body: string;
  created_at: string;
  author: PublicUser;
  /** True when the current session is the profile owner (delete allowed). */
  can_delete?: boolean;
};

/**
 * Follow relationship (not yet exposed as a dedicated JSON resource).
 * Useful for typed client helpers after POST/DELETE follow.
 */
export type Follow = {
  follower_id: number;
  following_id: number;
  created_at?: string;
};

export type LaravelPaginationLinks = {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
};

export type LaravelPaginationMeta = {
  current_page: number;
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
};

export type Paginated<T> = {
  data: T[];
  links: LaravelPaginationLinks;
  meta: LaravelPaginationMeta;
};

/** GET /api/activity — retro timeline row. */
export type ActivityFeedItem = {
  type: string;
  created_at: string;
  targets_viewer: boolean;
  actor: { username: string; avatar_url: string };
  subject: { type: string; id: number };
  target: { username: string; avatar_url: string } | null;
  metadata: Record<string, unknown>;
};

export type WrappedData<T> = { data: T };

export type AuthPayload = {
  user: User;
  /** Presente solo en flujos BFF internos (no exponer al navegador). */
  token?: string;
  access_token?: string;
  refresh_token?: string;
};

export type AuthRegisterBody = {
  username: string;
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  turnstile_token?: string | null;
};

export type AuthLoginBody = {
  email: string;
  password: string;
  turnstile_token?: string | null;
};

/** GET /explore/featured — active photologs for discovery. */
export type FeaturedPhotolog = {
  username: string;
  name: string;
  tagline: string | null;
  avatar_url: string;
  recent_posts_count: number;
  latest_post_at?: string | null;
  photolog_activity?: PhotologActivity;
};

export type CreatePostBody = {
  caption?: string | null;
  published_at?: string | null;
  photolog_extras?: Partial<PhotologExtras> | null;
};

/** GET /explore/random-profile */
export type RandomPhotologProfile = {
  username: string;
  latest_post_at?: string | null;
  photolog_activity?: PhotologActivity;
};
