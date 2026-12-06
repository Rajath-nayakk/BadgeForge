import { describe, expect, it } from 'vitest';
import {
  buildReadmeProgressCard,
  computeContributionInsights,
} from '../../src/engines/analyticsHelpers';
import type { ContributionDay, GitHubProfileAnalytics } from '../../src/shared/types';
import { evaluateAchievements } from '../../src/engines/achievementTracker';

describe('computeContributionInsights', () => {
  it('handles empty contribution arrays', () => {
    expect(computeContributionInsights([])).toEqual({
      activeDays: 0,
      currentStreak: 0,
      longestStreak: 0,
      weeklyAverage: 0,
      peakDay: null,
    });
  });

  it('computes active days, current streak, longest streak, and peak day', () => {
    const days: ContributionDay[] = [
      { date: '2026-11-30', count: 1, level: 1 },
      { date: '2026-12-01', count: 4, level: 3 },
      { date: '2026-12-02', count: 2, level: 2 },
      { date: '2026-12-03', count: 0, level: 0 },
      { date: '2026-12-04', count: 3, level: 2 },
      { date: '2026-12-05', count: 6, level: 4 },
      { date: '2026-12-06', count: 0, level: 0 }, // Today has 0, streak preserves yesterday's run (2d)
    ];

    const insights = computeContributionInsights(days);
    expect(insights.activeDays).toBe(5);
    expect(insights.longestStreak).toBe(3);
    expect(insights.currentStreak).toBe(2);
    expect(insights.weeklyAverage).toBe(16);
    expect(insights.peakDay).toEqual({ date: '2026-12-05', count: 6 });
  });
});

describe('buildReadmeProgressCard', () => {
  it('generates an honest Markdown snippet without claiming unverified badges', () => {
    const analytics: GitHubProfileAnalytics = {
      user: {
        login: 'Rajath-nayakk',
        name: 'Rajath Nayak',
        avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
        bio: null,
        company: null,
        location: null,
        blog: null,
        htmlUrl: 'https://github.com/Rajath-nayakk',
        publicRepos: 35,
        publicGists: 0,
        followers: 2,
        following: 2,
        createdAt: '2022-01-01T00:00:00Z',
      },
      stats: {
        totalStars: 12,
        maxRepoStars: 5,
        totalForks: 1,
        mergedPrsCount: 23,
        externalMergedPrsCount: 1,
        openIssuesCount: 0,
        closedIssuesCount: 1,
        totalContributionsLastYear: 100,
        discussionCommentsCount: 3,
        acceptedAnswersCount: 0,
        coAuthoredMergedPrsKnown: 0,
      },
      languages: [],
      repos: [],
      recentMergedPrs: [],
      heatmap: [],
      dataSource: 'github-rest-fallback',
      warnings: [],
      rateLimit: { limit: 60, remaining: 50, resetAt: null, authenticated: false },
      cached: false,
      fetchedAt: '2026-12-06T06:00:00Z',
    };

    const evals = evaluateAchievements(analytics);
    const md = buildReadmeProgressCard(analytics, evals);
    expect(md).toContain('Rajath-nayakk');
    expect(md).toContain('Merged Pull Requests');
    expect(md).toContain('API estimate');
    expect(md).toContain('https://badgeforge-51f.pages.dev/?user=Rajath-nayakk');
  });
});
