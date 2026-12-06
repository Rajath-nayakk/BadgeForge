import type { LeaderboardEntry, ShowcaseRepo } from '../shared/types';
import {
  checkRateLimit,
  getCachedProfile,
  setCachedProfile,
  type EnvBindings,
} from './cacheAndRateLimit';
import {
  analyzeRepoHealth,
  discoverOssOpportunities,
  fetchGitHubProfileAnalytics,
  GitHubApiError,
} from './githubClient';
import {
  clampInt,
  isValidGitHubUsername,
  isValidRepoSegment,
  parseOwnerRepoInput,
  sanitizePlainText,
} from './validation';

const SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...SECURITY_HEADERS, ...extraHeaders },
  });
}

// In-memory community fallbacks when D1 isn't bound locally (Vite dev / unit tests)
const memoryLeaderboard = new Map<string, LeaderboardEntry>();
const memoryShowcase = new Map<string, ShowcaseRepo>();

export async function handleApiRequest(request: Request, env: EnvBindings = {}): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: SECURITY_HEADERS });
  }

  // Client rate limiting per IP
  const clientIp =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local-dev';
  const rate = await checkRateLimit(env, clientIp, 90, 60);
  const rateHeaders = {
    'X-RateLimit-Remaining': String(rate.remaining),
    'X-RateLimit-Reset': String(rate.resetAtEpoch),
  };

  if (!rate.allowed) {
    return jsonResponse(
      { error: 'Too many requests to BadgeForge API. Please wait up to 60 seconds and try again.' },
      429,
      rateHeaders,
    );
  }

  try {
    if (path === '/api/health' && method === 'GET') {
      return jsonResponse(
        {
          status: 'ok',
          service: 'badgeforge-api',
          d1Connected: Boolean(env.DB),
          githubAuthenticated: Boolean(env.GITHUB_TOKEN),
          timestamp: new Date().toISOString(),
        },
        200,
        rateHeaders,
      );
    }

    // GET /api/profile/:username
    const profileMatch = path.match(/^\/api\/profile\/([^/]+)$/);
    if (profileMatch && method === 'GET') {
      const username = decodeURIComponent(profileMatch[1] || '').trim();
      if (!isValidGitHubUsername(username)) {
        return jsonResponse(
          { error: 'Invalid GitHub username format. Use 1-39 alphanumeric characters or hyphens.' },
          400,
          rateHeaders,
        );
      }

      const bypassCache = url.searchParams.get('refresh') === '1';
      if (!bypassCache) {
        const cached = await getCachedProfile(env, username, false);
        if (cached) {
          return jsonResponse(cached, 200, {
            ...rateHeaders,
            'Cache-Control': 'public, max-age=180',
            'X-BadgeForge-Cache': 'hit',
          });
        }
      }

      try {
        const analytics = await fetchGitHubProfileAnalytics(username, env.GITHUB_TOKEN);
        await setCachedProfile(env, username, analytics, 900);
        return jsonResponse(analytics, 200, {
          ...rateHeaders,
          'Cache-Control': 'public, max-age=180',
          'X-BadgeForge-Cache': 'miss',
        });
      } catch (err) {
        if (err instanceof GitHubApiError && (err.status === 429 || err.status >= 500)) {
          const stale = await getCachedProfile(env, username, true);
          if (stale) {
            return jsonResponse(
              {
                ...stale,
                cached: true,
                warnings: [
                  ...stale.warnings,
                  `Showing stale cached snapshot saved at ${stale.fetchedAt} because GitHub API returned HTTP ${err.status}.`,
                ],
              },
              200,
              {
                ...rateHeaders,
                'Cache-Control': 'public, max-age=60',
                'X-BadgeForge-Cache': 'stale-fallback',
              },
            );
          }
        }
        throw err;
      }
    }

    // GET /api/repo/:owner/:repo/health
    const repoHealthMatch = path.match(/^\/api\/repo\/([^/]+)\/([^/]+)\/health$/);
    if (repoHealthMatch && method === 'GET') {
      const owner = decodeURIComponent(repoHealthMatch[1] || '').trim();
      const repo = decodeURIComponent(repoHealthMatch[2] || '').trim();
      if (!isValidGitHubUsername(owner) || !isValidRepoSegment(repo)) {
        return jsonResponse(
          { error: 'Invalid GitHub owner or repository name.' },
          400,
          rateHeaders,
        );
      }
      const report = await analyzeRepoHealth(owner, repo, env.GITHUB_TOKEN);
      return jsonResponse(report, 200, { ...rateHeaders, 'Cache-Control': 'public, max-age=300' });
    }

    // GET /api/discover
    if (path === '/api/discover' && method === 'GET') {
      const page = clampInt(url.searchParams.get('page'), 1, 10, 1);
      const perPage = clampInt(url.searchParams.get('perPage'), 5, 25, 12);
      const data = await discoverOssOpportunities(
        {
          label: url.searchParams.get('label') || undefined,
          language: url.searchParams.get('language') || undefined,
          category: url.searchParams.get('category') || undefined,
          query: url.searchParams.get('q') || undefined,
          page,
          perPage,
        },
        env.GITHUB_TOKEN,
      );
      return jsonResponse(data, 200, rateHeaders);
    }

    // GET & POST /api/leaderboard
    if (path === '/api/leaderboard') {
      if (method === 'GET') {
        if (env.DB) {
          const rows = await env.DB.prepare(
            'SELECT username, avatar_url, display_name, public_repos, total_stars, followers, merged_prs, estimated_badges_count, bio, opted_in_at, updated_at FROM leaderboard_entries ORDER BY total_stars DESC, merged_prs DESC LIMIT 50',
          ).all<{
            username: string;
            avatar_url: string;
            display_name: string | null;
            public_repos: number;
            total_stars: number;
            followers: number;
            merged_prs: number;
            estimated_badges_count: number;
            bio: string | null;
            opted_in_at: string;
            updated_at: string;
          }>();
          const entries: LeaderboardEntry[] = (rows.results || []).map((r) => ({
            username: r.username,
            avatarUrl: r.avatar_url,
            displayName: r.display_name,
            publicRepos: r.public_repos,
            totalStars: r.total_stars,
            followers: r.followers,
            mergedPrs: r.merged_prs,
            estimatedBadgesCount: r.estimated_badges_count,
            bio: r.bio,
            optedInAt: r.opted_in_at,
            updatedAt: r.updated_at,
          }));
          return jsonResponse({ entries }, 200, rateHeaders);
        }

        const entries = Array.from(memoryLeaderboard.values()).sort(
          (a, b) => b.totalStars - a.totalStars || b.mergedPrs - a.mergedPrs,
        );
        return jsonResponse({ entries }, 200, rateHeaders);
      }

      if (method === 'POST') {
        let body: { username?: string };
        try {
          body = (await request.json()) as { username?: string };
        } catch {
          return jsonResponse({ error: 'Invalid JSON request body.' }, 400, rateHeaders);
        }

        const username = sanitizePlainText(body?.username, 39);
        if (!isValidGitHubUsername(username)) {
          return jsonResponse({ error: 'Invalid GitHub username.' }, 400, rateHeaders);
        }

        // Verify live against GitHub API so fake accounts cannot be inserted
        const analytics = await fetchGitHubProfileAnalytics(username, env.GITHUB_TOKEN);
        const now = new Date().toISOString();
        const estimatedBadges =
          (analytics.stats.mergedPrsCount >= 2 ? 1 : 0) +
          (analytics.stats.maxRepoStars >= 16 ? 1 : 0) +
          ((analytics.stats.acceptedAnswersCount || 0) >= 2 ? 1 : 0);

        const entry: LeaderboardEntry = {
          username: analytics.user.login,
          avatarUrl: analytics.user.avatarUrl,
          displayName: analytics.user.name,
          publicRepos: analytics.user.publicRepos,
          totalStars: analytics.stats.totalStars,
          followers: analytics.user.followers,
          mergedPrs: analytics.stats.mergedPrsCount,
          estimatedBadgesCount: estimatedBadges,
          bio: analytics.user.bio ? sanitizePlainText(analytics.user.bio, 180) : null,
          optedInAt: now,
          updatedAt: now,
        };

        if (env.DB) {
          await env.DB.prepare(
            `INSERT INTO leaderboard_entries
              (username, avatar_url, display_name, public_repos, total_stars, followers, merged_prs, estimated_badges_count, bio, opted_in_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(username) DO UPDATE SET
               avatar_url = excluded.avatar_url,
               display_name = excluded.display_name,
               public_repos = excluded.public_repos,
               total_stars = excluded.total_stars,
               followers = excluded.followers,
               merged_prs = excluded.merged_prs,
               estimated_badges_count = excluded.estimated_badges_count,
               bio = excluded.bio,
               updated_at = excluded.updated_at`,
          )
            .bind(
              entry.username,
              entry.avatarUrl,
              entry.displayName,
              entry.publicRepos,
              entry.totalStars,
              entry.followers,
              entry.mergedPrs,
              entry.estimatedBadgesCount,
              entry.bio,
              entry.optedInAt,
              entry.updatedAt,
            )
            .run();
        } else {
          memoryLeaderboard.set(entry.username.toLowerCase(), entry);
        }

        return jsonResponse({ entry }, 201, rateHeaders);
      }
    }

    // GET & POST /api/showcase
    if (path === '/api/showcase') {
      if (method === 'GET') {
        if (env.DB) {
          const rows = await env.DB.prepare(
            'SELECT full_name, owner, repo_name, description, language, stars, health_score, seeking_help, collab_note, submitted_by, created_at FROM showcase_repos ORDER BY created_at DESC LIMIT 50',
          ).all<{
            full_name: string;
            owner: string;
            repo_name: string;
            description: string | null;
            language: string | null;
            stars: number;
            health_score: number;
            seeking_help: number;
            collab_note: string | null;
            submitted_by: string;
            created_at: string;
          }>();
          const items: ShowcaseRepo[] = (rows.results || []).map((r) => ({
            fullName: r.full_name,
            owner: r.owner,
            repoName: r.repo_name,
            description: r.description,
            language: r.language,
            stars: r.stars,
            healthScore: r.health_score,
            seekingHelp: r.seeking_help === 1,
            collabNote: r.collab_note,
            submittedBy: r.submitted_by,
            createdAt: r.created_at,
          }));
          return jsonResponse({ items }, 200, rateHeaders);
        }

        return jsonResponse(
          {
            items: Array.from(memoryShowcase.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt),
            ),
          },
          200,
          rateHeaders,
        );
      }

      if (method === 'POST') {
        let body: { repo?: string; collabNote?: string; seekingHelp?: boolean };
        try {
          body = (await request.json()) as {
            repo?: string;
            collabNote?: string;
            seekingHelp?: boolean;
          };
        } catch {
          return jsonResponse({ error: 'Invalid JSON request body.' }, 400, rateHeaders);
        }

        const parsed = parseOwnerRepoInput(body?.repo || '');
        if (!parsed) {
          return jsonResponse(
            { error: 'Provide a valid GitHub repository in owner/repo format.' },
            400,
            rateHeaders,
          );
        }

        const health = await analyzeRepoHealth(parsed.owner, parsed.repo, env.GITHUB_TOKEN);
        const item: ShowcaseRepo = {
          fullName: health.fullName,
          owner: parsed.owner,
          repoName: parsed.repo,
          description: health.description ? sanitizePlainText(health.description, 220) : null,
          language: health.language,
          stars: health.stars,
          healthScore: health.score,
          seekingHelp: Boolean(body?.seekingHelp),
          collabNote: sanitizePlainText(body?.collabNote, 240) || null,
          submittedBy: parsed.owner,
          createdAt: new Date().toISOString(),
        };

        if (env.DB) {
          await env.DB.prepare(
            `INSERT INTO showcase_repos
              (full_name, owner, repo_name, description, language, stars, health_score, seeking_help, collab_note, submitted_by, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(full_name) DO UPDATE SET
               description = excluded.description,
               language = excluded.language,
               stars = excluded.stars,
               health_score = excluded.health_score,
               seeking_help = excluded.seeking_help,
               collab_note = excluded.collab_note`,
          )
            .bind(
              item.fullName,
              item.owner,
              item.repoName,
              item.description,
              item.language,
              item.stars,
              item.healthScore,
              item.seekingHelp ? 1 : 0,
              item.collabNote,
              item.submittedBy,
              item.createdAt,
            )
            .run();
        } else {
          memoryShowcase.set(item.fullName.toLowerCase(), item);
        }

        return jsonResponse({ item }, 201, rateHeaders);
      }
    }

    return jsonResponse({ error: `Not found: ${method} ${path}` }, 404, rateHeaders);
  } catch (err) {
    if (err instanceof GitHubApiError) {
      return jsonResponse(
        { error: err.message, rateLimit: err.rateLimit },
        err.status,
        rateHeaders,
      );
    }
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      500,
      rateHeaders,
    );
  }
}
