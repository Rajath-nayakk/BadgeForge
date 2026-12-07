import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Copy,
  ExternalLink,
  FileCode2,
  GitFork,
  GitPullRequest,
  RefreshCw,
  Share2,
  Star,
  Users,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAppContext } from '../client/AppContext';
import { AchievementCard } from '../components/AchievementCard';
import { AchievementDetailModal } from '../components/AchievementDetailModal';
import { ContributionHeatmap } from '../components/ContributionHeatmap';
import { buildReadmeProgressCard, computeContributionInsights } from '../engines/analyticsHelpers';
import type { EvaluatedAchievement } from '../shared/types';

export function OverviewPage() {
  const { analytics, evaluations, loading, error, loadProfile } = useAppContext();
  const [selectedAchievement, setSelectedAchievement] = useState<EvaluatedAchievement | null>(null);
  const [repoPage, setRepoPage] = useState(1);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);

  if (loading && !analytics) {
    return (
      <div className="space-y-6 animate-pulse" aria-label="Loading GitHub analytics">
        <div className="h-32 rounded-2xl bf-card" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bf-card" />
          ))}
        </div>
        <div className="h-56 rounded-2xl bf-card" />
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 space-y-3"
      >
        <div className="flex items-center gap-2 text-red-400 font-semibold">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          Could not load GitHub profile
        </div>
        <p className="text-sm bf-muted">{error}</p>
        <button
          type="button"
          onClick={() => void loadProfile('Rajath-nayakk')}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950"
        >
          Load Default Profile (@Rajath-nayakk)
        </button>
      </div>
    );
  }

  if (!analytics) return null;

  const { user, stats, languages, repos, heatmap, recentMergedPrs, warnings } = analytics;
  const nonForkRepos = repos.filter((r) => !r.isFork);
  const pageSize = 6;
  const totalRepoPages = Math.max(1, Math.ceil(nonForkRepos.length / pageSize));
  const pagedRepos = nonForkRepos.slice((repoPage - 1) * pageSize, repoPage * pageSize);

  const shareUrl = `${window.location.origin}/?user=${encodeURIComponent(user.login)}`;
  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const copyReadmeCard = async () => {
    try {
      await navigator.clipboard.writeText(buildReadmeProgressCard(analytics, evaluations));
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 1800);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const insights = computeContributionInsights(heatmap);

  const kpis = [
    {
      label: 'Merged Pull Requests',
      value: stats.mergedPrsCount,
      sub: `${stats.externalMergedPrsCount} external in recent 25`,
      icon: GitPullRequest,
      color: 'text-cyan-400',
    },
    {
      label: 'Owned Repo Stars',
      value: stats.totalStars,
      sub: `Top repo: ${stats.maxRepoStars} stars`,
      icon: Star,
      color: 'text-amber-400',
    },
    {
      label: 'Followers & Reach',
      value: user.followers,
      sub: `${user.following} following · ${stats.totalForks} forks`,
      icon: Users,
      color: 'text-indigo-400',
    },
    {
      label: 'Issues Activity',
      value: stats.openIssuesCount + stats.closedIssuesCount,
      sub: `${stats.closedIssuesCount} closed · ${stats.openIssuesCount} open`,
      icon: GitFork,
      color: 'text-emerald-400',
    },
  ];

  const featuredBadges = evaluations.filter((e) => e.definition.category === 'badge').slice(0, 6);

  return (
    <div className="space-y-6">
      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            {warnings.map((w, idx) => (
              <p key={idx} className="bf-muted">
                {w}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Profile Header Card */}
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bf-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="flex items-start sm:items-center gap-4">
          <img
            src={user.avatarUrl}
            alt={`${user.login} avatar`}
            className="h-16 w-16 rounded-2xl border bf-border object-cover"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">{user.name || user.login}</h1>
              <a
                href={user.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs text-cyan-400 hover:underline inline-flex items-center gap-1"
              >
                @{user.login}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              {analytics.cached && (
                <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] bf-muted">
                  Cached
                </span>
              )}
            </div>
            {user.bio && <p className="text-sm bf-muted mt-1 max-w-2xl">{user.bio}</p>}
            <p className="text-xs bf-muted mt-2">
              {user.publicRepos} public repositories · Joined{' '}
              {new Date(user.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void copyShare()}
            className="inline-flex items-center gap-1.5 rounded-lg bf-elevated px-3 py-2 text-xs font-medium hover:border-cyan-500/40"
          >
            {copiedLink ? (
              <Copy className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            {copiedLink ? 'Share Link Copied' : 'Share Progress'}
          </button>
          <button
            type="button"
            onClick={() => void copyReadmeCard()}
            className="inline-flex items-center gap-1.5 rounded-lg bf-elevated px-3 py-2 text-xs font-medium hover:border-cyan-500/40"
          >
            {copiedCard ? (
              <Copy className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copiedCard ? 'README Card Copied' : 'Copy README Card'}
          </button>
          <button
            type="button"
            onClick={() => void loadProfile(user.login, true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </motion.section>

      {/* Animated KPIs */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Profile statistics">
        {kpis.map(({ label, value, sub, icon: Icon, color }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.05 }}
            className="rounded-xl bf-card p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium bf-muted">{label}</span>
              <Icon className={`h-4 w-4 ${color}`} aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold font-mono">{value.toLocaleString()}</p>
            <p className="mt-1 text-xs bf-muted">{sub}</p>
          </motion.div>
        ))}
      </section>

      {/* Contribution Heatmap + Language Chart */}
      <section className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 min-w-0 rounded-2xl bf-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Contribution Activity Heatmap</h2>
              <p className="text-xs bf-muted">
                Last 26 weeks ({stats.totalContributionsLastYear} tracked events / contributions)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-md bf-elevated px-2.5 py-1 font-mono">
                Streak: {insights.currentStreak}d
              </span>
              <span className="rounded-md bf-elevated px-2.5 py-1 font-mono">
                Best: {insights.longestStreak}d
              </span>
              <span className="rounded-md bf-elevated px-2.5 py-1 font-mono">
                Active: {insights.activeDays}d
              </span>
              <span className="rounded-md bf-elevated px-2.5 py-1 font-mono">
                Avg/wk: {insights.weeklyAverage}
              </span>
            </div>
          </div>
          <ContributionHeatmap days={heatmap} />
        </div>

        <div className="min-w-0 rounded-2xl bf-card p-5 flex flex-col">
          <h2 className="text-base font-semibold">Top Languages</h2>
          <p className="text-xs bf-muted mb-3">Across {nonForkRepos.length} owned repositories</p>
          {languages.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs bf-muted">
              No primary repository languages detected.
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={languages.slice(0, 5)}
                  layout="vertical"
                  margin={{ left: 10, right: 16 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={82}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#1e293b',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="repoCount" fill="#22d3ee" radius={[0, 6, 6, 0]} name="Repos" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Achievement Progress Snapshot */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Achievement Progress Overview</h2>
            <p className="text-xs bf-muted">
              Click any achievement card for official thresholds, eligibility rules, and next steps.
            </p>
          </div>
          <Link to="/achievements" className="text-xs font-semibold text-cyan-400 hover:underline">
            View All ({evaluations.length})
          </Link>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuredBadges.map((item, idx) => (
            <AchievementCard
              key={item.definition.id}
              item={item}
              index={idx}
              onSelect={setSelectedAchievement}
            />
          ))}
        </div>
      </section>

      {/* Owned Repositories + Recent Merged PRs */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="min-w-0 rounded-2xl bf-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Owned Repositories</h2>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                disabled={repoPage <= 1}
                onClick={() => setRepoPage((p) => Math.max(1, p - 1))}
                className="rounded bf-elevated px-2 py-1 disabled:opacity-40"
              >
                Prev
              </button>
              <span className="bf-muted">
                {repoPage}/{totalRepoPages}
              </span>
              <button
                type="button"
                disabled={repoPage >= totalRepoPages}
                onClick={() => setRepoPage((p) => Math.min(totalRepoPages, p + 1))}
                className="rounded bf-elevated px-2 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>

          <div className="divide-y bf-border">
            {pagedRepos.map((repo) => (
              <div
                key={repo.fullName}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <a
                    href={repo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-cyan-400 hover:underline truncate block"
                  >
                    {repo.name}
                  </a>
                  <p className="bf-muted truncate">
                    {repo.description || 'No description provided'}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono bf-muted">
                  {repo.language && <span>{repo.language}</span>}
                  <span>★ {repo.stars}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 rounded-2xl bf-card p-5 space-y-4">
          <h2 className="text-base font-semibold">Recent Merged Pull Requests</h2>
          {recentMergedPrs.length === 0 ? (
            <p className="text-xs bf-muted">No recent public merged pull requests found.</p>
          ) : (
            <div className="divide-y bf-border max-h-80 overflow-y-auto pr-1">
              {recentMergedPrs.slice(0, 10).map((pr) => (
                <div key={pr.url} className="py-2.5 text-xs space-y-1">
                  <a
                    href={pr.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium hover:text-cyan-400 line-clamp-1"
                  >
                    {pr.title}
                  </a>
                  <div className="flex items-center justify-between bf-muted">
                    <span className="font-mono">{pr.repository}</span>
                    <span>
                      {pr.isExternal && (
                        <span className="mr-2 rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] text-indigo-300">
                          External
                        </span>
                      )}
                      {new Date(pr.mergedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <AchievementDetailModal
        item={selectedAchievement}
        username={user.login}
        onClose={() => setSelectedAchievement(null)}
      />
    </div>
  );
}
