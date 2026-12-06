# BadgeForge — Level Up Your Developer Journey

[![CI Status](https://github.com/Rajath-nayakk/BadgeForge/actions/workflows/ci.yml/badge.svg)](https://github.com/Rajath-nayakk/BadgeForge/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-cyan.svg)](./LICENSE)
[![Cloudflare Pages](https://img.shields.io/badge/Deployed%20on-Cloudflare%20Pages-orange)](https://badgeforge-51f.pages.dev)

**BadgeForge** is an open-source GitHub achievement analytics platform, personalized contribution roadmap generator, open-source issue finder, and repository health auditor powered by React, TypeScript, Cloudflare Pages Functions, and Cloudflare D1.

> **Live App**: [https://badgeforge-51f.pages.dev](https://badgeforge-51f.pages.dev)
> **Community Discussions**: [https://github.com/Rajath-nayakk/BadgeForge/discussions](https://github.com/Rajath-nayakk/BadgeForge/discussions)

---

## Core Capabilities

- **Achievement Database & Tracker**: Tracks active GitHub achievements (`Pull Shark`, `Pair Extraordinaire`, `Galaxy Brain`, `Starstruck`, `Quickdraw`, `YOLO`, `Public Sponsor`), Developer Programs (`Developer Program Member`, `GitHub Campus Expert`), and an Educational Archive of retired/unreleased badges (`Arctic Code Vault`, `Mars 2020`, `Heart On Your Sleeve`, `Open Sourcerer`).
- **Transparent Verification Status**: Explicitly separates API-derived progress (`API Estimate`) from manual profile checks (`Manual Check`). GitHub does not provide a public REST/GraphQL endpoint returning a developer's unlocked badge inventory, so BadgeForge never fabricates unlocked badges.
- **Profile Analytics & Contribution Heatmap**: Search any public GitHub username to inspect repository stars, merged PR counts, top languages (Recharts), and a 26-week SVG activity heatmap.
- **Personalized Contribution Roadmap**: Generates prioritized High/Medium/Low-impact next steps based on live API progress (with direct reminders such as avoiding `orgs/community` when pursuing `Galaxy Brain`).
- **Open-Source Opportunity Finder**: Filter unassigned GitHub issues by label (`good first issue`, `help wanted`, `bug`, `documentation`), language, and focus category.
- **Repository Health Analyzer**: Evaluates 10 open-source readiness checks (README, LICENSE, CONTRIBUTING, Security policy, CI workflows, Issue/PR templates, Discussions, latest release, recent commits) and exports copyable Markdown audit reports.
- **Opt-In Community & Collab Board**: Persistent Cloudflare D1 opt-in developer leaderboard and repository collaboration showcase.

## Architecture

```mermaid
flowchart LR
  User["Browser (React 19 + Vite + Tailwind v4)"] -->|"/api/*"| Functions["Cloudflare Pages Functions / Worker API"]
  Functions -->|"Cache & Opt-In Community Data"| D1[("Cloudflare D1 (badgeforge-db)")]
  Functions -->|"Server-side REST & GraphQL"| GitHub["GitHub API"]
```

For full route specifications and data schema details, see [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion (`motion/react`), Recharts, Lucide React, React Router v7
- **Backend & Storage**: Cloudflare Pages Functions (`functions/api/[[route]].ts`), Cloudflare D1 (`migrations/0001_init.sql`)
- **Testing & Quality**: Vitest, React Testing Library (`jsdom`), Playwright Chromium E2E, ESLint, Prettier, TypeScript strict checking

## Quick Start

```bash
git clone https://github.com/Rajath-nayakk/BadgeForge.git
cd BadgeForge
npm ci

# Apply local Cloudflare D1 schema
npx wrangler d1 migrations apply badgeforge-db --local -y

# Start Vite frontend development server
npm run dev
```

To test the Cloudflare Pages Functions Worker + D1 stack locally:

```bash
npm run build
npm run cf:dev
```

For environment variables (`GITHUB_TOKEN` optional server-side secret) and production setup, see [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md). Community promotion and README share templates are in [docs/LAUNCH_KIT.md](./docs/LAUNCH_KIT.md).

## Testing & Verification

```bash
npm run format:check
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

Details on test scopes (unit, mocked Worker integration, mocked UI component, and mocked E2E browser flows) are documented in [docs/TESTING.md](./docs/TESTING.md).

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) and our [Code of Conduct](./CODE_OF_CONDUCT.md) before opening a pull request. Never submit spam issues, fabricated co-authors, or unverified achievement claims.

## License

Licensed under the [MIT License](./LICENSE).
