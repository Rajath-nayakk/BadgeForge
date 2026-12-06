const GITHUB_USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const GITHUB_REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/;

export function isValidGitHubUsername(value: string): boolean {
  return GITHUB_USERNAME_RE.test(value);
}

export function isValidRepoSegment(value: string): boolean {
  return GITHUB_REPO_RE.test(value) && value !== '.' && value !== '..';
}

export function parseOwnerRepoInput(raw: string): { owner: string; repo: string } | null {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length !== 2) {
    return null;
  }
  const [owner, repo] = parts;
  if (!owner || !repo || !isValidGitHubUsername(owner) || !isValidRepoSegment(repo)) {
    return null;
  }
  return { owner, repo };
}

export function clampInt(raw: string | null, min: number, max: number, fallback: number): number {
  if (raw === null || raw.trim() === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function sanitizePlainText(input: string | null | undefined, maxLen: number): string {
  if (!input || typeof input !== 'string') return '';
  let cleaned = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code >= 32 && code !== 127) {
      cleaned += input[i];
    } else if (code === 9 || code === 10 || code === 13) {
      cleaned += ' ';
    }
  }
  return cleaned.trim().slice(0, maxLen);
}

export function sanitizeSearchTerm(input: string | null | undefined): string {
  const plain = sanitizePlainText(input, 60);
  return plain.replace(/[^a-zA-Z0-9._+\- ]+/g, ' ').trim();
}
