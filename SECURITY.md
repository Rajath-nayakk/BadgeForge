# Security Policy

## Reporting a Vulnerability

Please do **not** report security vulnerabilities in public GitHub issues. Use GitHub's Private Vulnerability Reporting or email `rajathnayak2006@gmail.com` with steps to reproduce and impact details.

## Security Architecture

- GitHub API tokens are optional and read **only server-side** inside Cloudflare Workers / Pages Functions (`GITHUB_TOKEN`). They are never bundled into or exposed by frontend assets.
- All user inputs (GitHub usernames, `owner/repo` identifiers, search filters, leaderboard/showcase opt-ins) are strictly validated server-side before querying GitHub or Cloudflare D1.
