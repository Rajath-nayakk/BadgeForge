import type {
  ContributionDay,
  GitHubProfileAnalytics,
  GitHubRateLimitInfo,
  HealthIndicator,
  LanguageStat,
  MergedPullRequestItem,
  OssDiscoverResponse,
  OssOpportunity,
  RepoHealthReport,
  RepositorySummary,
} from '../shared/types';
import { sanitizePlainText, sanitizeSearchTerm } from './validation';

const GITHUB_API = 'https://api.github.com';

export class GitHubApiError extends Error {
  status: number;
  rateLimit?: GitHubRateLimitInfo;

  constructor(status: number, message: string, rateLimit?: GitHubRateLimitInfo) {
    super(message);
    this.status = status;
    this.rateLimit = rateLimit;
  }
}

function parseRateLimit(headers: Headers, authenticated: boolean): GitHubRateLimitInfo {
  const limit = Number.parseInt(headers.get('x-ratelimit-limit') || '60', 10) || 60;
  const remaining = Number.parseInt(headers.get('x-ratelimit-remaining') || '0', 10) || 0;
  const resetEpoch = Number.parseInt(headers.get('x-ratelimit-reset') || '0', 10);
  return {
    limit,
    remaining,
    resetAt: resetEpoch > 0 ? new Date(resetEpoch * 1000).toISOString() : null,
    authenticated,
  };
}

async function fetchGitHub<T>(
  url: string,
  token: string | undefined,
  init: RequestInit = {},
  retries = 2,
): Promise<{ data: T; rateLimit: GitHubRateLimitInfo }> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/vnd.github+json');
  headers.set('User-Agent', 'BadgeForge-App/1.0 (https://github.com/Rajath-nayakk/BadgeForge)');
  headers.set('X-GitHub-Api-Version', '2022-11-28');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, { ...init, headers });
    const rateLimit = parseRateLimit(res.headers, Boolean(token));

    if (res.ok) {
      const data = (await res.json()) as T;
      return { data, rateLimit };
    }

    if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < retries) {
      await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
      continue;
    }

    let message = `GitHub API returned HTTP ${res.status}`;
    try {
      const errBody = (await res.json()) as { message?: string };
      if (errBody?.message) message = errBody.message;
    } catch {
      // Keep default status message
    }

    if (res.status === 403 && rateLimit.remaining === 0) {
      lastError = new GitHubApiError(
        429,
        'GitHub API rate limit reached. Try again after the reset window or configure a server-side GITHUB_TOKEN.',
        rateLimit,
      );
      break;
    }

    lastError = new GitHubApiError(res.status, message, rateLimit);
    break;
  }

  throw lastError || new GitHubApiError(502, 'Unexpected GitHub API error');
}

interface RawGitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  blog: string | null;
  html_url: string;
  public_repos: number;
  public_gists: number;
  followers: number;
  following: number;
  created_at: string;
}

interface RawGitHubRepo {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string | null;
  license: { spdx_id?: string | null; name?: string | null } | null;
  topics?: string[];
  fork: boolean;
  archived: boolean;
  has_discussions?: boolean;
  updated_at: string;
  pushed_at: string;
  default_branch?: string;
}

interface RawSearchResponse {
  total_count: number;
  items: Array<{
    id: number;
    number: number;
    title: string;
    html_url: string;
    repository_url: string;
    state: string;
    comments: number;
    updated_at: string;
    closed_at?: string | null;
    body?: string | null;
    labels?: Array<{ name?: string }>;
    pull_request?: { merged_at?: string | null };
  }>;
}

interface RawPublicEvent {
  created_at: string;
  type: string;
}

