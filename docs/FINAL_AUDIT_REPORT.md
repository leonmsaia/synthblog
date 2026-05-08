# Synthblog — Final Audit Report

**Scope:** Laravel API (`backend/`), Next.js frontend (`frontend/`), Docker Compose (`docker-compose.yml`, `docker/`), configuration and runtime behavior as present in the repository.  
**Method:** Static review of routes, middleware, domain actions, jobs, frontend BFF routes, and execution checks where applicable.

---

## Executive Summary

The codebase implements a **clear separation** between a Laravel JSON API, a Next.js App Router UI with a **BFF cookie layer**, **Redis-backed** caching and throttling, **MySQL** for operational data, **MongoDB** for optional logging, and an **S3-compatible** media pipeline with **async variant generation**. The design is internally consistent.

A **blocking configuration defect** affects the S3 disk: the application’s `config/filesystems.php` omits the `bucket` key on the `s3` disk while `AppServiceProvider` requires `config('filesystems.disks.s3.bucket')` when using the `s3` disk. With Docker Compose setting `FILESYSTEM_DISK=s3`, **Laravel fails during service provider boot** unless this is resolved. Environment variable `AWS_BUCKET` alone does not satisfy the assertion.

---

## Architecture Evaluation

**Strengths**

- **BFF** pattern correctly isolates tokens in **httpOnly** cookies for browser flows (`frontend/src/app/api/auth/*/route.ts`).
- **Media pipeline** separates original upload from CPU-heavy work (`GenerateMediaVariantsJob`, `ShouldQueueAfterCommit`).
- **Feed invalidation** uses a **global epoch** key to avoid tag-based cache dependencies (`FeedCache`, `BuildAuthenticatedFeedAction`).
- **Nginx** in development cleanly splits Next and Laravel (`docker/nginx/default.conf`).

**Risks**

- **Tight coupling** to a running queue worker for acceptable UX (thumbnails/blur).
- **Dual database** complexity with only partial Mongo utilization.

---

## Backend Assessment

**Strengths**

- Domain-oriented layout (`app/Domains/*`) with thin controllers.
- **Policies** registered for post, comment, guestbook.
- **Daily post limits** with distributed lock and row-level counter (`CreateDailyPostAction`, `PostDailyLimit`).
- **Queue health** endpoint `GET /api/health/queue` (`QueueHealthController`) introspects the configured driver.

**Gaps**

- **Critical:** S3 `bucket` not exposed in `config/filesystems.php` while boot-time validation expects it (see Critical Issues).
- **MongoDB** collections beyond `PostSnapshot` / `ActivityLog` are **unused** by actions.
- **Guestbook CAPTCHA** is explicitly null (`NullGuestbookCaptcha`).

---

## Frontend Assessment

**Strengths**

- **App Router** with server-side data fetching and explicit auth redirects (e.g. `/feed`).
- Centralized API URL resolution with documented precedence (`frontend/src/lib/api/config.ts`).
- Image URL selection avoids mixing dimensions across variants (`post-images.ts`).

**Gaps**

- Reliance on correct **server-side** env (`API_BASE_URL` / `NEXT_PUBLIC_*`) — misconfiguration surfaces as SSR fetch failures (operational, not a code defect).

---

## Media Pipeline Assessment

**Strengths**

- Original preservation; variants as JPEG; idempotent backfill; unique job per asset.
- **PostResource** exposes URLs, blur placeholder, variant flags, and dimensions.

**Gaps**

- **Operational:** Without `queue:work`, users see pending/failed variant states indefinitely.
- **Imagick vs GD** selection is automatic; environments differ in image quality/behavior.

---

## API Consistency

- **Public vs authenticated** split matches `routes/api.php` (e.g. `/feed` only under `auth:sanctum`).
- **Pagination** uses Laravel defaults; `per_page` capped at **50** in `ExploreController` and `PostController` private helpers.
- **JSON** error shape follows Laravel conventions; custom `DailyPostLimitExceededException` maps to structured JSON in `bootstrap/app.php`.

**Inconsistency**

