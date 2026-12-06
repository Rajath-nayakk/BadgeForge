import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearMemoryCachesForTest,
  expireCachedProfileForTest,
  setCachedProfile,
} from '../../src/server/cacheAndRateLimit';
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

  it('serves stale cached profile snapshot with warning when GitHub API returns 403 rate limit', async () => {
    await setCachedProfile(
      {},
      'rajath-nayakk',
      {
        user: {
          login: 'Rajath-nayakk',
          name: 'Rajath Nayak',
          avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
          bio: null,
          company: null,
          location: null,
          blog: null,
          htmlUrl: 'https://github.com/Rajath-nayakk',
          publicRepos: 10,
          publicGists: 0,
          followers: 5,
          following: 2,
          createdAt: '2022-01-01T00:00:00Z',
        },
        stats: {
          totalStars: 12,
          maxRepoStars: 5,
          totalForks: 2,
          mergedPrsCount: 23,
          externalMergedPrsCount: 1,
          openIssuesCount: 0,
          closedIssuesCount: 1,
          totalContributionsLastYear: 90,
          discussionCommentsCount: null,
          acceptedAnswersCount: null,
          coAuthoredMergedPrsKnown: null,
        },
        languages: [],
        repos: [],
        recentMergedPrs: [],
        heatmap: [],
        dataSource: 'github-rest-fallback',
        warnings: [],
        rateLimit: { limit: 60, remaining: 50, resetAt: null, authenticated: false },
        cached: false,
        fetchedAt: '2026-12-06T05:00:00Z',
      },
      60,
    );
    await expireCachedProfileForTest('rajath-nayakk');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(JSON.stringify({ message: 'API rate limit exceeded' }), {
          status: 403,
          headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-limit': '60' },
        });
      }),
    );

    const res = await handleApiRequest(
      new Request('https://badgeforge.test/api/profile/Rajath-nayakk'),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('X-BadgeForge-Cache')).toBe('stale-fallback');
    const json = (await res.json()) as { cached: boolean; warnings: string[] };
    expect(json.cached).toBe(true);
    expect(json.warnings.some((w) => w.includes('stale cached snapshot'))).toBe(true);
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
