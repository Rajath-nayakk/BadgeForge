import type {
  ContributionDay,
  EvaluatedAchievement,
  GitHubProfileAnalytics,
} from '../shared/types';

export interface ContributionInsights {
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  weeklyAverage: number;
  peakDay: { date: string; count: number } | null;
}

export function computeContributionInsights(days: ContributionDay[]): ContributionInsights {
  if (days.length === 0) {
    return {
      activeDays: 0,
      currentStreak: 0,
      longestStreak: 0,
      weeklyAverage: 0,
      peakDay: null,
    };
  }

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let activeDays = 0;
  let longestStreak = 0;
  let running = 0;
  let totalCount = 0;
  let peakDay: { date: string; count: number } | null = null;

  for (const day of sorted) {
    totalCount += day.count;
    if (day.count > 0) {
      activeDays += 1;
      running += 1;
      if (running > longestStreak) longestStreak = running;
      if (!peakDay || day.count > peakDay.count) {
        peakDay = { date: day.date, count: day.count };
      }
    } else {
      running = 0;
    }
  }

  // Count consecutive active days ending at the latest day (allowing today = 0 if yesterday was active)
  let currentStreak = 0;
  let idx = sorted.length - 1;
  if (idx >= 0 && sorted[idx].count === 0) {
    idx -= 1;
  }
  while (idx >= 0 && sorted[idx].count > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  const weeks = Math.max(1, Math.round(sorted.length / 7));
  const weeklyAverage = Math.round((totalCount / weeks) * 10) / 10;

  return {
    activeDays,
    currentStreak,
    longestStreak,
    weeklyAverage,
    peakDay,
  };
}

export function buildReadmeProgressCard(
  analytics: GitHubProfileAnalytics,
  evaluations: EvaluatedAchievement[],
): string {
  const { user, stats } = analytics;
  const profileLink = `https://badgeforge-51f.pages.dev/?user=${encodeURIComponent(user.login)}`;
  const estimatedCount = evaluations.filter(
    (e) => e.definition.category === 'badge' && e.currentValue > 0,
  ).length;

  return [
    `### GitHub Growth Snapshot — [@${user.login}](https://github.com/${user.login})`,
    '',
    `- **Merged Pull Requests**: ${stats.mergedPrsCount} (${stats.externalMergedPrsCount} external in recent window)`,
    `- **Owned Repository Stars**: ${stats.totalStars} (Top repository: ${stats.maxRepoStars} stars)`,
    `- **Tracked Active Badges with Progress**: ${estimatedCount} *(API estimate; verify official badges on [GitHub Profile](https://github.com/${user.login}?tab=achievements))*`,
    `- **Interactive Tracker & Roadmap**: [Track live on BadgeForge](${profileLink})`,
  ].join('\n');
}