function toLevel(count: number, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  const ratio = count / Math.max(1, maxCount);
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function buildRecentDayGrid(countsByDate: Map<string, number>, days = 182): ContributionDay[] {
  const result: ContributionDay[] = [];
  const today = new Date();
  let maxCount = 0;
  for (const val of countsByDate.values()) {
    if (val > maxCount) maxCount = val;
  }

  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - offset),
    );
    const dateKey = d.toISOString().slice(0, 10);
    const count = countsByDate.get(dateKey) || 0;
    result.push({ date: dateKey, count, level: toLevel(count, maxCount) });
  }
  return result;
}

export async function fetchGitHubProfileAnalytics(
  username: string,
  token?: string,
): Promise<GitHubProfileAnalytics> {
  const warnings: string[] = [];
  const { data: user, rateLimit: userRate } = await fetchGitHub<RawGitHubUser>(
    `${GITHUB_API}/users/${encodeURIComponent(username)}`,
    token,
  );

  // Paginate public repos (up to 3 pages = 300 repos to keep latency bounded)
  const rawRepos: RawGitHubRepo[] = [];
  const maxPages = Math.min(3, Math.max(1, Math.ceil((user.public_repos || 1) / 100)));
  let latestRateLimit = userRate;

  for (let page = 1; page <= maxPages; page++) {
    const { data: pageRepos, rateLimit } = await fetchGitHub<RawGitHubRepo[]>(
      `${GITHUB_API}/users/${encodeURIComponent(username)}/repos?per_page=100&page=${page}&sort=updated`,
      token,
    );
    latestRateLimit = rateLimit;
    rawRepos.push(...pageRepos);
    if (pageRepos.length < 100) break;
  }

  const repos: RepositorySummary[] = rawRepos.map((r) => ({
    name: r.name,
    fullName: r.full_name,
    description: r.description,
    url: r.html_url,
    stars: r.stargazers_count || 0,
    forks: r.forks_count || 0,
    openIssues: r.open_issues_count || 0,
    language: r.language,
    license:
      r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION'
        ? r.license.spdx_id
        : r.license?.name || null,
    topics: Array.isArray(r.topics) ? r.topics : [],
    isFork: Boolean(r.fork),
    isArchived: Boolean(r.archived),
    hasDiscussions: Boolean(r.has_discussions),
    updatedAt: r.updated_at,
    pushedAt: r.pushed_at,
  }));

  const ownedNonForks = repos.filter((r) => !r.isFork);
  const totalStars = ownedNonForks.reduce((sum, r) => sum + r.stars, 0);
  const maxRepoStars = ownedNonForks.reduce((m, r) => Math.max(m, r.stars), 0);
  const totalForks = ownedNonForks.reduce((sum, r) => sum + r.forks, 0);

  const langMap = new Map<string, { repoCount: number; stars: number }>();
  for (const r of ownedNonForks) {
    if (!r.language) continue;
    const prev = langMap.get(r.language) || { repoCount: 0, stars: 0 };
    langMap.set(r.language, { repoCount: prev.repoCount + 1, stars: prev.stars + r.stars });
  }
  const totalLangRepos = Array.from(langMap.values()).reduce((s, v) => s + v.repoCount, 0) || 1;
  const languages: LanguageStat[] = Array.from(langMap.entries())
    .map(([name, info]) => ({
      name,
      repoCount: info.repoCount,
      stars: info.stars,
      percentage: Math.round((info.repoCount / totalLangRepos) * 100),
    }))
    .sort((a, b) => b.repoCount - a.repoCount || b.stars - a.stars)
    .slice(0, 8);

  // Use GraphQL when authenticated server token is available; fall back to REST search + public events otherwise.
  if (token) {
    try {
      const gqlQuery = `
        query($login: String!) {
          user(login: $login) {
            contributionsCollection {
              contributionCalendar {
                totalContributions
                weeks {
                  contributionDays {
                    date
                    contributionCount
                  }
                }
              }
            }
            pullRequests(first: 25, states: MERGED, orderBy: {field: UPDATED_AT, direction: DESC}) {
              totalCount
              nodes {
                title
                url
                mergedAt
                repository { nameWithOwner owner { login } }
              }
            }
            openIssues: issues(states: OPEN) { totalCount }
            closedIssues: issues(states: CLOSED) { totalCount }
            repositoryDiscussionComments(first: 50) {
              totalCount
              nodes { isAnswer }
            }
          }
        }
      `;
      const { data: gqlRes, rateLimit } = await fetchGitHub<{
        data?: {
          user?: {
            contributionsCollection: {
              contributionCalendar: {
                totalContributions: number;
                weeks: Array<{
                  contributionDays: Array<{ date: string; contributionCount: number }>;
                }>;
              };
            };
            pullRequests: {
              totalCount: number;
              nodes: Array<{
                title: string;
                url: string;
                mergedAt: string;
                repository: { nameWithOwner: string; owner: { login: string } };
              }>;
            };
            openIssues: { totalCount: number };
            closedIssues: { totalCount: number };
            repositoryDiscussionComments: {
              totalCount: number;
              nodes: Array<{ isAnswer: boolean }>;
            };
          };
        };
      }>(`${GITHUB_API}/graphql`, token, {
        method: 'POST',
        body: JSON.stringify({ query: gqlQuery, variables: { login: user.login } }),
      });
      latestRateLimit = rateLimit;

      const uData = gqlRes.data?.user;
      if (uData) {
        const dayMap = new Map<string, number>();
        for (const w of uData.contributionsCollection.contributionCalendar.weeks) {
          for (const d of w.contributionDays) {
            dayMap.set(d.date, d.contributionCount);
          }
        }
        const recentMergedPrs: MergedPullRequestItem[] = uData.pullRequests.nodes.map((pr) => ({
          title: pr.title,
          url: pr.url,
          repository: pr.repository.nameWithOwner,
          repoOwner: pr.repository.owner.login,
          mergedAt: pr.mergedAt,
          isExternal: pr.repository.owner.login.toLowerCase() !== user.login.toLowerCase(),
        }));
        const acceptedAnswers = uData.repositoryDiscussionComments.nodes.filter(
          (c) => c.isAnswer,
        ).length;

        return {
          user: {
            login: user.login,
            name: user.name,
            avatarUrl: user.avatar_url,
            bio: user.bio,
            company: user.company,
            location: user.location,
            blog: user.blog,
            htmlUrl: user.html_url,
            publicRepos: user.public_repos,
            publicGists: user.public_gists,
            followers: user.followers,
            following: user.following,
            createdAt: user.created_at,
          },
          stats: {
            totalStars,
            maxRepoStars,
            totalForks,
            mergedPrsCount: uData.pullRequests.totalCount,
            externalMergedPrsCount: recentMergedPrs.filter((p) => p.isExternal).length,
            openIssuesCount: uData.openIssues.totalCount,
            closedIssuesCount: uData.closedIssues.totalCount,
            totalContributionsLastYear:
              uData.contributionsCollection.contributionCalendar.totalContributions,
            discussionCommentsCount: uData.repositoryDiscussionComments.totalCount,
            acceptedAnswersCount: acceptedAnswers,
            coAuthoredMergedPrsKnown: null,
          },
          languages,
          repos,
          recentMergedPrs,
          heatmap: buildRecentDayGrid(dayMap, 182),
          dataSource: 'github-graphql',
          warnings,
          rateLimit: latestRateLimit,
          cached: false,
          fetchedAt: new Date().toISOString(),
        };
      }
    } catch (err) {
      warnings.push(
        `GraphQL unavailable (${err instanceof Error ? err.message : 'fallback'}); using public REST API signals.`,
      );
    }
  } else {
    warnings.push(
      'Running with unauthenticated GitHub REST API (60 req/hr limit). Accepted Discussion answer counts and full 1-year calendar require a server-side GITHUB_TOKEN.',
    );
  }

  // Public REST API fallback for merged PRs, issues, and recent events
  let mergedPrsCount = 0;
  let openIssuesCount = 0;
  let closedIssuesCount = 0;
  let recentMergedPrs: MergedPullRequestItem[] = [];
  const countsByDate = new Map<string, number>();

  try {
    const { data: mergedSearch, rateLimit } = await fetchGitHub<RawSearchResponse>(
      `${GITHUB_API}/search/issues?q=${encodeURIComponent(`author:${user.login} type:pr is:merged`)}&sort=updated&order=desc&per_page=25`,
      token,
    );
    latestRateLimit = rateLimit;
    mergedPrsCount = mergedSearch.total_count;
    recentMergedPrs = mergedSearch.items.map((item) => {
      const repoName = item.repository_url.replace('https://api.github.com/repos/', '');
      const owner = repoName.split('/')[0] || '';
      return {
        title: item.title,
        url: item.html_url,
        repository: repoName,
        repoOwner: owner,
        mergedAt: item.closed_at || item.updated_at,
        isExternal: owner.toLowerCase() !== user.login.toLowerCase(),
      };
    });
  } catch (err) {
    warnings.push(
      `Merged PR search limited: ${err instanceof Error ? err.message : 'unavailable'}`,
    );
  }

  try {
    const [openRes, closedRes] = await Promise.all([
      fetchGitHub<RawSearchResponse>(
        `${GITHUB_API}/search/issues?q=${encodeURIComponent(`author:${user.login} type:issue is:open`)}&per_page=1`,
        token,
      ),
      fetchGitHub<RawSearchResponse>(
        `${GITHUB_API}/search/issues?q=${encodeURIComponent(`author:${user.login} type:issue is:closed`)}&per_page=1`,
        token,
      ),
    ]);
    openIssuesCount = openRes.data.total_count;
    closedIssuesCount = closedRes.data.total_count;
    latestRateLimit = closedRes.rateLimit;
  } catch {
    // Non-fatal search rate limit
  }

  let recentEventCount = 0;
  try {
    const { data: events, rateLimit } = await fetchGitHub<RawPublicEvent[]>(
      `${GITHUB_API}/users/${encodeURIComponent(user.login)}/events/public?per_page=100`,
      token,
    );
    latestRateLimit = rateLimit;
    recentEventCount = events.length;
    for (const ev of events) {
      const day = ev.created_at.slice(0, 10);
      countsByDate.set(day, (countsByDate.get(day) || 0) + 1);
    }
  } catch {
    // Non-fatal public events limit
  }

  return {
    user: {
      login: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      bio: user.bio,
      company: user.company,
      location: user.location,
      blog: user.blog,
      htmlUrl: user.html_url,
      publicRepos: user.public_repos,
      publicGists: user.public_gists,
      followers: user.followers,
      following: user.following,
      createdAt: user.created_at,
    },
    stats: {
      totalStars,
      maxRepoStars,
      totalForks,
      mergedPrsCount,
      externalMergedPrsCount: recentMergedPrs.filter((p) => p.isExternal).length,
      openIssuesCount,
      closedIssuesCount,
      totalContributionsLastYear: recentEventCount,
      discussionCommentsCount: null,
      acceptedAnswersCount: null,
      coAuthoredMergedPrsKnown: null,
    },
    languages,
    repos,
    recentMergedPrs,
    heatmap: buildRecentDayGrid(countsByDate, 182),
    dataSource: 'github-rest-fallback',
    warnings,
    rateLimit: latestRateLimit,
    cached: false,
    fetchedAt: new Date().toISOString(),
  };
}

