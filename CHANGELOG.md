# Changelog

All notable changes to **BadgeForge** will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-06

### Added

- **Worker API & D1 Database (`PR #1`)**:
  - Implemented Cloudflare Pages Functions router (`/api/health`, `/api/profile/:username`, `/api/repo/:owner/:repo/health`, `/api/discover`, `/api/leaderboard`, `/api/showcase`).
  - Added D1 migrations (`profile_cache`, `rate_limits`, `leaderboard_entries`, `showcase_repos`), strict input validation, security headers, and GraphQL/REST fallback analytics fetching.
- **Achievement Engine & Roadmap (`PR #2`)**:
  - Cataloged active badges, highlight programs, and retired/unreleased historical achievements with documented tier thresholds.
  - Added achievement progress evaluator and prioritized contribution roadmap generator.
- **Dashboard UI & Component Tests (`PR #3`)**:
  - Built 6 responsive views (`Overview`, `Achievements`, `Roadmap`, `OSS Finder`, `Repo Health`, `Community`) with dark/light modes, Recharts visualizations, 26-week SVG contribution heatmap, accessible modals, PWA manifest, and React Testing Library component tests.
- **Playwright E2E, CI/CD & Documentation (`PR #4`)**:
  - Added Playwright Chromium end-to-end test suite across desktop and mobile viewports.
  - Configured GitHub Actions formatting, typecheck, lint, Vitest, build, and Playwright verification.
  - Added `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, and `docs/` architecture, testing, and deployment guides.
