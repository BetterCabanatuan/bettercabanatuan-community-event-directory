<img src="assets/icon.svg" width="64" height="64" alt="">

# BetterCabanatuan Events (`events.bettercabanatuan.org`)

A Luma-inspired community events directory covering all **89 barangays of Cabanatuan City, Nueva Ecija**.

## Stack (Turborepo)

- **Monorepo Orchestration**: [Turborepo](https://turborepo.com/) (`turbo.json`) with cached builds, parallel typechecking, and shared workspace packages
- **Shared Contracts (`packages/shared`)**: `@bettercabanatuan/shared` TypeScript interfaces & constants shared by API and Web
- **Web (`apps/web`)**: [React Router v7](https://reactrouter.com/) + [`remix-flat-routes`](https://github.com/kiliman/remix-flat-routes) (by kiliman) + Tailwind CSS v4 + TanStack Query + TanStack Table + React Hook Form + Zod (`@hookform/resolvers`)
- **API (`apps/api`)**: [NestJS](https://nestjs.com/) + [Prisma ORM](https://www.prisma.io/) (SQLite locally, 1-line switch to PostgreSQL)
- **Barangay Photos (`apps/web/public/images/barangays/`)**: 89 real Creative Commons photographs fetched from Wikimedia Commons via [`scripts/fetch-barangay-images.mjs`](scripts/fetch-barangay-images.mjs)

## Quick Start

```bash
# 1. Install all workspace dependencies
npm install

# 2. Copy env templates and fill in local values as needed
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# 3. Generate Prisma client, push schema, and seed all 89 barangays + sample events
npm run db:setup

# 4. Run NestJS API (port 4000) and React Router v7 Web (port 5173) via Turborepo
npm run dev

# Typecheck, lint, test, and build the whole monorepo
npm run typecheck
npm run lint
npm test
npm run build
```

Open **http://localhost:5173** to browse the Luma-style timeline, **http://localhost:5173/barangays** to view all 89 barangays with photos, **http://localhost:5173/events/submit** to submit an event, **http://localhost:5173/admin** to moderate submissions, and **http://localhost:4000/api/barangays** for the NestJS JSON API.

Community submissions are saved as `PENDING` and stay off the public site until a moderator approves them.

## Route Structure (`remix-flat-routes` hybrid convention)

```text
apps/web/app/routes/
├── admin.tsx                 # /admin — moderation unlock + approve/reject/delete
└── _public+/
    ├── _layout.tsx           # Shared header & footer layout
    ├── _index.tsx            # / — Luma-style Civic Timeline + Barangay Switcher
    ├── barangays+/
    │   ├── _index.tsx        # /barangays — All 89 barangays photo directory
    │   └── $slug.tsx         # /barangays/:slug — Individual barangay hub
    └── events+/
        ├── $slug.tsx         # /events/:slug — Event detail + directions + .ics export
        └── submit.tsx        # /events/submit — Submit new event (POSTs to NestJS API)
```

## API Endpoints (`http://localhost:4000/api`)

- `GET /api/health`
- `GET /api/barangays?search=&urban=true|false`
- `GET /api/barangays/:slug`
- `GET /api/events?barangay=&category=&when=all|today|weekend|week&search=` — published events only
- `GET /api/events/:slug` — published events only
- `POST /api/events` — create a `PENDING` submission (Turnstile + rate limit)
- `POST /api/admin/session` — unlock moderation with `ADMIN_SECRET`
- `GET /api/admin/events?status=PENDING|PUBLISHED|REJECTED|all`
- `POST /api/admin/events/:id/approve`
- `POST /api/admin/events/:id/reject`
- `DELETE /api/admin/events/:id`

## Environment variables

See [`.env.example`](.env.example), [`apps/api/.env.example`](apps/api/.env.example), and [`apps/web/.env.example`](apps/web/.env.example).

| Variable | Where | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | API | Prisma connection string. Local default is SQLite. |
| `PORT` / `HOST` | API | Bind address. Production gateway uses `PORT` as the public port. |
| `CORS_ORIGIN` | API | Comma-separated allowed browser origins. |
| `ADMIN_SECRET` | API | Required admin unlock secret. `ADMIN_TOKEN` is accepted as an alias. Admin routes fail closed if unset. |
| `TURNSTILE_SECRET_KEY` | API | Cloudflare Turnstile secret. Optional in development/test; required in production. |
| `TURNSTILE_SITE_KEY` | API | Public Turnstile site key served at runtime by `GET /api/config`. |
| `VITE_TURNSTILE_SITE_KEY` | Web build | Optional build-time fallback for the submission form. |
| `TRUST_CLOUDFLARE` | Gateway / API | Set `true` only when traffic is behind Cloudflare so `CF-Connecting-IP` can be trusted. |
| `TRUST_PROXY_HOPS` | Gateway / API | Number of trusted proxy hops. The production gateway sets this to `1` for the API. |
| `VITE_API_BASE_URL` | Web build | Browser API base. Use `/api` behind the production gateway. |
| `API_BASE_URL` | Web SSR | Server-side API base used by React Router loaders. |
| `RATE_LIMIT_*` | API | Optional overrides for submission and admin-login limits. |

Local development and automated tests skip Turnstile when the keys are absent. Production refuses public submissions if `TURNSTILE_SECRET_KEY` is missing.

## Production

The combined production process builds both apps, applies Prisma migrations, and serves the site plus `/api` on one port. See [`DEPLOYMENT.md`](DEPLOYMENT.md) for Docker, Railway, Render, Cloudflare DNS/SSL, and the current `events.bettercabanatuan.org` HTTP 525 diagnosis.
