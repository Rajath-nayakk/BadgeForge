# Deployment Guide (Cloudflare Pages + D1)

## Prerequisites

1. A Cloudflare account with Wrangler authenticated (`npx wrangler login` or `CLOUDFLARE_API_TOKEN` in CI).
2. A provisioned Cloudflare D1 database matching `wrangler.toml` (`database_name = "badgeforge-db"`).

## D1 Database Setup

Apply SQL migrations before deploying application code:

```bash
# Local testing database
npx wrangler d1 migrations apply badgeforge-db --local -y

# Production remote D1 database
npx wrangler d1 migrations apply badgeforge-db --remote -y
```

## Optional Server-Side GitHub Token

BadgeForge works out-of-the-box using unauthenticated public GitHub REST endpoints (`60` requests/hour per edge POP). To enable full **GraphQL contribution calendars, accepted Q&A discussion counts, and 5,000 req/hr quota**, add an encrypted environment secret in Cloudflare Pages:

1. Open **Cloudflare Dashboard → Workers & Pages → badgeforge → Settings → Variables and Secrets**.
2. Add Secret `GITHUB_TOKEN` (a read-only token with `read:user`, `public_repo`, `read:discussion`).
3. Never expose this token with a `VITE_` prefix or in client code.

## Deploy Command

```bash
npm run build
npx wrangler pages deploy dist --project-name=badgeforge --branch=main
```

## Post-Deploy Verification

Verify both static asset delivery and live Functions + D1 connectivity:

1. `GET https://badgeforge-51f.pages.dev/api/health` returns `"status": "ok"` and `"d1Connected": true`.
2. `GET https://badgeforge-51f.pages.dev/api/profile/Rajath-nayakk` returns HTTP `200` with live GitHub user analytics.
3. Open `https://badgeforge-51f.pages.dev` on desktop and mobile viewports and confirm zero console errors.
