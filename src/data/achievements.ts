import type { AchievementDefinition } from '../shared/types';

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  {
    id: 'pull-shark',
    name: 'Pull Shark',
    category: 'badge',
    shortTagline: 'Opened and merged pull requests',
    description:
      'Awarded for opening pull requests that are successfully merged into repositories across GitHub.',
    eligibilitySummary:
      'Merged pull requests authored by commits linked to your verified GitHub email.',
    officialRuleNote:
      'GitHub documents Pull Shark for merged PRs; tier numbers below are widely documented community-reported thresholds and background indexing may take 24-72 hours.',
    metricUnit: 'merged PRs',
    tiers: [
      { tier: 'Default', threshold: 2, thresholdType: 'community-reported', label: '2 merged PRs' },
      {
        tier: 'Bronze',
        threshold: 16,
        thresholdType: 'community-reported',
        label: '16 merged PRs',
      },
      {
        tier: 'Silver',
        threshold: 128,
        thresholdType: 'community-reported',
        label: '128 merged PRs',
      },
      {
        tier: 'Gold',
        threshold: 1024,
        thresholdType: 'community-reported',
        label: '1,024 merged PRs',
      },
    ],
    sources: [
      {
        label: 'GitHub Docs — Personalizing your profile (Achievements)',
        url: 'https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-github-profile/customizing-your-profile/personalizing-your-profile',
      },
      {
        label: 'Community Achievements Reference',
        url: 'https://github.com/Schweinepriester/github-profile-achievements',
      },
    ],
  },
  {
    id: 'pair-extraordinaire',
    name: 'Pair Extraordinaire',
    category: 'badge',
    shortTagline: 'Co-authored commits on a merged pull request',
    description:
      'Awarded when you co-author at least one commit on a pull request that gets merged using a verified Co-authored-by commit trailer.',
    eligibilitySummary:
      'Genuine co-authored commits merged via a PR with verified GitHub-linked emails.',
    officialRuleNote:
      'Requires genuine human collaboration; both commits/trailers must resolve to valid GitHub accounts.',
    metricUnit: 'co-authored merged PRs',
    tiers: [
      {
        tier: 'Default',
        threshold: 1,
        thresholdType: 'community-reported',
        label: '1 co-authored PR',
      },
      {
        tier: 'Bronze',
        threshold: 10,
        thresholdType: 'community-reported',
        label: '10 co-authored PRs',
      },
      {
        tier: 'Silver',
        threshold: 24,
        thresholdType: 'community-reported',
        label: '24 co-authored PRs',
      },
      {
        tier: 'Gold',
        threshold: 48,
        thresholdType: 'community-reported',
        label: '48 co-authored PRs',
      },
    ],
    sources: [
      {
        label: 'GitHub Docs — Creating a commit with multiple authors',
        url: 'https://docs.github.com/en/pull-requests/committing-changes-to-your-project/creating-and-editing-commits/creating-a-commit-with-multiple-authors',
      },
    ],
  },
  {
    id: 'galaxy-brain',
    name: 'Galaxy Brain',
    category: 'badge',
    shortTagline: 'Accepted answers in repository Discussions',
    description:
      'Awarded when a question author or repository maintainer marks your comment as the accepted answer in an eligible GitHub Discussions Q&A thread.',
    eligibilitySummary:
      'Comment marked as Accepted Answer inside a Q&A discussion on an eligible open-source repository.',
    officialRuleNote:
      'Important: GitHub disabled achievement qualification inside github.com/orgs/community discussions. Answer Q&As on individual project repositories instead.',
    metricUnit: 'accepted answers',
    tiers: [
      {
        tier: 'Default',
        threshold: 2,
        thresholdType: 'community-reported',
        label: '2 accepted answers',
      },
      {
        tier: 'Bronze',
        threshold: 8,
        thresholdType: 'community-reported',
        label: '8 accepted answers',
      },
      {
        tier: 'Silver',
        threshold: 16,
        thresholdType: 'community-reported',
        label: '16 accepted answers',
      },
      {
        tier: 'Gold',
        threshold: 32,
        thresholdType: 'community-reported',
        label: '32 accepted answers',
      },
    ],
    sources: [
      {
        label: 'GitHub Docs — Marking a comment as an answer',
        url: 'https://docs.github.com/en/discussions/managing-discussions-for-your-community/managing-discussions#marking-a-comment-as-an-answer',
      },
    ],
  },
  {
    id: 'starstruck',
    name: 'Starstruck',
    category: 'badge',
    shortTagline: 'Owned a repository that earned stars',
    description:
      'Awarded when a repository you own reaches progressive public star milestones through developer adoption.',
    eligibilitySummary:
      'Own an original public repository receiving genuine stars from community users.',
    officialRuleNote:
      'Stars on your highest-starred owned repository determine your Starstruck tier.',
    metricUnit: 'stars on top owned repo',
    tiers: [
      { tier: 'Default', threshold: 16, thresholdType: 'community-reported', label: '16 stars' },
      { tier: 'Bronze', threshold: 128, thresholdType: 'community-reported', label: '128 stars' },
      { tier: 'Silver', threshold: 512, thresholdType: 'community-reported', label: '512 stars' },
      { tier: 'Gold', threshold: 4096, thresholdType: 'community-reported', label: '4,096 stars' },
    ],
    sources: [
      {
        label: 'Community Achievements Reference',
        url: 'https://github.com/Schweinepriester/github-profile-achievements',
      },
    ],
  },
  {
    id: 'quickdraw',
    name: 'Quickdraw',
    category: 'badge',
    shortTagline: 'Closed an issue or PR within 5 minutes',
    description:
      'Single-tier badge awarded when you resolve and close an issue or pull request within five minutes of opening it.',
    eligibilitySummary: 'Issue or pull request closed within 5 minutes of creation.',
    officialRuleNote:
      'Single-tier achievement (x1 only). Because GitHub API timestamps are not directly mapped as a badge API, verify on your GitHub profile Achievements tab.',
    metricUnit: 'qualifying fast close',
    singleTier: true,
    tiers: [
      { tier: 'Default', threshold: 1, thresholdType: 'official', label: 'Close within 5 min' },
    ],
    sources: [
      {
        label: 'Community Achievements Reference',
        url: 'https://github.com/Schweinepriester/github-profile-achievements',
      },
    ],
  },
  {
    id: 'yolo',
    name: 'YOLO',
    category: 'badge',
    shortTagline: 'Merged a pull request without code review',
    description:
      'Single-tier badge awarded for merging a pull request without a completed review when repository rules allow it.',
    eligibilitySummary: 'Merge a PR without an approved review.',
    officialRuleNote:
      'Community testing shows solo self-merges with 0 requested reviewers frequently fail to trigger YOLO; requesting a teammate review and merging where permitted (without bypassing branch protection) is the standard collaborative path.',
    metricUnit: 'qualifying unreviewed merge',
    singleTier: true,
    tiers: [
      {
        tier: 'Default',
        threshold: 1,
        thresholdType: 'community-reported',
        label: 'Unreviewed merge',
      },
    ],
    sources: [
      {
        label: 'Community Achievements Reference',
        url: 'https://github.com/Schweinepriester/github-profile-achievements',
      },
    ],
  },
  {
    id: 'public-sponsor',
    name: 'Public Sponsor',
    category: 'badge',
    shortTagline: 'Publicly sponsored a maintainer via GitHub Sponsors',
    description:
      'Single-tier achievement awarded when you sponsor an open-source maintainer or organization through GitHub Sponsors with public visibility enabled.',
    eligibilitySummary:
      'One-time or monthly GitHub Sponsors contribution with public profile visibility.',
    officialRuleNote:
      'Requires real financial payment; private sponsorships do not unlock the badge.',
    metricUnit: 'public sponsorships',
    singleTier: true,
    tiers: [
      { tier: 'Default', threshold: 1, thresholdType: 'official', label: 'Public sponsorship' },
    ],
    sources: [
      {
        label: 'GitHub Docs — Sponsoring an open source contributor',
        url: 'https://docs.github.com/en/sponsors/sponsoring-open-source-contributors',
      },
    ],
  },
  {
    id: 'developer-program-member',
    name: 'GitHub Developer Program Member',
    category: 'program',
    shortTagline: 'Profile highlight for API/integration builders',
    description:
      'Official GitHub profile highlight for developers building integrations, apps, or services powered by the GitHub REST or GraphQL APIs.',
    eligibilitySummary:
      'Active GitHub account + real API integration (such as BadgeForge) + public support email + Registered Developer Agreement acceptance.',
    officialRuleNote:
      'Profile Highlight badge; requires manual agreement acceptance at github.com/developer/register.',
    metricUnit: 'registration checklist',
    singleTier: true,
    tiers: [
      { tier: 'Default', threshold: 1, thresholdType: 'official', label: 'Registered Member' },
    ],
    sources: [{ label: 'GitHub Developer Program', url: 'https://github.com/developer/register' }],
  },
  {
    id: 'campus-expert',
    name: 'GitHub Campus Expert & Education',
    category: 'program',
    shortTagline: 'Student community leader & academic program',
    description:
      'Training and leadership program for verified university students (requires Student Developer Pack, age 18+, >1 year before graduation, application & video resume).',
    eligibilitySummary:
      'Verified student status via GitHub Education + seasonal application cohort.',
    officialRuleNote:
      'Manual verification through GitHub Education; separate from automated activity achievements.',
    metricUnit: 'verification status',
    singleTier: true,
    tiers: [
      { tier: 'Default', threshold: 1, thresholdType: 'official', label: 'Accepted Cohort Member' },
    ],
    sources: [{ label: 'GitHub Campus Experts', url: 'https://education.github.com/experts' }],
  },
  {
    id: 'arctic-code-vault',
    name: 'Arctic Code Vault Contributor',
    category: 'retired',
    shortTagline: '2020 Arctic World Archive code snapshot',
    description:
      'Historical badge awarded to developers who contributed to eligible public repositories captured in the February 2, 2020 GitHub Archive Program snapshot.',
    eligibilitySummary: 'Retired one-time event (February 2020). No longer obtainable.',
    officialRuleNote: 'Included in BadgeForge solely for educational archive completeness.',
    metricUnit: 'historical snapshot',
    singleTier: true,
    tiers: [{ tier: 'Default', threshold: 1, thresholdType: 'official', label: 'Archived' }],
    retiredNote: 'Retired — awarded only for the Feb 2, 2020 archive.',
    sources: [{ label: 'GitHub Archive Program', url: 'https://archiveprogram.github.com/' }],
  },
  {
    id: 'mars-2020',
    name: 'Mars 2020 Helicopter Contributor',
    category: 'retired',
    shortTagline: 'Open-source dependencies used by NASA Ingenuity',
    description:
      'Historical badge awarded to contributors of specific open-source libraries embedded in the 2020 Mars Ingenuity helicopter mission.',
    eligibilitySummary: 'Retired one-time mission recognition. No longer obtainable.',
    officialRuleNote: 'Included for educational completeness.',
    metricUnit: 'historical mission',
    singleTier: true,
    tiers: [{ tier: 'Default', threshold: 1, thresholdType: 'official', label: 'Archived' }],
    retiredNote: 'Retired — one-time NASA JPL Ingenuity recognition.',
    sources: [{ label: 'GitHub Mars 2020 Announcement', url: 'https://github.blog/' }],
  },
  {
    id: 'unreleased-experimental',
    name: 'Open Sourcerer & Heart On Your Sleeve (Unreleased)',
    category: 'retired',
    shortTagline: 'Experimental badge assets never launched publicly',
    description:
      'Experimental GitHub achievement names occasionally seen in community lists, neither of which was rolled out as an earnable achievement on public GitHub profiles.',
    eligibilitySummary: 'Unreleased / Not currently obtainable.',
    officialRuleNote:
      'BadgeForge tracks this transparently so developers do not chase unobtainable reaction or multi-repo badges.',
    metricUnit: 'status',
    singleTier: true,
    tiers: [
      { tier: 'Default', threshold: 1, thresholdType: 'community-reported', label: 'Not Active' },
    ],
    retiredNote: 'Unreleased experimental assets — cannot be earned.',
    sources: [
      {
        label: 'Community Achievements Reference',
        url: 'https://github.com/Schweinepriester/github-profile-achievements',
      },
    ],
  },
];
