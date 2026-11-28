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

# 2. Generate Prisma client, push schema, and seed all 89 barangays + sample events
npm run db:setup

# 3. Run NestJS API (port 4000) and React Router v7 Web (port 5173) via Turborepo
npm run dev

# Run cached builds or typechecks across all apps and packages
npm run typecheck
npm run build
```

Open **http://localhost:5173** to browse the Luma-style timeline, **http://localhost:5173/barangays** to view all 89 barangays with photos, and **http://localhost:4000/api/barangays** for the NestJS JSON API.

## Route Structure (`remix-flat-routes` hybrid convention)

```text
apps/web/app/routes/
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
- `GET /api/barangays?search=&poblacion=true|false`
- `GET /api/barangays/:slug`
- `GET /api/events?barangay=&category=&when=all|today|weekend|week&search=`
- `GET /api/events/:slug`
- `POST /api/events`
