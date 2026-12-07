import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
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
    bio: 'Full-stack developer building open-source tools.',
    company: null,
    location: 'India',
    blog: 'https://badgeforge-51f.pages.dev',
    htmlUrl: 'https://github.com/Rajath-nayakk',
    publicRepos: 12,
    publicGists: 0,
    followers: 14,
    following: 9,
    createdAt: '2022-01-01T00:00:00Z',
  },
  stats: {
    totalStars: 24,
    maxRepoStars: 10,
    totalForks: 5,
    mergedPrsCount: 19,
    externalMergedPrsCount: 2,
    openIssuesCount: 1,
    closedIssuesCount: 4,
    totalContributionsLastYear: 120,
    discussionCommentsCount: 3,
    acceptedAnswersCount: 3,
    coAuthoredMergedPrsKnown: 1,
  },
  languages: [
    { name: 'TypeScript', repoCount: 6, stars: 16, percentage: 50 },
    { name: 'Java', repoCount: 3, stars: 6, percentage: 25 },
    { name: 'Python', repoCount: 3, stars: 2, percentage: 25 },
  ],
  repos: [
    {
      name: 'BadgeForge',
      fullName: 'Rajath-nayakk/BadgeForge',
      description: 'GitHub achievement tracker and roadmap platform',
      url: 'https://github.com/Rajath-nayakk/BadgeForge',
      stars: 10,
      forks: 2,
      openIssues: 0,
      language: 'TypeScript',
      license: 'MIT',
      topics: ['github-achievements', 'react'],
      isFork: false,
      isArchived: false,
      hasDiscussions: true,
      updatedAt: '2026-12-06T00:00:00Z',
      pushedAt: '2026-12-06T00:00:00Z',
    },
  ],
  recentMergedPrs: [
    {
      title: 'feat: initial setup',
      url: 'https://github.com/Rajath-nayakk/BadgeForge/pull/1',
      repository: 'Rajath-nayakk/BadgeForge',
      repoOwner: 'Rajath-nayakk',
      mergedAt: '2026-12-05T00:00:00Z',
      isExternal: false,
    },
  ],
  heatmap: [
    { date: '2026-12-01', count: 2, level: 1 },
    { date: '2026-12-02', count: 5, level: 3 },
    { date: '2026-12-03', count: 3, level: 2 },
  ],
  dataSource: 'github-rest-fallback',
  warnings: [],
  rateLimit: {
    limit: 60,
    remaining: 55,
    resetAt: '2026-12-06T07:00:00Z',
    authenticated: false,
  },
  cached: false,
  fetchedAt: '2026-12-06T06:00:00Z',
};

const MOCK_HEALTH_REPORT: RepoHealthReport = {
  fullName: 'Rajath-nayakk/DimensionX',
  url: 'https://github.com/Rajath-nayakk/DimensionX',
  description: 'Interactive web utility workspace',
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
      details: 'README.md found.',
    },
    {
      id: 'contributing',
      label: 'CONTRIBUTING Guide',
      passed: false,
      weight: 10,
      earned: 0,
      details: 'No CONTRIBUTING.md detected.',
      recommendation: 'Add CONTRIBUTING.md to help first-time contributors.',
    },
  ],
  recommendations: ['Add CONTRIBUTING.md to help first-time contributors.'],
  fetchedAt: '2026-12-06T06:00:00Z',
};

const MOCK_LEADERBOARD: { entries: LeaderboardEntry[] } = {
  entries: [
    {
      username: 'Rajath-nayakk',
      avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
      displayName: 'Rajath Nayak',
      publicRepos: 12,
      totalStars: 24,
      followers: 14,
      mergedPrs: 19,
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
      description: 'GitHub Achievement Tracker',
      language: 'TypeScript',
      stars: 10,
      healthScore: 95,
      seekingHelp: true,
      collabNote: 'Looking for docs & E2E collaborators',
      submittedBy: 'Rajath-nayakk',
      createdAt: '2026-12-06T05:00:00Z',
    },
  ],
};

const MOCK_OSS: OssDiscoverResponse = {
  totalCount: 1,
  page: 1,
  perPage: 10,
  hasNextPage: false,
  rateLimit: {
    limit: 60,
    remaining: 55,
    resetAt: '2026-12-06T07:00:00Z',
    authenticated: false,
  },
  fetchedAt: '2026-12-06T06:00:00Z',
  items: [
    {
      id: 901,
      repo: 'example/repo',
      issueNumber: 12,
      title: 'Add unit tests for parser',
      url: 'https://github.com/example/repo/issues/12',
      labels: ['good first issue'],
      language: 'TypeScript',
      comments: 1,
      updatedAt: '2026-12-05T00:00:00Z',
      excerpt: 'Write parser unit tests covering edge cases.',
      repoStars: 120,
      license: 'MIT',
      contributingUrl: 'https://github.com/example/repo/blob/main/CONTRIBUTING.md',
    },
  ],
};

