# Contributing to BadgeForge

Thank you for helping improve BadgeForge! We welcome bug reports, accessibility enhancements, new tests, achievement documentation updates (with verified source references), and UX improvements.

## Development Workflow

1. Fork or branch from `main` using a descriptive branch name (`feat/...`, `fix/...`, `docs/...`, `test/...`).
2. Install dependencies cleanly:
   ```bash
   npm ci
   ```
3. Run the verification suite locally before committing:
   ```bash
   npm run format:check
   npm run typecheck
   npm run lint
   npm test
   npm run build
   npm run test:e2e
   ```
4. Use clear commit messages (e.g., `feat: add license filter to OSS finder`, `fix: handle empty GraphQL rateLimit payload`).

## Guidelines & Integrity Standards

- **No Fabricated Achievement Claims**: BadgeForge strictly distinguishes API-estimated progress from verified profile badges. Any changes to achievement definitions in `src/data/achievements.ts` must cite verifiable GitHub documentation or community-documented thresholds accurately.
- **Legitimate Collaboration Only**: When pairing for `Pair Extraordinaire`, only add `Co-authored-by:` commit trailers for real collaborators who actively participated and consented.
- **Secret Safety**: Never commit tokens, `.env` files, or expose server-side `GITHUB_TOKEN` headers to frontend client code.
- **Accessibility & Responsiveness**: Verify dark/light contrast, keyboard navigation (focus rings, Escape modal close), and mobile layout (`390px` viewport) on UI changes.

## Discussions & Questions

Use [GitHub Discussions](https://github.com/Rajath-nayakk/BadgeForge/discussions) for questions, feature ideas, and open-source collaboration threads.
