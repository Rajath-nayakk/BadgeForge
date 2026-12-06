import type {
  DeveloperRoadmap,
  EvaluatedAchievement,
  GitHubProfileAnalytics,
  RoadmapActionItem,
} from '../shared/types';

export function generateDeveloperRoadmap(
  analytics: GitHubProfileAnalytics,
  evaluations: EvaluatedAchievement[],
): DeveloperRoadmap {
  const badgeEvals = evaluations.filter((e) => e.definition.category === 'badge');

  // Closest badge: highest non-100% progress or nearest next tier
  const closestBadge =
    badgeEvals
      .filter((e) => e.nextTier !== null && e.definition.id !== 'public-sponsor')
      .sort(
        (a, b) =>
          b.progressPercent - a.progressPercent ||
          a.definition.name.localeCompare(b.definition.name),
      )[0] ||
    badgeEvals[0] ||
    null;

  const actions: RoadmapActionItem[] = [];
  const pullShark = badgeEvals.find((e) => e.definition.id === 'pull-shark');
  if (pullShark && pullShark.nextTier) {
    const remaining = Math.max(0, pullShark.nextTier.threshold - pullShark.currentValue);
    actions.push({
      id: 'roadmap-pull-shark',
      achievementId: 'pull-shark',
      achievementName: 'Pull Shark',
      title: `Reach ${pullShark.nextTier.tier} tier (${remaining} more merged PRs)`,
      description:
        'Resolve real bugs, expand test coverage, or contribute fixes via well-scoped feature branches and verified CI workflows.',
      difficulty: remaining <= 5 ? 'Quick Win' : remaining <= 20 ? 'Moderate' : 'Substantial',
      participation: 'Self-Serve',
      priorityScore: 95,
      actionLabel: 'Browse OSS Issues',
      actionUrl: '/discover',
    });
  }

  actions.push({
    id: 'roadmap-starstruck',
    achievementId: 'starstruck',
    achievementName: 'Starstruck',
    title: `Polish flagship repo for 16+ organic stars (${Math.max(0, 16 - analytics.stats.maxRepoStars)} remaining)`,
    description:
      'Add architecture docs, live demo links, CI badges, CONTRIBUTING.md, and semantic releases to maximize organic adoption.',
    difficulty: 'Moderate',
    participation: 'Maintainer / Community',
    priorityScore: 88,
    actionLabel: 'Run Health Analyzer',
    actionUrl: '/analyzer',
  });

  actions.push({
    id: 'roadmap-pair',
    achievementId: 'pair-extraordinaire',
    achievementName: 'Pair Extraordinaire',
    title: 'Ship a co-authored PR with a real teammate',
    description:
      'Prepare a scoped collaborative fix on a shared repository and include a genuine Co-authored-by trailer once your teammate contributes.',
    difficulty: 'Moderate',
    participation: 'Teammate Required',
    priorityScore: 82,
    actionLabel: 'Community Board',
    actionUrl: '/community',
  });

  actions.push({
    id: 'roadmap-galaxy',
    achievementId: 'galaxy-brain',
    achievementName: 'Galaxy Brain',
    title: 'Answer unanswered technical Q&As in eligible OSS repositories',
    description:
      'Contribute verified, tested solutions in repository Discussions (note: github.com/orgs/community discussions do not count toward achievements).',
    difficulty: 'Moderate',
    participation: 'Maintainer / Community',
    priorityScore: 78,
  });

  actions.push({
    id: 'roadmap-yolo',
    achievementId: 'yolo',
    achievementName: 'YOLO',
    title: 'Test a legitimate collaborative unreviewed merge where permitted',
    description:
      'In a shared repo without required approvals blocking merges, request a review and merge an independently verified PR cleanly.',
    difficulty: 'Quick Win',
    participation: 'Teammate Required',
    priorityScore: 70,
  });

  actions.push({
    id: 'roadmap-dev-program',
    achievementId: 'developer-program-member',
    achievementName: 'GitHub Developer Program Member',
    title: 'Register an API-powered project in the GitHub Developer Program',
    description:
      'Link a real GitHub REST/GraphQL project, supply a support email, and review/accept the Registered Developer Agreement manually.',
    difficulty: 'Quick Win',
    participation: 'Self-Serve',
    priorityScore: 85,
    actionLabel: 'Developer Portal',
    actionUrl: 'https://github.com/developer/register',
  });

  // Identify real improvement opportunities in top non-fork repositories
  const repoImprovements: DeveloperRoadmap['repoImprovements'] = [];
  for (const repo of analytics.repos.filter((r) => !r.isFork && !r.isArchived).slice(0, 12)) {
    if (!repo.license) {
      repoImprovements.push({
        repo: repo.fullName,
        url: repo.url,
        reason: 'Missing OSI License',
        suggestion:
          'Add an MIT or Apache-2.0 LICENSE file so contributors and adopters can legally use your project.',
      });
    } else if ((repo.topics?.length || 0) < 3) {
      repoImprovements.push({
        repo: repo.fullName,
        url: repo.url,
        reason: 'Low topic discoverability',
        suggestion: `Add relevant GitHub repository topics (currently ${repo.topics?.length || 0}) and a clear one-line description.`,
      });
    } else if (!repo.hasDiscussions) {
      repoImprovements.push({
        repo: repo.fullName,
        url: repo.url,
        reason: 'GitHub Discussions disabled',
        suggestion:
          'Enable Discussions Q&A so community users can ask setup questions and grow project engagement.',
      });
    }
    if (repoImprovements.length >= 5) break;
  }

  return {
    username: analytics.user.login,
    closestBadge,
    actions: actions.sort((a, b) => b.priorityScore - a.priorityScore),
    repoImprovements,
    learningResources: [
      {
        title: 'GitHub Docs — Customizing your profile & Achievements',
        topic: 'Profile & Visibility',
        url: 'https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-github-profile/customizing-your-profile/personalizing-your-profile',
      },
      {
        title: 'GitHub Docs — Co-authored Commits',
        topic: 'Pair Extraordinaire',
        url: 'https://docs.github.com/en/pull-requests/committing-changes-to-your-project/creating-and-editing-commits/creating-a-commit-with-multiple-authors',
      },
      {
        title: 'First Contributions — Open Source Workflow Guide',
        topic: 'Pull Shark & OSS',
        url: 'https://github.com/firstcontributions/first-contributions',
      },
      {
        title: 'Open Source Guides — Building Welcoming Communities',
        topic: 'Starstruck & Maintainer Health',
        url: 'https://opensource.guide/',
      },
    ],
    generatedAt: new Date().toISOString(),
  };
}
