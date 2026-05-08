import { laravelJson } from "./client";
import { parsePaginated, unwrapData } from "./laravel-json";
import type {
  ActivityFeedItem,
  AuthPayload,
  AuthRegisterBody,
  Comment,
  CreatePostBody,
  CreateSharedThemeBody,
  FavoriteUser,
  FeaturedPhotolog,
  RandomPhotologProfile,
  GuestbookEntry,
  Paginated,
  PatchUserSettingsBody,
  Post,
  PublicProfile,
  SharedTheme,
  UpdateProfileBody,
  User,
  UserSettings,
  WrappedData,
  PhotologSearchHit,
} from "./types";

export async function getHealth(): Promise<{ status: string; service: string }> {
  return laravelJson("/health");
}

export async function getProfile(
  username: string,
  token?: string | null,
): Promise<PublicProfile> {
  const json = await laravelJson<WrappedData<PublicProfile> | PublicProfile>(
    `/profiles/${encodeURIComponent(username)}`,
    { token },
  );
  return unwrapData<PublicProfile>(json);
}

export async function searchPhotologs(q: string, token?: string | null): Promise<PhotologSearchHit[]> {
  const trimmed = q.trim();
  if (trimmed === "") return [];
  const sp = new URLSearchParams();
  sp.set("q", trimmed.slice(0, 64));
  const json = await laravelJson<unknown>(`/profiles/search?${sp.toString()}`, { token });
  const data = unwrapData<unknown>(json);
  if (!Array.isArray(data)) return [];
  return data as PhotologSearchHit[];
}

export async function getGuestbookEntries(
  username: string,
  params?: { page?: number; per_page?: number },
  token?: string | null,
): Promise<Paginated<GuestbookEntry>> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  const q = sp.toString();
  const json = await laravelJson<unknown>(
    `/profiles/${encodeURIComponent(username)}/guestbook${q ? `?${q}` : ""}`,
    { token },
  );
  return parsePaginated<GuestbookEntry>(json);
}

export async function createGuestbookEntry(
  token: string,
  username: string,
  body: string,
  captchaOrTurnstileToken?: string | null,
): Promise<GuestbookEntry> {
  const payload: Record<string, unknown> = { body };
  if (captchaOrTurnstileToken) {
    payload.turnstile_token = captchaOrTurnstileToken;
  }
  const json = await laravelJson<WrappedData<GuestbookEntry> | GuestbookEntry>(
    `/guestbook/${encodeURIComponent(username)}`,
    {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    },
  );
  return unwrapData<GuestbookEntry>(json);
}

export async function deleteGuestbookEntry(
  token: string,
  username: string,
  entryId: number,
): Promise<void> {
  await laravelJson<{ message?: string }>(
    `/guestbook/${encodeURIComponent(username)}/${entryId}`,
    {
      method: "DELETE",
      token,
    },
  );
}

export async function getFavorites(username: string, token?: string | null): Promise<FavoriteUser[]> {
  const json = await laravelJson<unknown>(
    `/profiles/${encodeURIComponent(username)}/favorites`,
    { token },
  );
  if (Array.isArray(json)) {
    return json as FavoriteUser[];
  }
  if (
    typeof json === "object" &&
    json !== null &&
    "data" in json &&
    Array.isArray((json as { data: unknown }).data)
  ) {
    return (json as { data: FavoriteUser[] }).data;
  }
  return [];
}

export async function addFavorite(token: string, username: string): Promise<void> {
  await laravelJson<null>(`/favorites/${encodeURIComponent(username)}`, {
    method: "POST",
    token,
    body: JSON.stringify({}),
  });
}

export async function removeFavorite(token: string, username: string): Promise<void> {
  await laravelJson<null>(`/favorites/${encodeURIComponent(username)}`, {
    method: "DELETE",
    token,
  });
}

export async function getUserPosts(
  username: string,
  params?: { page?: number; per_page?: number },
  token?: string | null,
): Promise<Paginated<Post>> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  const q = sp.toString();
  const json = await laravelJson<unknown>(
    `/users/${encodeURIComponent(username)}/posts${q ? `?${q}` : ""}`,
    { token },
  );
  return parsePaginated<Post>(json);
}

export async function getPost(postId: number, token?: string | null): Promise<Post> {
  const json = await laravelJson<WrappedData<Post> | Post>(`/posts/${postId}`, { token });
  return unwrapData<Post>(json);
}

export async function getExploreLatest(
  params?: { page?: number; per_page?: number },
  token?: string | null,
): Promise<Paginated<Post>> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  const q = sp.toString();
  const json = await laravelJson<unknown>(`/explore/latest${q ? `?${q}` : ""}`, { token });
  return parsePaginated<Post>(json);
}

export async function getExplorePopular(
  params?: { page?: number; per_page?: number },
  token?: string | null,
): Promise<Paginated<Post>> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  const q = sp.toString();
  const json = await laravelJson<unknown>(`/explore/popular${q ? `?${q}` : ""}`, { token });
  return parsePaginated<Post>(json);
}

export async function getExploreFeatured(
  params?: { limit?: number },
  token?: string | null,
): Promise<FeaturedPhotolog[]> {
  const sp = new URLSearchParams();
  if (params?.limit) sp.set("limit", String(params.limit));
  const q = sp.toString();
  const json = await laravelJson<unknown>(`/explore/featured${q ? `?${q}` : ""}`, { token });
  const unwrapped = unwrapData<FeaturedPhotolog[] | FeaturedPhotolog>(json);
  return Array.isArray(unwrapped) ? unwrapped : [unwrapped];
}

