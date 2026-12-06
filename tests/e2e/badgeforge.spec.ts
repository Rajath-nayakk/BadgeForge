import { expect, test, type Page } from '@playwright/test';
import type {
  GitHubProfileAnalytics,
  LeaderboardEntry,
  OssDiscoverResponse,
  RepoHealthReport,
  ShowcaseRepo,
} from '../../src/shared/types';

const MOCK_PROFILE: GitHubProfileAnalytics = {
  user: {
    login: 'Rajath-nayakk',
    name: 'Rajath Nayak',
    avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
    bio: 'Open-source developer building developer tooling.',
    company: null,
    location: 'India',
    blog: 'https://badgeforge-51f.pages.dev',
    htmlUrl: 'https://github.com/Rajath-nayakk',
    publicRepos: 14,
    publicGists: 0,
    followers: 15,
    following: 8,
    createdAt: '2022-01-01T00:00:00Z',
  },
  stats: {
    totalStars: 26,
    maxRepoStars: 12,
    totalForks: 5,
    mergedPrsCount: 20,
    externalMergedPrsCount: 2,
    openIssuesCount: 1,
    closedIssuesCount: 4,
    totalContributionsLastYear: 145,
    discussionCommentsCount: 3,
    acceptedAnswersCount: 3,
    coAuthoredMergedPrsKnown: 1,
  },
  languages: [
    { name: 'TypeScript', repoCount: 7, stars: 18, percentage: 50 },
    { name: 'Java', repoCount: 4, stars: 6, percentage: 29 },
    { name: 'Python', repoCount: 3, stars: 2, percentage: 21 },
  ],
  repos: [
    {
      name: 'BadgeForge',
      fullName: 'Rajath-nayakk/BadgeForge',
      description: 'GitHub achievement tracker and roadmap platform',
      url: 'https://github.com/Rajath-nayakk/BadgeForge',
      stars: 12,
      forks: 2,
      openIssues: 0,
      language: 'TypeScript',
      license: 'MIT',
      topics: ['github-achievements', 'react', 'cloudflare-pages'],
      isFork: false,
      isArchived: false,
      hasDiscussions: true,
      updatedAt: '2026-12-06T00:00:00Z',
      pushedAt: '2026-12-06T00:00:00Z',
    },
  ],
  recentMergedPrs: [
    {
      title: 'feat: interactive dashboard UI and tests',
      url: 'https://github.com/Rajath-nayakk/BadgeForge/pull/3',
      repository: 'Rajath-nayakk/BadgeForge',
      repoOwner: 'Rajath-nayakk',
      mergedAt: '2026-12-06T06:00:00Z',
      isExternal: false,
    },
  ],
  heatmap: Array.from({ length: 182 }, (_, i) => ({
    date: `2026-${String(Math.floor(i / 30) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
    count: i % 6,
    level: (i % 5) as 0 | 1 | 2 | 3 | 4,
  })),
  dataSource: 'github-rest-fallback',
  warnings: [],
  rateLimit: { limit: 60, remaining: 58, resetAt: '2026-12-06T08:00:00Z', authenticated: false },
  cached: false,
  fetchedAt: '2026-12-06T06:00:00Z',
};

const MOCK_OSS: OssDiscoverResponse = {
  totalCount: 1,
  page: 1,
  perPage: 10,
  hasNextPage: false,
  rateLimit: { limit: 60, remaining: 57, resetAt: '2026-12-06T08:00:00Z', authenticated: false },
  fetchedAt: '2026-12-06T06:00:00Z',
  items: [
    {
      id: 501,
      repo: 'oss-org/toolkit',
      issueNumber: 42,
      title: 'Add Playwright smoke test for filter bar',
      url: 'https://github.com/oss-org/toolkit/issues/42',
      labels: ['good first issue'],
      language: 'TypeScript',
      comments: 2,
      updatedAt: '2026-12-05T00:00:00Z',
      excerpt: 'Looking for an end-to-end test covering filter persistence.',
      repoStars: 310,
      license: 'MIT',
      contributingUrl: 'https://github.com/oss-org/toolkit/blob/main/CONTRIBUTING.md',
    },
  ],
};

const MOCK_HEALTH: RepoHealthReport = {
  fullName: 'Rajath-nayakk/DimensionX',
  url: 'https://github.com/Rajath-nayakk/DimensionX',
  description: 'Multi-tool developer web workspace',
  stars: 6,
  forks: 1,
  openIssues: 1,
  language: 'TypeScript',
  defaultBranch: 'main',
  licenseName: 'MIT',
  latestReleaseTag: 'v1.0.0',
  hasDiscussions: true,
  pushedAt: '2026-12-05T00:00:00Z',
  score: 90,
  grade: 'A',
  indicators: [
    {
      id: 'readme',
      label: 'README Documentation',
      passed: true,
      weight: 15,
      earned: 15,
      details: 'README.md detected.',
    },
  ],
  recommendations: ['Add CONTRIBUTING.md to help new contributors.'],
  fetchedAt: '2026-12-06T06:00:00Z',
};

const MOCK_LEADERBOARD: { entries: LeaderboardEntry[] } = {
  entries: [
    {
      username: 'Rajath-nayakk',
      avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
      displayName: 'Rajath Nayak',
      publicRepos: 14,
      totalStars: 26,
      followers: 15,
      mergedPrs: 20,
      estimatedBadgesCount: 4,
      bio: 'OSS Builder',
      optedInAt: '2026-12-06T05:00:00Z',
      updatedAt: '2026-12-06T05:00:00Z',
    },
  ],
};

const MOCK_SHOWCASE: { items: ShowcaseRepo[] } = {
  items: [
    {
      fullName: 'Rajath-nayakk/BadgeForge',
      owner: 'Rajath-nayakk',
      repoName: 'BadgeForge',
      description: 'Open-source GitHub achievement platform',
      language: 'TypeScript',
      stars: 12,
      healthScore: 95,
      seekingHelp: true,
      collabNote: 'Open for contributors and translators',
      submittedBy: 'Rajath-nayakk',
      createdAt: '2026-12-06T05:00:00Z',
    },
  ],
};

async function installApiMocks(page: Page) {
  await page.route('**/api/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/api/profile/')) {
      return route.fulfill({ json: MOCK_PROFILE });
    }
    if (url.includes('/api/discover')) {
      return route.fulfill({ json: MOCK_OSS });
    }
    if (url.includes('/api/repo/') && url.includes('/health')) {
      return route.fulfill({ json: MOCK_HEALTH });
    }
    if (url.includes('/api/leaderboard')) {
      return route.fulfill({ json: MOCK_LEADERBOARD });
    }
    if (url.includes('/api/showcase')) {
      return route.fulfill({ json: MOCK_SHOWCASE });
    }
    if (url.includes('/api/health')) {
      return route.fulfill({ json: { status: 'ok', service: 'badgeforge-api' } });
    }
    return route.fulfill({ status: 404, json: { error: 'Not found' } });
  });
}

test.describe('BadgeForge End-to-End Flow', () => {
  test('renders overview, opens achievement modal, toggles theme, and navigates all views', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await installApiMocks(page);
    await page.goto('/');

    await expect(page.getByText('Contribution Activity Heatmap')).toBeVisible();
    await expect(page.getByRole('button', { name: /Pull Shark/i }).first()).toBeVisible();

    // Open achievement modal & close with Escape
    await page
      .getByRole('button', { name: /Pull Shark/i })
      .first()
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    // Theme toggle
    await page
      .getByRole('button', { name: /Switch to light theme/i })
      .first()
      .click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Achievements view
    await page.getByRole('link', { name: 'Achievements' }).first().click();
    await expect(
      page.getByRole('heading', { name: /GitHub Achievements Database/i }),
    ).toBeVisible();

    // Roadmap view
    await page.getByRole('link', { name: 'Roadmap' }).first().click();
    await expect(
      page.getByRole('heading', { name: /Personalized Achievement Roadmap/i }),
    ).toBeVisible();

    // OSS Finder view
    await page.getByRole('link', { name: 'OSS Finder' }).first().click();
    await expect(page.getByText(/Add Playwright smoke test for filter bar/i)).toBeVisible();

    // Repo Health view
    await page.getByRole('link', { name: 'Repo Health' }).first().click();
    await expect(page.getByText(/Grade A · 90\/100/i)).toBeVisible();

    // Community view
    await page.getByRole('link', { name: 'Community' }).first().click();
    await expect(page.getByText(/Join the Opt-In Developer Leaderboard/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('supports mobile drawer navigation without horizontal overflow', async ({ page }) => {
    await installApiMocks(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.getByText('Contribution Activity Heatmap')).toBeVisible();
    const overviewOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overviewOverflow).toBe(false);

    await expect(page.getByRole('button', { name: /Open navigation menu/i })).toBeVisible();
    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await page.getByRole('link', { name: 'Repo Health' }).last().click();

    await expect(page.getByRole('heading', { name: /Repository Health Analyzer/i })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
