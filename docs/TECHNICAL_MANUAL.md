# Synthblog — Technical Manual

This document describes the system **as implemented in the repository**. It does not specify intended future behavior beyond what the code enforces.

---

## System Overview

### Purpose

The application is a **photo-centric social product** modeled on a classic **Fotolog**-style experience: emphasis on a **primary photo per day** (with configurable daily caps by subscription plan), **profile-centric navigation**, and **reduced social surface** (follows, comments, guestbook, favorites) compared to typical feed-heavy networks.

### Product and UX principles (from codebase and UI copy)

- **Fotolog-style posting**: Daily post limits are enforced server-side (`CreateDailyPostAction`, `DailyPostLimitService`, `PostDailyLimit`).
- **Retro UI**: The Next.js app uses dedicated “retro” presentation components (e.g. `RetroPanel`, `RetroPostImage`) and Spanish UI strings in several routes (e.g. feed page).
- **Minimal social**: The data model includes follows, comments, guestbook, and favorites; there is no separate “stories” or rich messaging subsystem in the API routes.

---

## Architecture

### Components

| Layer | Technology | Role |
|--------|------------|------|
| Edge (Docker dev) | Nginx | Proxies `/` to Next.js, `/api` and `/up` to Laravel (`docker/nginx/default.conf`). |
| Frontend | Next.js 16 (App Router), React 19 | UI, SSR, and Route Handlers acting as a **BFF**. |
| Backend | Laravel 13, PHP 8.3+ | JSON API under `/api`, queues, image processing. |
| Operational DB | MySQL 8 | Users, posts, media metadata rows, social graph, etc. |
| Document store | MongoDB 7 | **Non-authoritative** snapshots and activity logging (best-effort). |
| Cache / queue / rate limit | Redis 7 | Cache store, sessions, queues, Laravel HTTP throttling with Redis. |
| Object storage | S3-compatible (MinIO in Compose) | Post originals and generated variants. |

### BFF pattern (Next.js)

- The browser **does not** store API tokens in `localStorage` for the flows implemented in `frontend/src/app/api/**/route.ts`.
- **Login** (`POST /api/auth/login`): the Route Handler calls Laravel `POST /api/auth/login`, then sets an **httpOnly** cookie `synthblog_token` with the Sanctum plain-text token (`frontend/src/app/api/auth/login/route.ts`, `frontend/src/lib/api/session.ts`).
- **Authenticated server components and BFF routes** read the token via `getTokenFromCookies()` and pass `Authorization: Bearer <token>` to Laravel (`frontend/src/lib/api/client.ts`).
- **Logout** (`POST /api/auth/logout`): calls Laravel `POST /api/auth/logout` with the cookie token, then clears the cookie (`frontend/src/app/api/auth/logout/route.ts`).

### Async processing design

- **Post images**: On create, only the **original** bytes are written to object storage; **thumbnail** and **medium** JPEG variants plus **blur placeholder** metadata are produced **asynchronously** by `GenerateMediaVariantsJob` (queued after the MySQL transaction commits — `ShouldQueueAfterCommit`).
- **Uniqueness**: The job implements `ShouldBeUnique` with `uniqueId()` = `media-variants:{originalMediaAssetId}` and `uniqueFor` = 3600 seconds.
- **Failure**: On final failure after retries, `Post.variants_failed` is set `true` (`GenerateMediaVariantsJob::failed`).

---

## Backend (Laravel)

### Domain structure

Code is grouped by domain under `app/Domains/`:

- **Auth** — `RegisterUserAction`, `LoginUserAction`, `LogoutUserAction`, form requests.
- **Posts** — `CreateDailyPostAction`, `DeletePostAction`, `ShowPostAction`, `ListPostsForUsernameAction`, `DailyPostLimitService`.
- **Comments** — create/delete actions and requests.
- **Explore** — latest and popular lists.
- **Feed** — `BuildAuthenticatedFeedAction` (authenticated home feed).
- **Profiles** — public profile resolution.
- **Guestbook** — list/create/delete actions.
- **Social** — follow/unfollow actions.
- **Media** — `MediaService` (storage + variant generation).

HTTP controllers in `app/Http/Controllers/Api/` delegate to these actions. Models live in `app/Models/`; Mongo document models in `app/Models/Mongo/`.

### Actions, services, policies

