# Synthblog

Aplicación tipo **Fotolog** moderna: una foto protagonista por día, interacción social mínima, perfiles centrados e identidad visual retro, con infraestructura actual (API Laravel, frontend Next.js, colas, caché y almacenamiento de objetos).

---

## Tabla de contenidos

1. [Inicio rápido (Docker)](#inicio-rápido-docker)
2. [Requisitos](#requisitos)
3. [Estructura del repositorio](#estructura-del-repositorio)
4. [Desarrollo sin Docker (opcional)](#desarrollo-sin-docker-opcional)
5. [Visión general](#visión-general)
6. [Arquitectura](#arquitectura)
7. [Stack tecnológico](#stack-tecnológico)
8. [Componentes del sistema](#componentes-del-sistema)
9. [Backend (Laravel)](#backend-laravel)
10. [Frontend (Next.js)](#frontend-nextjs)
11. [Pipeline de medios](#pipeline-de-medios)
12. [Procesamiento asíncrono (colas y jobs)](#procesamiento-asíncrono-colas-y-jobs)
13. [Diseño de la API](#diseño-de-la-api)
14. [Modelo de datos](#modelo-de-datos)
15. [Estrategia de caché](#estrategia-de-caché)
16. [Seguridad](#seguridad)
17. [Límites de peticiones (rate limiting)](#límites-de-peticiones-rate-limiting)
18. [Uso de MongoDB](#uso-de-mongodb)
19. [UX y producto](#ux-y-producto)
20. [Variables de entorno](#variables-de-entorno)
21. [Docker (detalle)](#docker-detalle)
22. [Despliegue en producción](#despliegue-en-producción)
23. [Observabilidad y mantenimiento](#observabilidad-y-mantenimiento)
24. [Limitaciones conocidas](#limitaciones-conocidas)
25. [Mejoras futuras](#mejoras-futuras)

---

## Inicio rápido (Docker)

Desde la raíz del repositorio:

```bash
cp .env.example .env
docker compose build
docker compose up -d
docker compose exec backend php artisan migrate
```

El archivo **`.env` en la raíz** controla puertos, credenciales de MySQL/MinIO, URL pública (`APP_PUBLIC_*`, `APP_PORT`), `FRONTEND_PUBLISH_PORT`, `CORS_ALLOWED_ORIGINS`, etc. (plantilla: `.env.example`). El repositorio puede incluir un `.env` de ejemplo local; si no existe, créalo con el `cp` anterior.

**`backend/.env`:** el entrypoint del contenedor puede generarlo desde `backend/.env.example` (p. ej. para `APP_KEY` y ajustes de negocio que Compose no define). Las variables de infraestructura en contenedor las sobrescribe `docker-compose.yml`.

**URLs habituales (valores por defecto)**

| Servicio | URL |
|----------|-----|
| Aplicación (Next + API vía Nginx) | http://localhost:8080 |
| Next.js directo (HMR) | http://localhost:3000 |
| Mailpit (correo de prueba) | http://localhost:8025 |
| Consola MinIO | http://localhost:9001 |

**Puertos útiles**

- API bajo el mismo host que la app: `http://localhost:8080/api`
- Salud Laravel: `GET http://localhost:8080/up`
- MySQL expuesto en `33060` → `localhost:33060` (mapeo a 3306 en el contenedor)
- Redis `6379`, MongoDB `27017`, MinIO API `9000` (según variables en `docker-compose.yml`)

**Colas:** el stack incluye un servicio `queue` que ejecuta `php artisan queue:work`. Sin él, los jobs (por ejemplo variantes de imagen) no se procesan.

---

## Requisitos

- **Docker** y **Docker Compose** (recomendado para desarrollo)
- O bien, localmente: **PHP 8.3+**, **Composer**, **Node.js 22+**, **MySQL 8**, **Redis 7**, **MongoDB 7**, **MinIO** (o S3), y Nginx o equivalente si quieres reproducir el proxy

---

## Estructura del repositorio

```text
synthblog/
├── backend/          # Laravel 13 — API, jobs, dominios
├── frontend/         # Next.js 16 (App Router) + BFF
├── docker/           # Nginx, MySQL, Redis, MongoDB (init)
├── docker-compose.yml
└── README.md
```

---

## Desarrollo sin Docker (opcional)

1. Backend: en `backend/`, `composer install`, copiar `.env.example` a `.env`, `php artisan key:generate`, configurar DB, Redis, MongoDB, S3/MinIO y correo según `.env.example`.
2. Frontend: en `frontend/`, `npm install`; define `NEXT_PUBLIC_API_URL` apuntando a tu API (por ejemplo `http://localhost:8000/api` si sirves Laravel en ese puerto).
3. Ejecuta migraciones, un worker de cola (`php artisan queue:work redis`) y los procesos que uses para Laravel y Next según tu entorno.

---

## Visión general

El sistema recrea la experiencia **Fotolog** clásica:

- Una foto principal por día (según plan)
- Interacción social reducida
- Perfil como eje de la navegación
- Estética retro acotada

A la vez incorpora:

- Infraestructura y despliegue actuales
- Tratamiento de medios escalable (objeto + variantes en cola)
- Separación clara API / cliente
- Patrón BFF en Next para cookies httpOnly y proxys de autenticación

---

## Arquitectura

```text
[ Next.js (frontend + BFF) ]
            ↓
[ Laravel API (backend) ]
            ↓
 ┌───────────────┐
 │   MySQL       │  → datos operativos
 └───────────────┘
            +
 ┌───────────────┐
 │  MongoDB      │  → snapshots / histórico / analítica no crítica
 └───────────────┘
            +
 ┌───────────────┐
 │   Redis       │  → caché, colas, rate limit
 └───────────────┘
            +
 ┌───────────────┐
 │   MinIO / S3  │  → almacenamiento de medios
 └───────────────┘
```

En desarrollo con Docker, **Nginx** en el puerto `8080` enruta `/` y assets al contenedor **frontend** (Next en modo dev) y `/api` (y `/up`) al **backend** (PHP-FPM).

---

## Stack tecnológico

**Backend**

- Laravel 13 (PHP 8.3+)
- Laravel Sanctum (autenticación)
- Redis (caché + cola)
- MySQL (base principal)
- MongoDB (almacén documental vía `mongodb/laravel-mongodb`)
- Intervention Image (variantes)

**Frontend**

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- Patrón BFF (rutas API en Next que proxean al backend)

**Infraestructura (local)**

- Docker Compose
- Nginx (proxy)
- MinIO (S3 compatible)
- Mailpit (SMTP + UI de correo)

---

## Componentes del sistema

**Dominios principales**

- Autenticación
- Usuarios y perfiles
- Publicaciones (posts)
- Comentarios y libro de visitas (guestbook)
- Social (seguimientos, favoritos)
- Feed y exploración
- Medios
- Suscripciones (p. ej. Gold)
- Analítica en MongoDB (donde aplique)

---

## Backend (Laravel)

**Estructura orientativa**

```text
app/
├── Domains/
├── Models/
├── Http/
│   ├── Controllers/
│   ├── Resources/
│   └── Requests/
├── Jobs/
└── Services/
```

**Patrones**

- Controladores delgados
- Organización por dominios
- Acciones / servicios para reglas de negocio
- API Resources para las respuestas JSON
- Policies para autorización

---

## Frontend (Next.js)

**Estructura orientativa**

```text
app/
├── [username]/
├── feed/
├── explore/
├── settings/
└── api/          # rutas BFF
```

**Principios**

- Renderizado priorizando el servidor
- BFF para aislar tokens y cookies respecto al navegador
- UI retro con restricciones de diseño
- Estado en cliente reducido al necesario

---

## Pipeline de medios

**Flujo de subida**

```text
Usuario sube imagen
    ↓
storePostOriginalOnly() (u original + transacción)
    ↓
Job encolado tras commit
    ↓
GenerateMediaVariantsJob
```

**Variantes generadas**

| Variante | Descripción |
|----------|-------------|
| `original` | Fichero original (formato preservado) |
| `thumb` | JPEG 100×75 (dimensiones configurables vía env) |
| `medium` | JPEG ancho máx. 640 px (configurable) |

**Metadatos típicos**

- `width`, `height`, `aspect_ratio`, `orientation`
- `blur_data_url` (base64)
- Banderas `variants_generated` / `variants_failed`

---

## Procesamiento asíncrono (colas y jobs)

**Job: `GenerateMediaVariantsJob`**

- Encolado tras commit cuando aplica (`ShouldQueueAfterCommit`)
- Puede usar `ShouldBeUnique` / idempotencia según implementación
- Reintentos seguros ante fallos transitorios

**Comportamiento:** leer original → generar variantes → persistir metadatos y rutas → actualizar flags en BD.

---

## Diseño de la API

**Autenticación**

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

**Posts**

- `POST /api/posts`
- `GET /api/posts/{id}`
- `DELETE /api/posts/{id}`

**Perfil**

- `GET /api/profiles/{username}`
- `PATCH /api/profile`

**Social**

- `POST /api/users/{username}/follow`
- `DELETE /api/users/{username}/follow`

**Feed y explorar**

- `GET /api/feed`
- `GET /api/explore/latest`
- `GET /api/explore/popular`

La lista exacta puede ampliarse en el código; conviene contrastar con las rutas en `backend/routes/`.

---

## Modelo de datos

**Tablas principales (orientativo)**

- `users`, `profiles`, `posts`, `comments`, `guestbook_entries`
- `follows`, `favorites`, `media_assets`, `subscriptions`, `post_daily_limits`

**`media_assets` (campos típicos)**

- `id`, `post_id`, `variant`, `path`, `mime_type`
- `width`, `height`, `aspect_ratio`, `orientation`
- `metadata` (JSON)

---

## Estrategia de caché

**Feed**

- Clave tipo: `feed:{epoch}:{userId}:{page}:{perPage}`
- Invalidación al crear posts y al seguir / dejar de seguir (según implementación)

**TTL del feed:** variable `FEED_CACHE_TTL` (segundos); `0` puede desactivar la caché en entornos de prueba.

---

## Seguridad

- Tokens Sanctum; cookies httpOnly vía BFF cuando corresponda
- Validación con Form Requests
- Validación estricta de MIME en imágenes
- CORS configurable (`CORS_ALLOWED_ORIGINS` en `.env`)

---

## Límites de peticiones (rate limiting)

Configuración típica con Redis como respaldo del limitador (p. ej. `throttleApi` con store Redis).

| Tipo de ruta | Límite orientativo |
|--------------|-------------------|
| API general | 60/min |
| Rutas de auth | 5/min |

Los valores reales están en el bootstrap / rutas de Laravel.

---

## Uso de MongoDB

- Datos no críticos para la transacción principal: analítica, snapshots, histórico
- Escrituras *best-effort*; no bloquear el flujo principal si Mongo falla
- Conexión separada de la BD relacional por defecto

---

## UX y producto

- **1 post/día** en plan gratuito; más publicaciones diarias con plan Gold (límites vía env: `DEFAULT_MAX_POSTS_PER_DAY`, `GOLD_MAX_POSTS_PER_DAY`, etc.)
- Perfil como centro de la experiencia
- Feed minimalista
- Guestbook, comentarios, favoritos, seguidores
- “Foto del día” como concepto central

---

## Variables de entorno

- **Raíz (`/.env`):** solo lo que interpola Docker Compose (ver `.env.example` en la raíz).
- **Backend (`/backend/.env`):** plantilla y comentarios en `backend/.env.example`; opciones de aplicación (posts/día, calidad de imagen, `FEED_CACHE_TTL`, etc.).

Algunas claves de Laravel (el contenedor puede inyectar otras vía Compose):

| Variable | Rol |
|----------|-----|
| `FILESYSTEM_DISK` | Disco de ficheros (`s3` con MinIO/AWS) |
| `QUEUE_CONNECTION` | Debe ser `redis` en producción con colas |
| `FEED_CACHE_TTL` | Segundos de caché del feed (p. ej. `45`) |
| `FEED_CACHE_STORE` | Store de caché del feed |
| `POST_IMAGE_MAX_KB` | Tamaño máximo de subida (KB) |
| `POST_MEDIA_DISK` | Disco específico para posts (opcional) |
| `AWS_*` / endpoint | MinIO local o S3 en producción |
| `MONGODB_URI`, `MONGODB_DATABASE` | Conexión MongoDB |

**Frontend:** en Docker, `NEXT_PUBLIC_API_URL` apunta a `http://localhost:8080/api` (sustituye `8080` si cambias `APP_PORT`).

---

## Docker (detalle)

**Servicios** (`docker-compose.yml`)

| Servicio | Función |
|----------|---------|
| `nginx` | Proxy :80 → Next + Laravel |
| `backend` | PHP-FPM + Laravel |
| `frontend` | Node 22, `npm run dev` |
| `queue` | Worker `queue:work redis` |
| `mysql` | MySQL 8.4 |
| `mongodb` | MongoDB 7 |
| `redis` | Redis 7 |
| `minio` | API S3 + consola |
| `mailpit` | SMTP + interfaz web |

**Comandos útiles**

```bash
docker compose build
docker compose up -d
docker compose exec backend php artisan migrate
docker compose logs -f queue
docker compose down
```

---

## Despliegue en producción

- PHP 8.3+, extensiones requeridas por Laravel e imágenes (p. ej. GD o Imagick según configuración)
- Redis activo para caché, sesiones y colas
- Uno o más workers: `php artisan queue:work` (supervisor/systemd)
- Disco `public` / enlaces de storage y bucket S3 configurados
- HTTPS, dominios correctos en `APP_URL` y CORS
- Opcional: CDN delante de medios estáticos y del frontend

---

## Observabilidad y mantenimiento

- Logs de Laravel (`storage/logs`)
- Fallos de cola y jobs de medios
- Comandos Artisan de utilidad (si existen en el proyecto), por ejemplo:
  - `php artisan media:cleanup-orphans`
  - `php artisan media:generate-variants`

Revisa `php artisan list` filtrando por `media` para ver los disponibles en tu revisión.

---

## Limitaciones conocidas

- Las variantes de imagen no son instantáneas (dependen de la cola)
- MongoDB puede estar poco explotado según fase del proyecto
- Lógica de exploración / trending básica
- Sin CDN por defecto en local

---

## Mejoras futuras

- Pipeline de subida aún más asíncrono
- Exploración y tendencias más ricas
- Avatares subidos por usuario
- Notificaciones
- Moderación
- Integración CDN

---

## Nota final

Con entorno bien configurado, workers activos y almacenamiento de objetos operativo, el proyecto está pensado para ser **mantenible**, **escalable** en medios y tráfico moderado, y **fiel en espíritu** a la experiencia Fotolog, sin dejar de usar prácticas actuales de API y despliegue.
