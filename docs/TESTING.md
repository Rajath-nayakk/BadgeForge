# Testing Guide

BadgeForge uses a four-layer testing strategy enforced in GitHub Actions on every push and pull request to `main`:

## 1. Static Checks

- `npm run format:check` — Prettier formatting consistency across source, tests, and docs.
- `npm run typecheck` — Strict TypeScript project build verification (`tsc -b --noEmit`).
- `npm run lint` — ESLint (`eslint .`) across TypeScript and React hooks rules.

## 2. Unit Tests (`tests/unit/`)

- `achievements.test.ts` — Verifies active/program/retired catalog integrity, threshold ordering, and evaluation tiers (`Pull Shark`, `Starstruck`, `Galaxy Brain`, `Pair Extraordinaire`, etc.).
- `roadmap.test.ts` — Verifies prioritized roadmap generation and impact sorting.

## 3. Worker API Integration Tests (`tests/integration/workerApi.test.ts`)

- Calls `handleApiRequest()` directly with mocked global `fetch` responses for GitHub APIs.
- Covers `/api/health`, username/repo validation (`400`), successful mocked profile analytics (`200`), and leaderboard opt-in validation.

## 4. UI Component Tests (`tests/component/Dashboard.test.tsx`)

- Runs inside Vitest `jsdom` with mocked `fetch` API routes.
- Verifies profile loading, achievement detail modal Escape dismissal, dark/light theme toggling, error alert accessibility (`role="alert"`), and Analyzer/Community navigation.

## 5. End-to-End Browser Tests (`tests/e2e/badgeforge.spec.ts`)

- Runs against the real built `dist/` bundle served via `vite preview` in Chromium with intercepted `/api/**` routes.
- Verifies desktop navigation across all 6 routes, modal keyboard dismissal, zero uncaught `pageerror` exceptions, and mobile responsive drawer layout (`390x844`) with zero horizontal overflow.

> **Important Note**: Automated CI tests mock external GitHub HTTP responses so builds stay deterministic and free of API rate limits. Always run a post-deploy smoke test against the live Cloudflare Pages URL (`https://badgeforge-51f.pages.dev`) after production deployments.