/** Random photolog with recent public posts (no auth required). */
export async function getExploreRandomProfile(token: string | null | undefined): Promise<RandomPhotologProfile> {
  const json = await laravelJson<WrappedData<RandomPhotologProfile>>("/explore/random-profile", {
    token: token ?? undefined,
  });
  return unwrapData<RandomPhotologProfile>(json);
}

export async function getActivityUnreadCount(token: string): Promise<number> {
  const json = await laravelJson<{ count: number }>("/activity/unread-count", { token });
  return typeof json.count === "number" ? json.count : 0;
}

export async function postActivityMarkSeen(token: string): Promise<void> {
  await laravelJson<null>("/activity/mark-seen", { method: "POST", token, body: JSON.stringify({}) });
}

export async function getActivity(
  token: string,
  params?: { page?: number; per_page?: number },
): Promise<Paginated<ActivityFeedItem>> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  const q = sp.toString();
  const json = await laravelJson<unknown>(`/activity${q ? `?${q}` : ""}`, { token });
  return parsePaginated<ActivityFeedItem>(json);
}

export async function getFeed(
  token: string,
  params?: { page?: number; per_page?: number },
): Promise<Paginated<Post>> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  const q = sp.toString();
  const json = await laravelJson<unknown>(`/feed/favorites${q ? `?${q}` : ""}`, { token });
  return parsePaginated<Post>(json);
}

export async function getMe(token: string): Promise<User> {
  const json = await laravelJson<WrappedData<User> | User>("/auth/me", { token });
  return unwrapData<User>(json);
}

export async function getPublicThemes(
  params?: { page?: number; per_page?: number },
  token?: string | null,
): Promise<Paginated<SharedTheme>> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  const q = sp.toString();
  const json = await laravelJson<unknown>(`/themes${q ? `?${q}` : ""}`, { token });
  return parsePaginated<SharedTheme>(json);
}

export async function getSharedTheme(id: number, token?: string | null): Promise<SharedTheme> {
  const json = await laravelJson<WrappedData<SharedTheme> | SharedTheme>(`/themes/${id}`, { token });
  return unwrapData<SharedTheme>(json);
}

export async function createSharedTheme(token: string, body: CreateSharedThemeBody): Promise<SharedTheme> {
  const json = await laravelJson<WrappedData<SharedTheme> | SharedTheme>("/themes", {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
  return unwrapData<SharedTheme>(json);
}

export async function applySharedTheme(token: string, themeId: number): Promise<User> {
  const json = await laravelJson<WrappedData<User> | User>(`/themes/${themeId}/apply`, {
    method: "POST",
    token,
    body: JSON.stringify({}),
  });
  return unwrapData<User>(json);
}

export async function updateProfile(token: string, body: UpdateProfileBody): Promise<User> {
  const json = await laravelJson<WrappedData<User> | User>("/profile", {
    method: "PATCH",
    token,
    body: JSON.stringify(body),
  });
  return unwrapData<User>(json);
}

export async function getUserSettings(token: string): Promise<UserSettings> {
  const json = await laravelJson<WrappedData<UserSettings> | UserSettings>("/settings", { token });
  return unwrapData<UserSettings>(json);
}

export async function updateUserSettings(
  token: string,
  body: PatchUserSettingsBody,
): Promise<UserSettings> {
  const json = await laravelJson<WrappedData<UserSettings> | UserSettings>("/settings", {
    method: "PATCH",
    token,
    body: JSON.stringify(body),
  });
  return unwrapData<UserSettings>(json);
}

/** Register against Laravel (used by server route handler or scripts). */
export async function registerUser(
  body: AuthRegisterBody,
  opts?: { bffSecret?: string },
): Promise<AuthPayload> {
  const json = await laravelJson<{ data: AuthPayload }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
    bffSecret: opts?.bffSecret,
  });
  return json.data;
}

/** Login against Laravel (used by server route handler). */
export async function loginUser(
  email: string,
  password: string,
  opts?: { bffSecret?: string; turnstileToken?: string | null },
): Promise<AuthPayload> {
  const payload: Record<string, unknown> = { email, password };
  if (opts?.turnstileToken) {
    payload.turnstile_token = opts.turnstileToken;
  }
  const json = await laravelJson<{ data: AuthPayload }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
    bffSecret: opts?.bffSecret,
  });
  return json.data;
}

export async function refreshAuthSession(opts: {
  cookieHeader: string;
  bffSecret: string;
}): Promise<{ access_token: string; refresh_token: string }> {
  const json = await laravelJson<{
    data: { access_token: string; refresh_token: string };
  }>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({}),
    cookieHeader: opts.cookieHeader,
    bffSecret: opts.bffSecret,
  });
  return json.data;
}

export async function logoutUser(token: string): Promise<void> {
  await laravelJson<{ message?: string }>("/auth/logout", {
    method: "POST",
    token,
    body: JSON.stringify({}),
  });
}

/** Create post with multipart image (required by API). */
export async function createPost(token: string, body: FormData | CreatePostBody): Promise<Post> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const json = await laravelJson<WrappedData<Post> | Post>("/posts", {
    method: "POST",
    token,
    body: isForm ? body : JSON.stringify(body),
    skipJsonContentType: isForm,
  });
  return unwrapData<Post>(json);
}

export async function createComment(
  token: string,
  postId: number,
  body: string,
  turnstileToken?: string | null,
): Promise<Comment> {
  const payload: Record<string, unknown> = { body };
  if (turnstileToken) {
    payload.turnstile_token = turnstileToken;
  }
  const json = await laravelJson<WrappedData<Comment> | Comment>(
    `/posts/${postId}/comments`,
    {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    },
  );
  return unwrapData<Comment>(json);
}