- **Actions**: Transactional and domain-specific units (e.g. `CreateDailyPostAction` uses DB transactions + cache lock + `MediaService` + job dispatch).
- **Services**: `MediaService` encapsulates upload path layout, variant generation, deletion, and public URLs via `Storage::disk()`.
- **Policies**: Registered in `AppServiceProvider` — `PostPolicy`, `CommentPolicy`, `GuestbookEntryPolicy`. Example: `PostPolicy::delete` allows only the post author.

### Authentication (Sanctum)

- `User` uses `Laravel\Sanctum\HasApiTokens`.
- Login/register return a **plain-text API token** (`createToken('api')`).
- Protected API routes use `Route::middleware('auth:sanctum')` (`routes/api.php`).
- Logout deletes the **current** access token (`LogoutUserAction`).

### Rate limiting

- Global API middleware: `throttleApi(limiter: 'api', redis: true)` in `bootstrap/app.php` — Redis-backed throttling.
- Limiters in `AppServiceProvider`:
  - **`api`**: 60 requests per minute per IP.
  - **`auth`**: 5 requests per minute per IP (applied to login, register, and authenticated `throttle:auth` group for logout/me/profile update).

### Media handling

- **Disk selection**: `config('posts.media_disk')` falls back to `FILESYSTEM_DISK` (`config/posts.php`).
- **Upload**: `MediaService::storePostOriginalOnly` — validates type (JPEG, PNG, GIF, WebP), stores **raw bytes** at `posts/{user_id}/{uuid}_orig.{ext}`, creates `MediaAsset` with dimensions, aspect ratio, orientation.
- **Variants**: `MediaService::backfillVariantsForOriginal` (sync path used by the job) creates `_thumb.jpg` and `_medium.jpg` with Intervention Image (Imagick if loaded, else GD), JPEG recompression toward byte targets, and `metadata.blur_data_url` on variants and synced to original when complete.
- **Post flags**: `posts.variants_generated` / `variants_failed` updated when variants are considered complete or job fails.

---

## Frontend (Next.js)

### App Router

- Pages under `frontend/src/app/` (e.g. `/`, `/feed`, `/explore`, `/[username]`, `/[username]/photo/[id]`).
- **Server Components** frequently fetch data with `getTokenFromCookies()` and `getFeed` / other endpoints (see `frontend/src/app/feed/page.tsx`).

### BFF routes (`src/app/api/**/route.ts`)

Implemented Route Handlers include:

- `api/auth/register`, `api/auth/login`, `api/auth/logout`
- `api/posts` (POST multipart → Laravel create post)
- `api/profile` (PATCH)
- `api/guestbook/[username]`, `api/guestbook/[username]/[entryId]`

These proxy to Laravel using the shared client (`frontend/src/lib/api/endpoints.ts`, `client.ts`).

### API integration

- Base URL resolution: `getApiBaseUrl()` in `frontend/src/lib/api/config.ts`:
  1. `API_BASE_URL` (server-only)
  2. `NEXT_PUBLIC_API_BASE_URL`
  3. `NEXT_PUBLIC_API_URL`
  4. Fallback `http://127.0.0.1:8000/api`
- Trailing slashes are stripped. All paths are relative to that base (e.g. `/feed` → `{base}/feed`).

### Image handling strategy

- Helpers in `frontend/src/lib/api/post-images.ts`:
  - **Lists**: prefer thumb → medium → original URL; show blur data URL when present; treat `variants_generated !== true` as pending.
  - **Detail**: medium → original.
  - Dimensions are chosen to match the **same variant** as the selected URL (no cross-variant width/height mixing).

---

## Media Pipeline

### Upload flow

1. Client → Next BFF `POST /api/posts` (multipart) → Laravel `POST /api/posts`.
2. `CreateDailyPostAction` acquires a **cache lock**, runs a **DB transaction**: creates `Post`, updates `PostDailyLimit`, stores original via `MediaService::storePostOriginalOnly`, dispatches `GenerateMediaVariantsJob`.
3. After commit, **MongoDB** writes are attempted (see Data Storage); failures are swallowed.
4. Queue worker runs the job → `MediaService::backfillVariantsForOriginal`.

### Original vs variants

- **Original**: preserved bytes (GIF animation preserved on original only; comment in `config/posts.php`).
- **Thumb / medium**: always JPEG; configurable dimensions and target sizes (`config/posts.php` → `image_variants`).

### Async job processing

- Queue connection: `QUEUE_CONNECTION` (Redis in Docker Compose for `backend` and `queue` services).
- Job retries: 3 attempts, backoff `[10, 60, 120]` seconds (`GenerateMediaVariantsJob`).

