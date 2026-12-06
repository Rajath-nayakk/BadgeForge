import { ACHIEVEMENT_CATALOG } from '../data/achievements';
import type {
  AchievementDefinition,
  AchievementTier,
  EvaluatedAchievement,
  GitHubProfileAnalytics,
  VerificationStatus,
} from '../shared/types';

function computeTierProgress(
  value: number,
  tiers: AchievementTier[],
): {
  currentTier: AchievementTier | null;
  nextTier: AchievementTier | null;
  progressPercent: number;
} {
  let currentTier: AchievementTier | null = null;
  let nextTier: AchievementTier | null = null;

  for (const tier of tiers) {
    if (value >= tier.threshold) {
      currentTier = tier;
    } else if (!nextTier) {
      nextTier = tier;
    }
  }

  if (!nextTier) {
    return { currentTier, nextTier: null, progressPercent: 100 };
  }

  const prevThreshold = currentTier ? currentTier.threshold : 0;
  const span = Math.max(1, nextTier.threshold - prevThreshold);
  const progress = Math.max(0, Math.min(100, Math.round(((value - prevThreshold) / span) * 100)));
  return { currentTier, nextTier, progressPercent: progress };
}

function getMetricValue(
  def: AchievementDefinition,
  analytics: GitHubProfileAnalytics,
): { value: number; status: VerificationStatus; label: string; actions: string[] } {
  const { stats, repos, user } = analytics;

  switch (def.id) {
    case 'pull-shark': {
      const value = stats.mergedPrsCount;
      return {
        value,
        status: 'estimated',
        label:
          value >= 2
            ? `Estimated eligible (${value} merged PRs observed; verify indexing on GitHub profile)`
            : 'In progress (estimated via GitHub merged PR count)',
        actions: [
          'Implement tested bug fixes, features, or documentation improvements across active repositories using feature branches.',
          'Ensure commits use an email verified on your GitHub account.',
          'Wait 24-72 hours after PR merges for GitHub achievement indexing.',
        ],
      };
    }

    case 'pair-extraordinaire': {
      const known = stats.coAuthoredMergedPrsKnown ?? 0;
      return {
        value: known,
        status: 'manual-check',
        label: 'Requires commit-trailer check (collaborator Co-authored-by PRs)',
        actions: [
          'Collaborate with a real teammate on a shared repository issue or feature PR.',
          'Add their verified `Co-authored-by: Name <email>` git trailer to shared commits.',
          'Have a maintainer or teammate contribute and merge the PR cleanly.',
        ],
      };
    }

    case 'galaxy-brain': {
      if (stats.acceptedAnswersCount === null) {
        return {
          value: 0,
          status: 'manual-check',
          label:
            'Requires GraphQL token or manual profile check (REST mode cannot query accepted Discussion answers)',
          actions: [
            'Search active open-source repositories with Discussions enabled (excluding github.com/orgs/community).',
            'Reproduce the issue and post an accurate, verifiable answer in Q&A discussions.',
          ],
        };
      }
      const value = stats.acceptedAnswersCount;
      return {
        value,
        status: 'estimated',
        label: `Estimated from ${value} accepted answer(s) across ${stats.discussionCommentsCount ?? 0} comments`,
        actions: [
          'Enable Discussions on your own repositories to support developers genuinely.',
          'Answer unanswered Q&A threads in eligible OSS repositories (not orgs/community).',
        ],
      };
    }

    case 'starstruck': {
      const value = stats.maxRepoStars;
      const topRepo = repos.filter((r) => !r.isFork).sort((a, b) => b.stars - a.stars)[0];
      return {
        value,
        status: 'estimated',
        label: `Estimated from top owned repo (${topRepo ? `${topRepo.name}: ${value}★` : `${value}★`})`,
        actions: [
          'Strengthen README documentation, live demos, CI badges, license, and repository topics on your flagship project.',
          'Publish versioned GitHub Releases and share helpful technical walkthroughs organically.',
        ],
      };
    }

    case 'quickdraw': {
      return {
        value: 0,
        status: 'manual-check',
        label:
          'Check GitHub profile Achievements tab directly (API does not expose earned badge list)',
        actions: [
          'If not yet unlocked, resolve a real minor issue with a tested fix and close it cleanly.',
        ],
      };
    }

    case 'yolo': {
      const ownedPrCount = Math.max(0, stats.mergedPrsCount - stats.externalMergedPrsCount);
      return {
        value: 0,
        status: 'manual-check',
        label:
          ownedPrCount > 0
            ? 'Check profile directly (solo owned merges without review requests often do not trigger YOLO)'
            : 'Check GitHub profile directly',
        actions: [
          'On a shared repository where branch rules permit merging without approval, request a review and merge an independently verified low-risk PR.',
        ],
      };
    }

    case 'public-sponsor': {
      return {
        value: 0,
        status: 'manual-check',
        label: 'Requires manual check on GitHub Sponsors & profile settings',
        actions: [
          'Sponsor an open-source maintainer you rely on with Public visibility enabled (requires explicit user payment decision).',
        ],
      };
    }

    case 'developer-program-member': {
      const hasProjectUrl = Boolean(user.blog) || repos.some((r) => !r.isFork);
      return {
        value: hasProjectUrl ? 1 : 0,
        status: 'manual-check',
        label: hasProjectUrl
          ? 'API project prerequisites detected — complete agreement & email registration manually'
          : 'Build a public GitHub API integration first',
        actions: [
          'Use an active API integration project (e.g., BadgeForge or DimensionX) as your registered app.',
          'Visit github.com/developer/register, supply a public support email, and review/accept the Registered Developer Agreement.',
        ],
      };
    }

    case 'campus-expert': {
      return {
        value: 0,
        status: 'manual-check',
        label: 'Academic eligibility & seasonal cohort application required',
        actions: [
          'Verify student enrollment for GitHub Student Developer Pack first.',
          'Apply during the open cohort window with a community proposal and video resume.',
        ],
      };
    }

    default: {
      return {
        value: 0,
        status: 'manual-check',
        label: def.retiredNote || 'Historical / Unavailable',
        actions: ['Focus engineering effort on active achievements instead.'],
      };
    }
  }
}

export function evaluateAchievements(analytics: GitHubProfileAnalytics): EvaluatedAchievement[] {
  const evaluatedAt = new Date().toISOString();

  return ACHIEVEMENT_CATALOG.map((definition) => {
    const metric = getMetricValue(definition, analytics);
    const { currentTier, nextTier, progressPercent } =
      definition.category === 'retired'
        ? { currentTier: null, nextTier: null, progressPercent: 0 }
        : computeTierProgress(metric.value, definition.tiers);

    let remainingText = 'Complete manual check on GitHub profile';
    if (definition.category === 'retired') {
      remainingText = definition.retiredNote || 'Retired — no longer obtainable';
    } else if (nextTier) {
      const needed = Math.max(0, nextTier.threshold - metric.value);
      remainingText = `${needed} more ${definition.metricUnit} for ${nextTier.tier} (${nextTier.label})`;
    } else if (currentTier) {
      remainingText = `Top documented threshold reached (${currentTier.label})`;
    }

    return {
      definition,
      verificationStatus: metric.status,
      verificationLabel: metric.label,
      currentValue: metric.value,
      currentTier,
      nextTier,
      progressPercent,
      remainingText,
      recommendedActions: metric.actions,
      evaluatedAt,
    };
  });
}
