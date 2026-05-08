Domain-oriented layout (Fotolog-classic style)
==============================================

Each top-level folder is a bounded context. Use the subfolders for:
Models, Actions (single-purpose operations), Services (orchestration), Form Requests,
API Resources, Policies.

Suggested mapping (implement gradually; overlap is fine):
- Auth            — sessions, tokens, login/register.
- Users           — accounts, credentials, roles, Gold / subscription flags at account level.
- Profiles        — public profile page data (bio, slug, visibility) distinct from auth user.
- Posts           — daily photo posts, captions, dating, visibility.
- Comments        — threaded discussion on posts.
- Guestbook       — profile wall / guestbook entries (Fotolog-style).
- Social          — favorites, follows, blocks, friend lists.
- Feed            — home / discovery timelines built from posts + social graph.
- Media           — uploads, variants, storage keys (S3/MinIO), CDN-facing metadata.
- Moderation      — reports, admin actions, content takedowns.
- Subscriptions   — billing, Gold entitlements, provider webhooks.
- Analytics       — aggregates, counters, read models for dashboards.

Namespaces: App\Domains\{Domain}\... (PSR-4 via existing App\ => app/ mapping).
