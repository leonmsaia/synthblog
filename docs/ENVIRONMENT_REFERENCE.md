# Synthblog — Environment Variable Reference

Variables are documented **only where they appear** in `backend/.env.example`, `backend/config/*.php`, root `.env.example`, `docker-compose.yml`, or `frontend/src` (for Next).

---

## Backend Variables (Laravel)

Grouped by concern. **Required** means the application or a documented code path fails or degrades without a sensible value; **optional** has defaults in `config/` or is feature-specific.

### App

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `APP_NAME` | Application name | Optional | `Synthblog` |
| `APP_ENV` | Environment (`local`, `production`, …) | Optional | `local` |
| `APP_KEY` | Encryption / signing key | **Required** for normal Laravel operation | (base64 key from `key:generate`) |
| `APP_DEBUG` | Verbose errors | Optional | `true` / `false` |
| `APP_URL` | Canonical public URL (filesystem URLs, links) | Recommended | `http://localhost:8080` |
| `TRUSTED_PROXIES` | Comma-separated IPs/CIDRs or `*` for proxy trust (`bootstrap/app.php`) | Optional (empty = trust all, same as `*`) | `10.0.0.0/8` |
| `APP_LOCALE`, `APP_FALLBACK_LOCALE`, `APP_FAKER_LOCALE` | Localization | Optional | `en` |
| `APP_MAINTENANCE_DRIVER` | Maintenance mode driver | Optional | `file` |
| `BCRYPT_ROUNDS` | Password hashing cost | Optional | `12` |
| `VITE_APP_NAME` | Vite / frontend build label | Optional | `${APP_NAME}` |

### Logging

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `LOG_CHANNEL`, `LOG_STACK`, `LOG_DEPRECATIONS_CHANNEL`, `LOG_LEVEL` | Logging | Optional | `stack`, `debug` |

### Database (MySQL — operational)

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `DB_CONNECTION` | Default connection name | Optional (defaults in `config/database.php`) | `mysql` |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | MySQL credentials | **Required** for MySQL usage | `127.0.0.1`, `3306`, … |
| `DB_URL`, `DB_SOCKET`, `DB_CHARSET`, `DB_COLLATION`, `MYSQL_ATTR_SSL_CA` | Advanced / SSL | Optional | — |

### Posts and daily limits

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `DEFAULT_MAX_POSTS_PER_DAY` | Fallback daily cap | Optional | `1` |
| `FREE_MAX_POSTS_PER_DAY`, `GOLD_MAX_POSTS_PER_DAY` | Per-plan caps (`DailyPostLimitService`) | Optional | `1`, `10` |
| `POST_DAILY_LOCK_TTL`, `POST_DAILY_LOCK_WAIT` | Cache lock seconds / wait (`CreateDailyPostAction`) | Optional | `15`, `5` |
| `POST_MEDIA_DISK` | Override disk for post media (`config/posts.php`) | Optional | unset → uses `FILESYSTEM_DISK` |
| `POST_IMAGE_MAX_KB` | Max upload size (KB) | Optional | `5120` |
| `POST_IMAGE_QUALITY_*`, `POST_IMAGE_THUMB_*`, `POST_IMAGE_MEDIUM_MAX_WIDTH` | Variant tuning | Optional | see `backend/.env.example` |
| `POST_IMAGE_TARGET_THUMB_BYTES`, `POST_IMAGE_TARGET_MEDIUM_BYTES` | JPEG size targets | Optional | `30720`, `307200` |
| `POST_IMAGE_BLUR_MAX_WIDTH`, `POST_IMAGE_BLUR_AMOUNT`, `POST_IMAGE_BLUR_JPEG_QUALITY` | Blur placeholder | Optional | `24`, `14`, `42` |

### Feed cache

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `FEED_CACHE_TTL` | Seconds to cache each feed page key; `0` disables (`BuildAuthenticatedFeedAction`, `FeedCache`) | Optional | `45` |
| `FEED_CACHE_STORE` | Cache store name for feed keys and epoch | Optional | `redis` |

