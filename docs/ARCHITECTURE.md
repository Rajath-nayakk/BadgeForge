# BadgeForge Architecture

## Overview

BadgeForge runs as a single full-stack Cloudflare Pages application combining a static Vite/React SPA frontend with Cloudflare Pages Functions (`/api/*`) and a Cloudflare D1 SQLite database (`badgeforge-db`).

## Directory Structure

```text
├── functions/api/[[route]].ts   # Cloudflare Pages Functions entrypoint
├── migrations/0001_init.sql     # D1 schema (cache, rate limits, leaderboard, showcase)
├── public/                      # Favicon, webmanifest, _headers, robots.txt, sitemap.xml
├── src/
│   ├── client/                  # Typed API client and React AppContext
│   ├── components/              # SidebarLayout, Heatmap, AchievementCard & Modal
│   ├── data/                    # Official + community-reported achievement definitions
│   ├── engines/                 # Pure achievement evaluator and roadmap generator
│   ├── pages/                   # 6 route views (Overview, Achievements, Roadmap, Discover, Analyzer, Community)
│   ├── server/                  # Validation, D1 cache/rate-limiting, GitHub REST/GraphQL client, API router
│   ├── shared/                  # Shared TypeScript interfaces across client & server
│   └── worker/                  # Standalone Worker adapter
└── tests/
    ├── unit/                    # Pure engine & catalog unit tests
    ├── integration/             # Worker API router tests with mocked upstream fetch
    ├── component/               # React Testing Library UI integration tests
    └── e2e/                     # Playwright browser tests
```

## API Endpoints

| Method         | Path                            | Purpose                                   | Backing Source                                        |
| :------------- | :------------------------------ | :---------------------------------------- | :---------------------------------------------------- |
| `GET`          | `/api/health`                   | Service status, D1 & auth indicator       | Worker runtime                                        |
| `GET`          | `/api/profile/:username`        | Profile stats, repos, merged PRs, heatmap | D1 `profile_cache` (600s TTL) + GitHub API            |
| `GET`          | `/api/repo/:owner/:repo/health` | 10-indicator OSS repository health score  | GitHub REST API                                       |
| `GET`          | `/api/discover`                 | Unassigned GitHub issue search            | GitHub Search Issues API                              |
| `GET` / `POST` | `/api/leaderboard`              | Opt-in public developer leaderboard       | D1 `leaderboard_entries` (in-memory fallback locally) |
| `GET` / `POST` | `/api/showcase`                 | Repository showcase & collaborator board  | D1 `showcase_repos` (in-memory fallback locally)      |

## Security Controls

- All input parameters (`username`, `owner`, `repo`) are validated with strict regex rules in `src/server/validation.ts`.
- API responses enforce `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- D1 `rate_limits` enforces IP-based request throttling (`90` requests / `60s` window).
- GitHub tokens (`GITHUB_TOKEN`) stay strictly inside server-side Worker bindings (`env.GITHUB_TOKEN`) and are never exposed to client bundles or responses.
