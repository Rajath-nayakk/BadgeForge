import { describe, expect, it } from 'vitest';
import { evaluateAchievements } from '../../src/engines/achievementTracker';
import type { GitHubProfileAnalytics } from '../../src/shared/types';

function makeMockAnalytics(
  overrides: Partial<GitHubProfileAnalytics['stats']> = {},
): GitHubProfileAnalytics {
  return {
    user: {
      login: 'dev-user',
      name: 'Dev User',
      avatarUrl: 'https://example.com/a.png',
      bio: 'Open source builder',
      company: null,
      location: null,
      blog: 'https://badgeforge.example.dev',
      htmlUrl: 'https://github.com/dev-user',
      publicRepos: 5,
      publicGists: 0,
      followers: 25,
      following: 10,
      createdAt: '2023-01-01T00:00:00Z',
    },
    stats: {
      totalStars: 20,
      maxRepoStars: 18,
      totalForks: 4,
      mergedPrsCount: 17,
      externalMergedPrsCount: 2,
      openIssuesCount: 1,
      closedIssuesCount: 4,
      totalContributionsLastYear: 120,
      discussionCommentsCount: 3,
      acceptedAnswersCount: 2,
      coAuthoredMergedPrsKnown: null,
      ...overrides,
    },
    languages: [{ name: 'TypeScript', repoCount: 4, stars: 20, percentage: 100 }],
    repos: [
      {
        name: 'BadgeForge',
        fullName: 'dev-user/BadgeForge',
        description: 'Tracker',
        url: 'https://github.com/dev-user/BadgeForge',
        stars: overrides.maxRepoStars ?? 18,
        forks: 4,
        openIssues: 1,
        language: 'TypeScript',
        license: 'MIT',
        topics: ['react', 'github'],
        isFork: false,
        isArchived: false,
        hasDiscussions: true,
        updatedAt: '2026-12-06T00:00:00Z',
        pushedAt: '2026-12-06T00:00:00Z',
      },
    ],
    recentMergedPrs: [],
    heatmap: [],
    dataSource: 'github-graphql',
    warnings: [],
    rateLimit: { limit: 5000, remaining: 4990, resetAt: null, authenticated: true },
    cached: false,
    fetchedAt: '2026-12-06T00:00:00Z',
  };
}

describe('achievementTracker', () => {
  it('never marks API-estimated badges as verified unlocked', () => {
    const evals = evaluateAchievements(makeMockAnalytics());
    for (const item of evals) {
      expect(item.verificationStatus).not.toBe('verified');
    }
  });

  it('computes Pull Shark Bronze tier and remaining count toward Silver', () => {
    const evals = evaluateAchievements(makeMockAnalytics({ mergedPrsCount: 17 }));
    const pullShark = evals.find((e) => e.definition.id === 'pull-shark')!;
    expect(pullShark.currentTier?.tier).toBe('Bronze');
    expect(pullShark.nextTier?.tier).toBe('Silver');
    expect(pullShark.remainingText).toContain('111 more merged PRs for Silver');
  });

  it('marks Galaxy Brain REST-fallback state clearly as manual-check when acceptedAnswersCount is null', () => {
    const evals = evaluateAchievements(
      makeMockAnalytics({ acceptedAnswersCount: null, discussionCommentsCount: null }),
    );
    const galaxy = evals.find((e) => e.definition.id === 'galaxy-brain')!;
    expect(galaxy.verificationStatus).toBe('manual-check');
    expect(galaxy.definition.officialRuleNote).toContain('orgs/community');
  });

  it('includes retired and historical badges clearly labeled as non-earnable', () => {
    const evals = evaluateAchievements(makeMockAnalytics());
    const retired = evals.filter((e) => e.definition.category === 'retired');
    expect(retired.length).toBeGreaterThanOrEqual(3);
    for (const r of retired) {
      expect(r.progressPercent).toBe(0);
    }
  });
});