### Queue

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `QUEUE_CONNECTION` | Default queue driver (`config/queue.php`) | **Required** (asserted in `AppServiceProvider` when not testing) | `redis` |

### Cache

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `CACHE_STORE` | Default cache store (`config/cache.php`) | Optional | `redis` |

### Session

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `SESSION_DRIVER`, `SESSION_LIFETIME`, `SESSION_ENCRYPT`, `SESSION_PATH`, `SESSION_DOMAIN` | Session | Optional | `redis`, `120` |

### Broadcast / mail

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `BROADCAST_CONNECTION` | Broadcast driver | Optional | `log` |
| `MAIL_*` | SMTP / Mailpit | Optional for API-only; needed for mail | see `backend/.env.example` |

### Redis

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `REDIS_CLIENT` | PHP client | Optional | `phpredis` |
| `REDIS_HOST`, `REDIS_PASSWORD`, `REDIS_PORT`, `REDIS_URL`, `REDIS_DB`, `REDIS_CACHE_DB`, `REDIS_PREFIX`, … | Redis connections | **Required** when using Redis for cache/session/queue | see `config/database.php` |

### Storage (S3 / MinIO)

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `FILESYSTEM_DISK` | Default Laravel disk (`config/filesystems.php`) | **Required** (asserted non-empty in `AppServiceProvider`) | `s3` |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION` | S3 client credentials | **Required** for S3 driver operations | MinIO user / region |
| `AWS_BUCKET` | Bucket name | **Required** when using `s3` disk per `AppServiceProvider` — must map into `config('filesystems.disks.s3.bucket')` (see technical manual / audit) | `synthblog` |
| `AWS_URL` | Public base URL for `Storage::url()` | Optional; empty becomes `null` in config (`config/filesystems.php`) | `http://localhost:9000/synthblog` |
| `AWS_ENDPOINT` | API endpoint (MinIO internal URL in Docker) | Required for MinIO | `http://minio:9000` |
| `AWS_USE_PATH_STYLE_ENDPOINT` | Path-style addressing | Typically `true` for MinIO | `true` |

### CORS

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `CORS_ALLOWED_ORIGINS` | Comma-separated origins or `*` (`config/cors.php`) | Optional | `*` (dev only) |

### MongoDB

| Variable | Purpose | Required | Example |
|----------|---------|----------|---------|
| `MONGODB_URI` | DSN for `mongodb` connection (`config/database.php`) | Optional if host/port used | `mongodb://127.0.0.1:27017` |
| `MONGODB_HOST`, `MONGODB_PORT` | Used when building DSN if URI empty | Optional | `127.0.0.1`, `27017` |
| `MONGODB_DATABASE` | Database name | Optional | `synthblog_history` |
| `MONGODB_USERNAME`, `MONGODB_PASSWORD` | Auth | Optional | — |
| `MONGODB_APPNAME` | Client app name option | Optional | `${APP_NAME}` |

---

## Frontend Variables (Next.js)

Only these are read in `frontend/src` for API or cookies (besides `NODE_ENV`):

| Variable | Purpose | Server vs client |
|----------|---------|------------------|
| `API_BASE_URL` | Laravel API base including `/api` | **Server only** (`typeof window === "undefined"` branch in `getApiBaseUrl()`) |
| `NEXT_PUBLIC_API_BASE_URL` | Same semantic as public API base | Available everywhere; used if `API_BASE_URL` unset |
| `NEXT_PUBLIC_API_URL` | Same semantic; third fallback | Available everywhere |
| `NODE_ENV` | Production cookie `Secure` flag on auth routes | Set by Next/Node |

### Priority order (`frontend/src/lib/api/config.ts`)

1. `API_BASE_URL` (server-only)
2. `NEXT_PUBLIC_API_BASE_URL`
3. `NEXT_PUBLIC_API_URL`
4. Literal fallback `http://127.0.0.1:8000/api`