### Metadata (blur, aspect ratio, orientation)

- **Aspect ratio / orientation**: computed on `MediaAsset` for original and variants (`MediaService`).
- **Blur**: tiny JPEG as `data:image/jpeg;base64,...` in `metadata['blur_data_url']`; exposed in API as `blur_data_url` on the post via `PostResource`.

---

## Data Storage

### MySQL (authoritative operational data)

- Default connection for Eloquent models such as `User`, `Post`, `MediaAsset`, `Follow`, `Comment`, `GuestbookEntry`, subscriptions, daily limits.
- Migrations under `backend/database/migrations/`.

### MongoDB (best-effort, non-blocking)

- Separate connection `mongodb` in `config/database.php` (`MONGODB_URI`, etc.).
- **Used in application code** (non-test): `CreateDailyPostAction::writeMongoPostDocuments` writes `PostSnapshot` and `ActivityLog` inside try/catch — **errors are ignored** so MySQL success is unchanged.
- Additional document models exist (`AnalyticsEvent`, `MediaMetadata`, `ModerationEvent`, `ProfileSnapshot`) but **no domain actions reference them** in `app/` outside their model files.

---

## Caching

### Feed cache (epoch-based)

- `BuildAuthenticatedFeedAction`: if `FEED_CACHE_TTL` > 0 and `FEED_CACHE_STORE` is non-empty, paginated feed results are cached with key `feed:{epoch}:{userId}:{perPage}:{page}` (`config/feed.php`, `App\Domains\Feed\Actions\BuildAuthenticatedFeedAction`).
- **Epoch**: `FeedCache::bump()` increments `feed:epoch` in the configured cache store when a `Post` is created (`Post::created` in `AppServiceProvider`). If TTL ≤ 0 or store is empty, bump is a no-op and epoch stays unused.

### Redis usage

- `CACHE_STORE`, `SESSION_DRIVER`, `QUEUE_CONNECTION` default to Redis in Docker Compose.
- HTTP `ThrottleRequestsWithRedis` for the API group (`bootstrap/app.php`).

---

## Security

### Auth flow

- Registration/login return bearer tokens; BFF stores token in **httpOnly** cookie for browser flows.
- `logout` revokes the current token server-side and clears the cookie in Next.

### Token handling

- API expects `Authorization: Bearer <token>` for `auth:sanctum` routes (`laravelFetch` in `client.ts`).
- CORS `supports_credentials` is **false** (`config/cors.php`) — cookie-based cross-origin credential flows to the API are not enabled via CORS configuration.

### Rate limiting

- Per-IP limits for general API and stricter limits for auth-related endpoints (see Backend section).

---

## Limitations (observed in code)

1. **S3 disk configuration**: `config/filesystems.php` defines the `s3` disk without a `bucket` key. `AppServiceProvider` asserts `config('filesystems.disks.s3.bucket')` when `FILESYSTEM_DISK` or `POST_MEDIA_DISK` is `s3`. Setting `AWS_BUCKET` in the environment does **not** populate `config('filesystems.disks.s3.bucket')` unless the config array maps it — **application boot fails** in that scenario until the config is corrected (verified by running `php artisan` with `FILESYSTEM_DISK=s3` and `AWS_BUCKET` set).

2. **MongoDB models**: Several Mongo collections are defined but only **post-create** logging uses Mongo in practice; other models are unused by actions.

3. **Guestbook CAPTCHA**: `GuestbookCaptchaContract` is bound to `NullGuestbookCaptcha` — no real CAPTCHA verification is implemented.

4. **Queue dependency**: With `QUEUE_CONNECTION=redis`, variant generation requires a **running worker**; without it, posts remain with `variants_generated` false / missing variants.

5. **CORS**: Wildcard origins are the documented default for local development (`CORS_ALLOWED_ORIGINS`); production should restrict origins — credentials are not enabled in CORS config regardless.

6. **Post resource shape**: `PostResource` defaults `variants_generated` to `true` when the attribute is absent (`?? true`) — clients should rely on API actually returning the column for strict semantics.

---

## Related documents

- `docs/DEPLOYMENT_GUIDE.md` — runtime and Docker steps.
- `docs/ENVIRONMENT_REFERENCE.md` — environment variables.
- `docs/FINAL_AUDIT_REPORT.md` — structured assessment.
