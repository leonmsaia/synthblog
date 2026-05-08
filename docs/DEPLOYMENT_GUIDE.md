# Synthblog — Deployment Guide

This guide reflects **commands and files present in the repository**. Resolve any **S3 disk `bucket` configuration** issue (see `docs/FINAL_AUDIT_REPORT.md` and `docs/TECHNICAL_MANUAL.md`) before relying on MinIO/S3 in Docker.

---

## Requirements

| Component | Version / constraint (from repo) |
|-----------|-------------------------------------|
| PHP | **^8.3** (`backend/composer.json`) |
| Node.js | **22** used in Docker (`docker-compose.yml` `frontend` service: `node:22-alpine`); README states **22+** for non-Docker |
| Composer | Required for Laravel |
| MySQL | **8.4** image in Compose |
| Redis | **7** (Alpine image in Compose) |
| MongoDB | **7** image in Compose |
| Docker / Compose | Recommended path per `README.md` |

---

## Environment Setup

### Root `.env` (Docker Compose)

Copy from repository root:

```bash
cp .env.example .env
```

This file drives **ports**, MySQL/Mongo/Redis/MinIO credentials, `APP_PUBLIC_*`, `FRONTEND_PUBLISH_PORT`, `CORS_ALLOWED_ORIGINS`, `AWS_BUCKET`, etc. Compose loads it automatically as `.env` next to `docker-compose.yml`.

### Backend `backend/.env`

The backend uses `backend/.env` for Laravel-specific values (`README.md` notes the container entrypoint may create it from `backend/.env.example`). **Compose overrides** many keys for `backend` and `queue` services via `environment:` in `docker-compose.yml`.

### Required environment variables (summary)

- **Laravel:** `APP_KEY` (generate via `php artisan key:generate` when not using a pre-built image flow that injects it).
- **MySQL:** `DB_*` matching your database (Compose sets these for containers).
- **Redis:** `REDIS_*` for cache, session, queue.
- **Queue:** `QUEUE_CONNECTION` — **`redis`** in Compose.
- **Storage:** `FILESYSTEM_DISK`, `AWS_*` for S3/MinIO when storing media on object storage.
- **MongoDB:** `MONGODB_URI` / `MONGODB_DATABASE` (optional for app boot; used for best-effort logging).

Full variable reference: **`docs/ENVIRONMENT_REFERENCE.md`**.

### Key URL variables (Next + Laravel)

| Variable | Role |
|----------|------|
| **`API_BASE_URL`** | Server-only base URL for Laravel API (includes `/api`). Used by Next SSR and Route Handlers when set. |
| **`NEXT_PUBLIC_API_BASE_URL`** | Public env; used when `API_BASE_URL` is unset (client or server per `getApiBaseUrl()`). |
| **`NEXT_PUBLIC_API_URL`** | Same intent as `NEXT_PUBLIC_API_BASE_URL`; third in priority order (`frontend/src/lib/api/config.ts`). |

**Docker default for frontend:** Compose sets:

```text
NEXT_PUBLIC_API_URL=${APP_PUBLIC_SCHEME:-http}://${APP_PUBLIC_HOST:-localhost}:${APP_PORT:-8080}/api
```

So the browser and server target the **Nginx** port (`8080` by default), **not** port 3000.

| Variable | Role |
|----------|------|
| **`AWS_URL`** | Public base URL for `Storage::disk('s3')->url()` — must be reachable by browsers for images. Compose default: `http(s)://host:MINIO_PORT/bucket` (path-style). |
| **`AWS_BUCKET`** | Bucket name; also passed to `minio-init` as `MINIO_BUCKET`. |
| **`QUEUE_CONNECTION`** | Laravel queue driver; **`redis`** in Compose for async jobs. |

---

## Docker Deployment

### Build

From repository root:

```bash
docker compose build
```

### Start

```bash
docker compose up -d
```

### Migrations

```bash
docker compose exec backend php artisan migrate
```

### Queue worker

Compose includes a **`queue`** service running:

```text
php artisan queue:work redis --sleep=3 --tries=3 --max-time=3600 -v
```

**Without a worker**, `GenerateMediaVariantsJob` does not run and image variants stay incomplete.

---

## Storage Setup

### MinIO bucket auto-creation

Service **`minio-init`** runs `docker/minio/ensure-bucket.sh`, which creates `MINIO_BUCKET` (defaulting to `AWS_BUCKET` / `synthblog`) if missing. `backend` and `queue` depend on `minio-init` completing successfully.

### Public URL configuration

- Set **`AWS_URL`** so generated object URLs match how users reach MinIO or S3 (scheme, host, port, path-style bucket).
- **`AWS_USE_PATH_STYLE_ENDPOINT`**: `"true"` in Compose (required for MinIO-style endpoints).

---

## Queue Setup

### Command

Production-style manual run (example):

```bash
php artisan queue:work redis --sleep=3 --tries=3
```

Compose already runs an equivalent for development.

### Why the worker matters

Post creation dispatches **`GenerateMediaVariantsJob`**. No worker ⇒ no thumbnails, blur, or `variants_generated` completion (except any manual or sync execution).

---

## Production Notes

### HTTPS

- Terminate TLS at the load balancer or reverse proxy; set **`APP_URL`** / **`APP_PUBLIC_*`** to `https` where applicable.
- README mentions **Cloudflare** as a common choice — not enforced in code.

### Nginx

- The included `docker/nginx/default.conf` is for **local** proxying (Next dev + PHP). Production often uses separate static/edge hosting for Next and an API host, or a unified ingress with different upstreams.

### Scaling

- **Stateless API** behind a load balancer is feasible; ensure **shared** Redis (cache, queue, sessions) and **shared** MySQL/Mongo/MinIO.
- **Horizon** or multiple `queue:work` processes are not defined in-repo — scale workers operationally.

---

## Common Errors

| Symptom | Likely cause (from codebase) |
|---------|-------------------------------|
| Next SSR cannot reach API | **`API_BASE_URL` / `NEXT_PUBLIC_API_*`** point to wrong host or port (e.g. Laravel `:8000` while user opens app on `:8080`). |
| `RuntimeException` about `AWS_BUCKET` / S3 on boot | **`config('filesystems.disks.s3.bucket')` unset** while `FILESYSTEM_DISK` or `POST_MEDIA_DISK` is `s3` — see audit report; **`AWS_BUCKET` env alone is insufficient** with current `config/filesystems.php`. |
| Missing bucket / 403 from MinIO | Bucket not created; **`minio-init`** failed or wrong credentials/`AWS_BUCKET`. |
| Images never get thumbnails | **`queue`** service not running or Redis unreachable; check **`GET /api/health/queue`**. |
| Rate limit errors | **60/min** (general API) or **5/min** (auth routes) per IP (`AppServiceProvider`). |

---

## Related documents

- `docs/TECHNICAL_MANUAL.md` — architecture and behavior.
- `docs/ENVIRONMENT_REFERENCE.md` — full variable list.
- `docs/FINAL_AUDIT_REPORT.md` — known blocking issues.