Trailing slashes on the chosen value are removed.

### Docker Compose default

The `frontend` service sets **`NEXT_PUBLIC_API_URL`** only (not `API_BASE_URL` / `NEXT_PUBLIC_API_BASE_URL`), built from `APP_PUBLIC_SCHEME`, `APP_PUBLIC_HOST`, and `APP_PORT` so the browser targets Nginx (`:8080` by default).

---

## Docker Variables (root `.env` + `docker-compose.yml`)

These are **not** Laravel env vars by themselves; Compose substitutes them into service `environment:` blocks.

### URL / ports

| Variable | Propagation |
|----------|-------------|
| `APP_PUBLIC_SCHEME`, `APP_PUBLIC_HOST`, `APP_PORT` | `APP_URL` on `backend` / `queue`; `NEXT_PUBLIC_API_URL` on `frontend`; default `AWS_URL` fragment |
| `FRONTEND_PUBLISH_PORT` | Host port mapping for Next dev server |

### MySQL

| Variable | Propagation |
|----------|-------------|
| `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `MYSQL_PORT` | `mysql` service + `DB_*` on `backend` / `queue` |

### MongoDB

| Variable | Propagation |
|----------|-------------|
| `MONGODB_DATABASE`, `MONGODB_PORT` | `mongodb` service; `MONGODB_DATABASE` aligns with init |

### Redis

| Variable | Propagation |
|----------|-------------|
| `REDIS_PORT` | Host port for `redis` |

### MinIO

| Variable | Propagation |
|----------|-------------|
| `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD` | `minio`, `minio-init`, `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` on Laravel services |
| `MINIO_PORT`, `MINIO_CONSOLE_PORT` | Published ports |
| `AWS_BUCKET`, `AWS_DEFAULT_REGION` | Bucket name for init and Laravel |
| `AWS_URL` | Optional override for public object URLs |

### Mailpit

| Variable | Propagation |
|----------|-------------|
| `MAILPIT_SMTP_PORT`, `MAILPIT_UI_PORT` | Published ports |

### CORS / trust

| Variable | Propagation |
|----------|-------------|
| `CORS_ALLOWED_ORIGINS` | `backend` environment |
| `TRUSTED_PROXIES` | `backend` / `queue` |

### Project

| Variable | Propagation |
|----------|-------------|
| `COMPOSE_PROJECT_NAME` | Optional Docker project name (commented in `.env.example`) |

---

## Important Notes

### Production — must set deliberately

- **`APP_KEY`**, **`APP_URL`** / public URL alignment, **database credentials**, **Redis**, **`QUEUE_CONNECTION`**, **S3 credentials and bucket mapping**, **`AWS_URL`** reachable by browsers.
- **Narrow `CORS_ALLOWED_ORIGINS`** — wildcard is only appropriate for local development (`config/cors.php` reads this).
- **`APP_DEBUG=false`** in production.

### Fallback behavior

- **`getApiBaseUrl()`** falls back to `http://127.0.0.1:8000/api` if no Next env is set — wrong for Docker-on-8080 unless overridden.
- **`FEED_CACHE_TTL=0`** disables feed response caching; epoch bump still short-circuits when TTL ≤ 0 (`FeedCache::bump`).
- **MongoDB** writes on post create are wrapped in try/catch — failure does not roll back MySQL.

### Common misconfigurations

- **API URL mismatch**: Next defaulting to `127.0.0.1:8000` while the stack uses Nginx on **`APP_PORT`**.
- **Missing queue worker**: jobs never run — not an env typo but a deployment omission.
- **`AWS_BUCKET` without `config('filesystems.disks.s3.bucket')`**: boot assertion fails when using the `s3` disk (see `docs/FINAL_AUDIT_REPORT.md`).

---

## Related documents

- `docs/TECHNICAL_MANUAL.md` — how variables affect behavior.
- `docs/DEPLOYMENT_GUIDE.md` — Docker and operations.