describe('BadgeForge Dashboard UI', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    window.history.pushState({}, '', '/');
    localStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  function mockSuccessFetch() {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/profile/')) {
        return new Response(JSON.stringify(MOCK_PROFILE), { status: 200 });
      }
      if (url.includes('/api/repo/') && url.includes('/health')) {
        return new Response(JSON.stringify(MOCK_HEALTH_REPORT), { status: 200 });
      }
      if (url.includes('/api/leaderboard')) {
        return new Response(JSON.stringify(MOCK_LEADERBOARD), { status: 200 });
      }
      if (url.includes('/api/showcase')) {
        return new Response(JSON.stringify(MOCK_SHOWCASE), { status: 200 });
      }
      if (url.includes('/api/discover')) {
        return new Response(JSON.stringify(MOCK_OSS), { status: 200 });
      }
      return new Response(JSON.stringify({ error: 'Not mocked' }), { status: 404 });
    }) as typeof fetch;
  }

  it('loads default GitHub profile analytics, renders achievements, and opens modal details', async () => {
    mockSuccessFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getAllByText(/Rajath Nayak/i).length).toBeGreaterThan(0);
    });

    expect(screen.getByText(/Contribution Activity Heatmap/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Pull Shark/i).length).toBeGreaterThan(0);

    const cardButton = screen.getAllByRole('button', { name: /Pull Shark/i })[0];
    fireEvent.click(cardButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      const verifyLink = screen.getByRole('link', { name: /Verify on GitHub Profile/i });
      expect(verifyLink).toHaveAttribute(
        'href',
        'https://github.com/Rajath-nayakk?tab=achievements',
      );
    });

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('toggles dark and light modes cleanly', async () => {
    mockSuccessFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getAllByText(/Pull Shark/i).length).toBeGreaterThan(0);
    });

    const themeButton = screen.getAllByRole('button', { name: /Switch to light theme/i })[0];
    fireEvent.click(themeButton);

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('renders an accessible error state when profile loading fails', async () => {
    globalThis.fetch = vi.fn(async () => {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), { status: 429 });
    }) as typeof fetch;

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Rate limit exceeded/i);
    });
  });

  it('navigates across Repo Health Analyzer and Community Hub views', async () => {
    mockSuccessFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getAllByText(/Rajath Nayak/i).length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getAllByRole('link', { name: /Repo Health/i })[0]);
    await waitFor(() => {
      expect(screen.getByText(/Repository Health Analyzer/i)).toBeInTheDocument();
      expect(screen.getByText(/Grade A · 90\/100/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getAllByRole('link', { name: /Community/i })[0]);
    await waitFor(() => {
      expect(screen.getByText(/Community & Collaboration Hub/i)).toBeInTheDocument();
      expect(screen.getByText(/Join the Opt-In Developer Leaderboard/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /Repo Showcase & Collab/i }));
    expect(screen.getByText(/Showcase a Repository or Find Collaborators/i)).toBeInTheDocument();
  });

  it('copies matching Markdown and JSON audit reports and announces each copy', async () => {
    mockSuccessFetch();
    window.history.pushState({}, '', '/analyzer');
    const user = userEvent.setup();
    render(<App />);

    const markdownButton = await screen.findByRole('button', { name: 'Copy Markdown Report' });
    const jsonButton = screen.getByRole('button', { name: 'Copy JSON Report' });
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');

    await user.click(markdownButton);
    expect(await screen.findByRole('button', { name: 'Copied Markdown' })).toBe(markdownButton);
    expect(status).toHaveTextContent('Markdown report copied to clipboard.');
    expect(jsonButton).toHaveTextContent('Copy JSON Report');
    const markdown = await navigator.clipboard.readText();

    await user.click(jsonButton);
    expect(await screen.findByRole('button', { name: 'Copied JSON' })).toBe(jsonButton);
    expect(status).toHaveTextContent('JSON report copied to clipboard.');
    const json = await navigator.clipboard.readText();

    const { fullName, score, grade, indicators, recommendations, fetchedAt } = MOCK_HEALTH_REPORT;
    const expectedReport = { fullName, score, grade, indicators, recommendations, fetchedAt };
    expect(JSON.parse(json)).toStrictEqual(expectedReport);
    expect(json).toBe(JSON.stringify(expectedReport, null, 2));
    expect(markdown).toContain(`# Repository Health Report: ${fullName}`);
    expect(markdown).toContain(`- **Score**: ${score}/100 (Grade **${grade}**)`);
    for (const { passed, label, earned, weight, details } of indicators) {
      expect(markdown).toContain(
        `- [${passed ? 'x' : ' '}] **${label}** (${earned}/${weight}): ${details}`,
      );
    }
    for (const recommendation of recommendations) {
      expect(markdown).toContain(`- ${recommendation}`);
    }
    expect(markdown).toContain(`_Generated by BadgeForge at ${fetchedAt}_`);
  });
});
