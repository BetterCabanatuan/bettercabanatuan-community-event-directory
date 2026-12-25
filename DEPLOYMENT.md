# Deploying BetterCabanatuan Events

Target host: **https://events.bettercabanatuan.org**

This repository currently has no live origin for that hostname. The app is a NestJS API plus a React Router SSR web app, so it needs a Node host (Docker, Railway, Render, Fly, or a VPS). A static Vercel/Netlify deploy is not enough.

## Current `events.bettercabanatuan.org` diagnosis (25 Dec 2026)

Checked from a real browser and from public DNS:

| Check | Result |
| --- | --- |
| Nameservers | Cloudflare (`melnicoff.ns.cloudflare.com`, `susan.ns.cloudflare.com`) |
| Public A records | `104.21.75.204`, `172.67.181.248` (Cloudflare proxy) |
| Public AAAA records | `2606:4700:3033::ac43:b5f8`, `2606:4700:3035::6815:4bcc` |
| Edge TLS | Valid certificate for `bettercabanatuan.org` and `*.bettercabanatuan.org` (Google Trust Services WE1) |
| `https://events.bettercabanatuan.org` | **HTTP 525 SSL handshake failed**. Cloudflare is working; the origin TLS handshake is not. Ray ID example: `a6f75247ae8b192e` |
| `http://events.bettercabanatuan.org` | **301 to `http://bettercabanatuan.org`**, which then lands on the parent portal |
| `https://bettercabanatuan.org` | Loads normally |

HTTP 525 means Cloudflare accepted the visitor, then failed to complete TLS with whatever origin is currently configured for the `events` hostname. Typical causes:

1. The origin has no HTTPS listener, or port 443 is closed.
2. The origin certificate is missing, expired, or does not match the hostname Cloudflare sends via SNI.
3. Cloudflare SSL mode is **Full** or **Full (strict)** while the origin only speaks HTTP.
4. The DNS record points at a host that is not actually running this app.

The HTTP redirect to the parent domain also means visitors who type `http://events...` never reach the events app.

### Exact go-live steps for Joshua

1. **Deploy this app** to a host that can run Node and keep a persistent disk (SQLite) or attach PostgreSQL.
   - Docker: `docker compose up --build`
   - Railway: connect the repo; `railway.json` builds the Dockerfile. In the Railway service settings, attach a persistent volume mounted at `/data` and set `DATABASE_URL=file:/data/prod.db`. The image creates `/data` on boot so migrate can run even before the volume is attached, but production data still needs that volume.
   - Render: `render.yaml` is included and mounts a disk at `/data`. Set the secret env vars in the dashboard.
2. **Set production env vars** (never commit them):
   - `NODE_ENV=production`
   - `DATABASE_URL` (persistent SQLite path or Postgres URL)
   - `ADMIN_SECRET` (long random value)
   - `TURNSTILE_SECRET_KEY`
   - `TURNSTILE_SITE_KEY` (runtime; the submit page reads this from `GET /api/config`)
   - `VITE_TURNSTILE_SITE_KEY` (optional build-time fallback)
   - `TRUST_CLOUDFLARE=true` when the origin sits behind Cloudflare
   - `TRUST_PROXY_HOPS=1` behind the combined production gateway
   - `CORS_ORIGIN=https://events.bettercabanatuan.org`
   - `SEED_ON_BOOT=true` on first boot if the database is empty, then turn it off
3. **Create a Cloudflare Turnstile widget** for `events.bettercabanatuan.org` and paste the site/secret keys.
4. **Point Cloudflare DNS** for `events` at the new origin:
   - Prefer a **CNAME** to the Railway/Render/Fly hostname, proxied (orange cloud).
   - Or an **A/AAAA** record to a VPS that terminates TLS.
5. **Fix origin SSL so Cloudflare can handshake**:
   - If the platform already serves HTTPS with a valid certificate for the origin hostname (Railway/Render/Fly default), set Cloudflare SSL/TLS to **Full (strict)**.
   - If you terminate TLS yourself, install a certificate that covers the origin hostname, or a Cloudflare Origin CA certificate for `events.bettercabanatuan.org`.
   - Open origin port 443 and make sure the server supports SNI.
   - If the platform only offers HTTP, either enable HTTPS on the origin or temporarily use Flexible **only** while you add a real origin certificate. Full/strict against an HTTP-only origin produces 525.
6. **Remove the Cloudflare redirect** that sends `http://events.bettercabanatuan.org` to `bettercabanatuan.org`. Replace it with “Always Use HTTPS” for the events hostname so HTTP upgrades to `https://events.bettercabanatuan.org`.
7. After DNS and origin TLS are correct, confirm:
   - `https://events.bettercabanatuan.org/api/health` returns `{"status":"ok",...}`
   - `/` shows the events timeline
   - `/events/submit` shows the Turnstile widget
   - `/admin` unlocks with `ADMIN_SECRET`

## Combined production process

`npm run build` then `npm start` (or the Docker image) will:

1. Run `prisma migrate deploy`
2. Optionally seed when `SEED_ON_BOOT=true`
3. Start the API on `127.0.0.1:4000`
4. Start React Router on `127.0.0.1:3001`
5. Listen publicly on `PORT` (default `8080`) and proxy `/api` to NestJS

Build-time web variables:

```bash
VITE_API_BASE_URL=/api
VITE_TURNSTILE_SITE_KEY=your-site-key
```

The submit form also loads the site key at runtime from `GET /api/config`, so Render/Railway/Docker can set `TURNSTILE_SITE_KEY` without rebuilding the image.

## SQLite vs PostgreSQL

Local development uses SQLite. Production can keep SQLite if the host provides a persistent volume. To switch to PostgreSQL, change the Prisma datasource provider to `postgresql`, set `DATABASE_URL` to the Postgres URL, and generate a fresh migration.

## Health check

`GET /api/health`
