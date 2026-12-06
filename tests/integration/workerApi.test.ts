import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearMemoryCachesForTest } from '../../src/server/cacheAndRateLimit';
import { handleApiRequest } from '../../src/server/router';

describe('BadgeForge Worker API integration (mocked upstream GitHub)', () => {
  beforeEach(() => {
    clearMemoryCachesForTest();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns health check with security headers', async () => {
    const res = await handleApiRequest(new Request('https://badgeforge.test/api/health'));
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');
    const json = (await res.json()) as { status: string; githubAuthenticated: boolean };
    expect(json.status).toBe('ok');
    expect(json.githubAuthenticated).toBe(false);
  });

  it('rejects invalid GitHub usernames and repo slugs with HTTP 400', async () => {
    const badUser = await handleApiRequest(
      new Request('https://badgeforge.test/api/profile/bad..user'),
    );
    expect(badUser.status).toBe(400);

    const badRepo = await handleApiRequest(
      new Request('https://badgeforge.test/api/repo/-invalid/repo/health'),
    );
    expect(badRepo.status).toBe(400);
  });

  it('fetches, transforms, and caches profile analytics without leaking GITHUB_TOKEN', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/users/octocat')) {
        return new Response(
          JSON.stringify({
            login: 'octocat',
            name: 'The Octocat',
            avatar_url: 'https://avatars.githubusercontent.com/u/583231?v=4',
            bio: 'Mascot',
            company: 'GitHub',
            location: 'San Francisco',
            blog: 'https://github.blog',
            html_url: 'https://github.com/octocat',
            public_repos: 2,
            public_gists: 1,
            followers: 100,
            following: 5,
            created_at: '2011-01-25T18:44:36Z',
          }),
          { status: 200, headers: { 'x-ratelimit-remaining': '59' } },
        );
      }
      if (url.includes('/users/octocat/repos')) {
        return new Response(
          JSON.stringify([
            {
              name: 'Hello-World',
              full_name: 'octocat/Hello-World',
              description: 'First repo',
              html_url: 'https://github.com/octocat/Hello-World',
              stargazers_count: 42,
              forks_count: 10,
              open_issues_count: 1,
              language: 'TypeScript',
              license: { spdx_id: 'MIT' },
              topics: ['starter'],
              fork: false,
              archived: false,
              has_discussions: true,
              updated_at: '2026-12-01T00:00:00Z',
              pushed_at: '2026-12-01T00:00:00Z',
            },
          ]),
          { status: 200 },
        );
      }
      if (url.includes('/search/issues')) {
        return new Response(
          JSON.stringify({
            total_count: 5,
            items: [
              {
                id: 1,
                number: 10,
                title: 'Fix bug',
                html_url: 'https://github.com/octocat/Hello-World/pull/10',
                repository_url: 'https://api.github.com/repos/octocat/Hello-World',
                state: 'closed',
                comments: 1,
                updated_at: '2026-12-01T00:00:00Z',
                closed_at: '2026-12-01T00:00:00Z',
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify([]), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const first = await handleApiRequest(
      new Request('https://badgeforge.test/api/profile/octocat'),
      { GITHUB_TOKEN: 'secret-token-never-expose' },
    );
    expect(first.status).toBe(200);
    const bodyText = await first.text();
    expect(bodyText).not.toContain('secret-token-never-expose');
    const parsed = JSON.parse(bodyText) as { stats: { totalStars: number }; cached: boolean };
    expect(parsed.stats.totalStars).toBe(42);
    expect(parsed.cached).toBe(false);

    // Second request should hit memory/D1 cache without extra upstream calls
    const callCountAfterFirst = fetchMock.mock.calls.length;
    const second = await handleApiRequest(
      new Request('https://badgeforge.test/api/profile/octocat'),
    );
    expect(second.status).toBe(200);
    const secondJson = (await second.json()) as { cached: boolean };
    expect(secondJson.cached).toBe(true);
    expect(fetchMock.mock.calls.length).toBe(callCountAfterFirst);
  });

  it('rejects malformed opt-in leaderboard POST payloads', async () => {
    const res = await handleApiRequest(
      new Request('https://badgeforge.test/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'invalid user!' }),
      }),
    );
    expect(res.status).toBe(400);
  });
});
