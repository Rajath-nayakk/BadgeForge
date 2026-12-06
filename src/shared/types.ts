export type DataSourceMode = 'github-graphql' | 'github-rest-fallback';

export interface GitHubRateLimitInfo {
  limit: number;
  remaining: number;
  resetAt: string | null;
  authenticated: boolean;
}

export interface LanguageStat {
  name: string;
  repoCount: number;
  stars: number;
  percentage: number;
}

export interface RepositorySummary {
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  stars: number;
  forks: number;
  openIssues: number;
  language: string | null;
  license: string | null;
  topics: string[];
  isFork: boolean;
  isArchived: boolean;
  hasDiscussions: boolean;
  updatedAt: string;
  pushedAt: string;
}

export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface MergedPullRequestItem {
  title: string;
  url: string;
  repository: string;
  repoOwner: string;
  mergedAt: string;
  isExternal: boolean;
}

export interface GitHubProfileAnalytics {
  user: {
    login: string;
    name: string | null;
    avatarUrl: string;
    bio: string | null;
    company: string | null;
    location: string | null;
    blog: string | null;
    htmlUrl: string;
    publicRepos: number;
    publicGists: number;
    followers: number;
    following: number;
    createdAt: string;
  };
  stats: {
    totalStars: number;
    maxRepoStars: number;
    totalForks: number;
    mergedPrsCount: number;
    externalMergedPrsCount: number;
    openIssuesCount: number;
    closedIssuesCount: number;
    totalContributionsLastYear: number;
    discussionCommentsCount: number | null;
    acceptedAnswersCount: number | null;
    coAuthoredMergedPrsKnown: number | null;
  };
  languages: LanguageStat[];
  repos: RepositorySummary[];
  recentMergedPrs: MergedPullRequestItem[];
  heatmap: ContributionDay[];
  dataSource: DataSourceMode;
  warnings: string[];
  rateLimit: GitHubRateLimitInfo;
  cached: boolean;
  fetchedAt: string;
}

export interface HealthIndicator {
  id: string;
  label: string;
  passed: boolean;
  weight: number;
  earned: number;
  details: string;
  recommendation?: string;
}

export interface RepoHealthReport {
  fullName: string;
  url: string;
  description: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  language: string | null;
  defaultBranch: string;
  licenseName: string | null;
  latestReleaseTag: string | null;
  hasDiscussions: boolean;
  pushedAt: string;
  score: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D';
  indicators: HealthIndicator[];
  recommendations: string[];
  fetchedAt: string;
}

export interface OssOpportunity {
  id: number;
  repo: string;
  issueNumber: number;
  title: string;
  url: string;
  labels: string[];
  language: string | null;
  comments: number;
  updatedAt: string;
  excerpt: string;
  repoStars: number | null;
  license: string | null;
  contributingUrl: string;
}

export interface OssDiscoverResponse {
  items: OssOpportunity[];
  totalCount: number;
  page: number;
  perPage: number;
  hasNextPage: boolean;
  rateLimit: GitHubRateLimitInfo;
  fetchedAt: string;
}

export interface LeaderboardEntry {
  username: string;
  avatarUrl: string;
  displayName: string | null;
  publicRepos: number;
  totalStars: number;
  followers: number;
  mergedPrs: number;
  estimatedBadgesCount: number;
  bio: string | null;
  optedInAt: string;
  updatedAt: string;
}

export interface ShowcaseRepo {
  fullName: string;
  owner: string;
  repoName: string;
  description: string | null;
  language: string | null;
  stars: number;
  healthScore: number;
  seekingHelp: boolean;
  collabNote: string | null;
  submittedBy: string;
  createdAt: string;
}

export type AchievementCategory = 'badge' | 'program' | 'retired';

export type VerificationStatus = 'verified' | 'estimated' | 'manual-check';

export interface AchievementTier {
  tier: 'Default' | 'Bronze' | 'Silver' | 'Gold';
  threshold: number;
  thresholdType: 'official' | 'community-reported';
  label: string;
}

export interface AchievementDefinition {
  id: string;
  name: string;
  category: AchievementCategory;
  shortTagline: string;
  description: string;
  eligibilitySummary: string;
  officialRuleNote: string;
  metricUnit: string;
  tiers: AchievementTier[];
  singleTier?: boolean;
  repeatableNote?: string;
  sources: Array<{ label: string; url: string }>;
  retiredNote?: string;
}

export interface EvaluatedAchievement {
  definition: AchievementDefinition;
  verificationStatus: VerificationStatus;
  verificationLabel: string;
  currentValue: number;
  currentTier: AchievementTier | null;
  nextTier: AchievementTier | null;
  progressPercent: number;
  remainingText: string;
  recommendedActions: string[];
  evaluatedAt: string;
}

export interface RoadmapActionItem {
  id: string;
  achievementId: string;
  achievementName: string;
  title: string;
  description: string;
  difficulty: 'Quick Win' | 'Moderate' | 'Substantial';
  participation: 'Self-Serve' | 'Maintainer / Community' | 'Teammate Required';
  priorityScore: number;
  actionUrl?: string;
  actionLabel?: string;
}

export interface DeveloperRoadmap {
  username: string;
  closestBadge: EvaluatedAchievement | null;
  actions: RoadmapActionItem[];
  repoImprovements: Array<{ repo: string; url: string; reason: string; suggestion: string }>;
  learningResources: Array<{ title: string; topic: string; url: string }>;
  generatedAt: string;
}
