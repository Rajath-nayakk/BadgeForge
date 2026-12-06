import { describe, expect, it } from 'vitest';
import { evaluateAchievements } from '../../src/engines/achievementTracker';
import { generateDeveloperRoadmap } from '../../src/engines/roadmapGenerator';
import type { GitHubProfileAnalytics } from '../../src/shared/types';

const sampleAnalytics: GitHubProfileAnalytics = {
  user: {
    login: 'Rajath-nayakk',
    name: 'Rajath Nayak',
    avatarUrl: 'https://example.com/u.png',
    bio: 'Builder',
    company: null,
    location: null,
    blog: null,
    htmlUrl: 'https://github.com/Rajath-nayakk',
    publicRepos: 30,
    publicGists: 0,
    followers: 10,
    following: 5,
    createdAt: '2024-01-01T00:00:00Z',
  },
  stats: {
    totalStars: 5,
    maxRepoStars: 2,
    totalForks: 1,
    mergedPrsCount: 15,
    externalMergedPrsCount: 1,
    openIssuesCount: 0,
    closedIssuesCount: 1,
    totalContributionsLastYear: 95,
    discussionCommentsCount: 0,
    acceptedAnswersCount: 0,
    coAuthoredMergedPrsKnown: null,
  },
  languages: [],
  repos: [
    {
      name: 'NoLicenseRepo',
      fullName: 'Rajath-nayakk/NoLicenseRepo',
      description: 'Test repo',
      url: 'https://github.com/Rajath-nayakk/NoLicenseRepo',
      stars: 2,
      forks: 0,
      openIssues: 0,
      language: 'Java',
      license: null,
      topics: [],
      isFork: false,
      isArchived: false,
      hasDiscussions: false,
      updatedAt: '2026-12-01T00:00:00Z',
      pushedAt: '2026-12-01T00:00:00Z',
    },
  ],
  recentMergedPrs: [],
  heatmap: [],
  dataSource: 'github-rest-fallback',
  warnings: [],
  rateLimit: { limit: 60, remaining: 50, resetAt: null, authenticated: false },
  cached: false,
  fetchedAt: '2026-12-06T00:00:00Z',
};

describe('roadmapGenerator', () => {
  it('identifies Pull Shark as closest achievable badge at 15/16 PRs and flags missing license', () => {
    const evals = evaluateAchievements(sampleAnalytics);
    const roadmap = generateDeveloperRoadmap(sampleAnalytics, evals);

    expect(roadmap.closestBadge?.definition.id).toBe('pull-shark');
    expect(roadmap.actions[0]?.achievementId).toBe('pull-shark');
    expect(roadmap.repoImprovements[0]?.reason).toBe('Missing OSI License');
    expect(roadmap.learningResources.length).toBeGreaterThanOrEqual(3);
  });
});