- Some responses wrap data (`auth` returns `data.user` / `data.token`); others return resources directly — clients must use the existing `unwrapData` / `parsePaginated` helpers.

---

## Performance Evaluation

- **Feed caching** reduces repeated expensive joins when TTL > 0 and Redis store configured.
- **N+1** mitigation: feed query uses `with()` for user, subscriptions, media (`BuildAuthenticatedFeedAction`).
- **Rate limiting** uses Redis for API group — appropriate for multi-instance edge.

**Limits**

- No CDN or image resizing at edge is defined in code — only pre-generated variants.

---

## Security Evaluation

- **Sanctum** bearer tokens; logout revokes current token.
- **httpOnly** cookie for BFF (reduces XSS token theft vs localStorage for that path).
- **CORS** `supports_credentials` is **false** — cross-origin cookie API access is not the intended browser integration model.
- **Rate limits** on auth endpoints reduce brute force surface.
- **`TRUSTED_PROXIES`** configurable for correct HTTPS/client IP behind proxies (`bootstrap/app.php`).

**Gaps**

- Default `CORS_ALLOWED_ORIGINS=*` in templates — acceptable only for local dev; production must narrow origins.
- **No CAPTCHA** on guestbook (bound null implementation).

---

## Infrastructure Readiness

- **Docker Compose** provides MySQL, MongoDB, Redis, MinIO, Mailpit, Nginx, dedicated **queue** service, and **minio-init** bucket creation.
- **PHP-FPM** Dockerfile targets production and development stages (`backend/Dockerfile`).

**Blocker**

- Backend **does not boot** with `FILESYSTEM_DISK=s3` as currently configured (see below).

---

## Critical Issues

| Issue | Evidence |
|--------|----------|
| **S3 disk missing `bucket` in config while boot assertion requires it** | `config/filesystems.php` `s3` array has no `bucket` key. `AppServiceProvider::assertCriticalConfigPresent()` requires `config('filesystems.disks.s3.bucket')` when using s3. `AWS_BUCKET` in env does not set that config key. **Result:** `RuntimeException` on boot when `FILESYSTEM_DISK=s3` (matches `docker-compose.yml` `backend` / `queue` services). |

---

## High Priority Improvements

1. **Add** `'bucket' => env('AWS_BUCKET')` (or equivalent) to `config/filesystems.php` under `disks.s3` so Laravel’s S3 driver and `AppServiceProvider` agree with Docker and `.env` examples.
2. **Document and enforce** production `CORS_ALLOWED_ORIGINS` (non-wildcard).
3. **Decide** whether unused Mongo models should be removed or wired to features to reduce maintenance noise.
4. **Runbook**: always deploy **queue workers** with the API when `QUEUE_CONNECTION` is not `sync`.

---

## Minor Improvements

- Align all API responses to a single envelope (optional; would simplify clients).
- Add `engines` in `frontend/package.json` to pin Node expectation (Compose uses `node:22-alpine`).
- Consider exposing health checks for Mongo optional connectivity (currently only queue health is explicit).

---

## Final Score (0–10)

**5 / 10**

**Reasoning:** Architecture, domain layout, BFF, and media job design are **solid** and production-appropriate. The **boot-time failure** when using the documented S3/MinIO stack is a **hard blocker** for the default Docker path until the filesystem config maps `AWS_BUCKET` into `disks.s3.bucket`. Secondary concerns (unused Mongo models, null CAPTCHA, CORS defaults) reduce confidence but are secondary to the configuration defect.

---

## Final Verdict

**Not ready** for production **with the repository’s default S3-on-Docker configuration** until the S3 disk `bucket` configuration is fixed and verified (`php artisan` / container boot with `FILESYSTEM_DISK=s3`).

After that correction, and with **restricted CORS**, **HTTPS**, **queue workers**, and **secrets management** in place, the stack moves toward **“Ready with caveats”** (guestbook CAPTCHA still absent; Mongo partially unused).

---

## Cross-references

- Technical detail: `docs/TECHNICAL_MANUAL.md`
- Operations: `docs/DEPLOYMENT_GUIDE.md`
- Variables: `docs/ENVIRONMENT_REFERENCE.md`