export async function analyzeRepoHealth(
  owner: string,
  repo: string,
  token?: string,
): Promise<RepoHealthReport> {
  const baseUrl = `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const { data: repoData } = await fetchGitHub<RawGitHubRepo>(baseUrl, token);

  const [contentsRes, workflowsRes, releasesRes, readmeRes] = await Promise.allSettled([
    fetchGitHub<Array<{ name: string; type: string }>>(`${baseUrl}/contents`, token, {}, 0),
    fetchGitHub<{ total_count: number }>(`${baseUrl}/actions/workflows`, token, {}, 0),
    fetchGitHub<Array<{ tag_name: string }>>(`${baseUrl}/releases?per_page=1`, token, {}, 0),
    fetchGitHub<{ size: number }>(`${baseUrl}/readme`, token, {}, 0),
  ]);

  const rootNames = new Set(
    contentsRes.status === 'fulfilled'
      ? contentsRes.value.data.map((f) => f.name.toLowerCase())
      : [],
  );

  let docsNames = new Set<string>();
  if (rootNames.has('.github')) {
    try {
      const { data: ghDir } = await fetchGitHub<Array<{ name: string }>>(
        `${baseUrl}/contents/.github`,
        token,
        {},
        0,
      );
      docsNames = new Set(ghDir.map((f) => f.name.toLowerCase()));
    } catch {
      // Optional .github listing
    }
  }

  const hasReadme = readmeRes.status === 'fulfilled' || rootNames.has('readme.md');
  const readmeSize = readmeRes.status === 'fulfilled' ? readmeRes.value.data.size : 0;
  const hasLicense =
    Boolean(repoData.license) || rootNames.has('license') || rootNames.has('license.md');
  const hasContributing = rootNames.has('contributing.md') || docsNames.has('contributing.md');
  const hasSecurity = rootNames.has('security.md') || docsNames.has('security.md');
  const hasTestsDir =
    rootNames.has('tests') ||
    rootNames.has('test') ||
    rootNames.has('__tests__') ||
    rootNames.has('spec');
  const workflowCount =
    workflowsRes.status === 'fulfilled' ? workflowsRes.value.data.total_count : 0;
  const latestReleaseTag =
    releasesRes.status === 'fulfilled' && releasesRes.value.data.length > 0
      ? releasesRes.value.data[0]!.tag_name
      : null;

  const daysSincePush = Math.floor(
    (Date.now() - new Date(repoData.pushed_at).getTime()) / (1000 * 60 * 60 * 24),
  );
  const recentlyActive = Number.isFinite(daysSincePush) && daysSincePush <= 90;

  const indicators: HealthIndicator[] = [
    {
      id: 'readme',
      label: 'README Documentation',
      passed: hasReadme,
      weight: 15,
      earned: hasReadme ? (readmeSize >= 800 ? 15 : 10) : 0,
      details: hasReadme ? `README present (${readmeSize} bytes)` : 'No README detected',
      recommendation:
        hasReadme && readmeSize < 800
          ? 'Expand README.md with architecture notes, setup commands, screenshots, and usage examples.'
          : !hasReadme
            ? 'Add a clear README.md with overview, installation, usage, and screenshots.'
            : undefined,
    },
    {
      id: 'license',
      label: 'OSI License',
      passed: hasLicense,
      weight: 10,
      earned: hasLicense ? 10 : 0,
      details: hasLicense
        ? `Licensed (${repoData.license?.spdx_id || repoData.license?.name || 'Present'})`
        : 'No license detected',
      recommendation: !hasLicense
        ? 'Add an OSI-approved LICENSE file (e.g., MIT or Apache-2.0).'
        : undefined,
    },
    {
      id: 'contributing',
      label: 'Contribution Guidelines',
      passed: hasContributing,
      weight: 10,
      earned: hasContributing ? 10 : 0,
      details: hasContributing ? 'CONTRIBUTING.md available' : 'No CONTRIBUTING.md found',
      recommendation: !hasContributing
        ? 'Add CONTRIBUTING.md to help external contributors run tests and follow branch/PR rules.'
        : undefined,
    },
    {
      id: 'tests',
      label: 'Automated Tests Directory',
      passed: hasTestsDir,
      weight: 15,
      earned: hasTestsDir ? 15 : 0,
      details: hasTestsDir
        ? 'Dedicated tests/test/spec directory detected'
        : 'No top-level tests directory detected',
      recommendation: !hasTestsDir
        ? 'Add unit/integration tests under tests/ so regressions are caught automatically.'
        : undefined,
    },
    {
      id: 'ci',
      label: 'CI/CD Workflows',
      passed: workflowCount > 0,
      weight: 15,
      earned: workflowCount > 0 ? 15 : 0,
      details:
        workflowCount > 0
          ? `${workflowCount} GitHub Actions workflow(s) active`
          : 'No GitHub Actions workflows',
      recommendation:
        workflowCount === 0
          ? 'Add .github/workflows/ci.yml running lint, typecheck, test, and build on every PR.'
          : undefined,
    },
    {
      id: 'activity',
      label: 'Recent Maintenance (<=90d)',
      passed: recentlyActive && !repoData.archived,
      weight: 10,
      earned: recentlyActive && !repoData.archived ? 10 : 0,
      details: `Last pushed ${daysSincePush} day(s) ago${repoData.archived ? ' (Archived)' : ''}`,
      recommendation: !recentlyActive
        ? 'Verify dependencies and keep main active with routine maintenance.'
        : undefined,
    },
    {
      id: 'issues',
      label: 'Issue Triage Hygiene',
      passed: repoData.open_issues_count <= 250,
      weight: 5,
      earned: repoData.open_issues_count <= 250 ? 5 : 2,
      details: `${repoData.open_issues_count} open issues/PRs`,
    },
    {
      id: 'releases',
      label: 'Release History',
      passed: Boolean(latestReleaseTag),
      weight: 10,
      earned: latestReleaseTag ? 10 : 0,
      details: latestReleaseTag
        ? `Latest release: ${latestReleaseTag}`
        : 'No published GitHub Releases yet',
      recommendation: !latestReleaseTag
        ? 'Publish a semantic version tag and release notes (e.g. v1.0.0).'
        : undefined,
    },
    {
      id: 'security',
      label: 'Security Policy',
      passed: hasSecurity,
      weight: 5,
      earned: hasSecurity ? 5 : 0,
      details: hasSecurity ? 'SECURITY.md configured' : 'Missing SECURITY.md',
      recommendation: !hasSecurity
        ? 'Add SECURITY.md with private vulnerability reporting instructions.'
        : undefined,
    },
    {
      id: 'community',
      label: 'Description & Topics Metadata',
      passed: Boolean(repoData.description) && (repoData.topics?.length || 0) >= 3,
      weight: 5,
      earned: Boolean(repoData.description) && (repoData.topics?.length || 0) >= 3 ? 5 : 2,
      details: `${repoData.topics?.length || 0} topic(s)${repoData.has_discussions ? ', Discussions enabled' : ''}`,
      recommendation:
        (repoData.topics?.length || 0) < 3
          ? 'Add 3–8 searchable repository topics and a concise description for discovery.'
          : undefined,
    },
  ];

  const score = indicators.reduce((s, item) => s + item.earned, 0);
  const grade: RepoHealthReport['grade'] =
    score >= 90 ? 'A+' : score >= 80 ? 'A' : score >= 65 ? 'B' : score >= 50 ? 'C' : 'D';

  const recommendations = indicators
    .map((i) => i.recommendation)
    .filter((r): r is string => Boolean(r));

  return {
    fullName: repoData.full_name,
    url: repoData.html_url,
    description: repoData.description,
    stars: repoData.stargazers_count,
    forks: repoData.forks_count,
    openIssues: repoData.open_issues_count,
    language: repoData.language,
    defaultBranch: repoData.default_branch || 'main',
    licenseName: repoData.license?.spdx_id || repoData.license?.name || null,
    latestReleaseTag,
    hasDiscussions: Boolean(repoData.has_discussions),
    pushedAt: repoData.pushed_at,
    score,
    grade,
    indicators,
    recommendations,
    fetchedAt: new Date().toISOString(),
  };
}

export interface DiscoverQueryOptions {
  label?: string;
  language?: string;
  category?: string;
  query?: string;
  page: number;
  perPage: number;
}

export async function discoverOssOpportunities(
  opts: DiscoverQueryOptions,
  token?: string,
): Promise<OssDiscoverResponse> {
  const qualifiers = ['is:issue', 'is:open', 'no:assignee', 'archived:false'];

  const safeLabel = sanitizeSearchTerm(opts.label);
  if (safeLabel && safeLabel !== 'all') {
    qualifiers.push(`label:"${safeLabel}"`);
  } else {
    qualifiers.push('label:"good first issue"');
  }

  const safeLang = sanitizeSearchTerm(opts.language);
  if (safeLang && safeLang !== 'all') {
    qualifiers.push(`language:${safeLang}`);
  }

  const categoryKeywords: Record<string, string> = {
    testing: 'test OR vitest OR jest OR pytest',
    documentation: 'docs OR readme OR documentation',
    bug: 'bug OR fix OR error',
    accessibility: 'a11y OR accessibility OR aria',
    security: 'security OR xss OR csrf OR sanitize',
  };
  if (opts.category && categoryKeywords[opts.category]) {
    qualifiers.push(`(${categoryKeywords[opts.category]})`);
  }

  const extraQuery = sanitizeSearchTerm(opts.query);
  if (extraQuery) {
    qualifiers.push(extraQuery);
  }

  const qStr = qualifiers.join(' ');
  const { data, rateLimit } = await fetchGitHub<RawSearchResponse>(
    `${GITHUB_API}/search/issues?q=${encodeURIComponent(qStr)}&sort=updated&order=desc&page=${opts.page}&per_page=${opts.perPage}`,
    token,
  );

  // Enrich top unique repositories with metadata when budget allows
  const uniqueRepos = Array.from(
    new Set(data.items.map((i) => i.repository_url.replace('https://api.github.com/repos/', ''))),
  ).slice(0, 6);

  const repoMetaMap = new Map<string, { stars: number | null; license: string | null }>();
  if (rateLimit.remaining > 10) {
    await Promise.allSettled(
      uniqueRepos.map(async (fullName) => {
        const res = await fetchGitHub<RawGitHubRepo>(
          `${GITHUB_API}/repos/${fullName}`,
          token,
          {},
          0,
        );
        repoMetaMap.set(fullName, {
          stars: res.data.stargazers_count,
          license: res.data.license?.spdx_id || res.data.license?.name || null,
        });
      }),
    );
  }

  const items: OssOpportunity[] = data.items
    .filter((i) => {
      const fullName = i.repository_url.replace('https://api.github.com/repos/', '').toLowerCase();
      return !fullName.includes('bounty') && !fullName.includes('rustchain');
    })
    .map((i) => {
      const fullName = i.repository_url.replace('https://api.github.com/repos/', '');
      const meta = repoMetaMap.get(fullName);
      return {
        id: i.id,
        repo: fullName,
        issueNumber: i.number,
        title: i.title,
        url: i.html_url,
        labels: (i.labels || []).map((l) => l.name || '').filter(Boolean),
        language: safeLang && safeLang !== 'all' ? safeLang : null,
        comments: i.comments,
        updatedAt: i.updated_at,
        excerpt: sanitizePlainText(i.body || '', 180),
        repoStars: meta?.stars ?? null,
        license: meta?.license ?? null,
        contributingUrl: `https://github.com/${fullName}/blob/main/CONTRIBUTING.md`,
      };
    });

  return {
    items,
    totalCount: Math.min(data.total_count, 1000),
    page: opts.page,
    perPage: opts.perPage,
    hasNextPage: opts.page * opts.perPage < Math.min(data.total_count, 1000),
    rateLimit,
    fetchedAt: new Date().toISOString(),
  };
}
