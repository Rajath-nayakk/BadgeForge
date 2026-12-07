import { useState } from 'react';
import { Award, History, ShieldAlert } from 'lucide-react';
import { useAppContext } from '../client/AppContext';
import { AchievementCard } from '../components/AchievementCard';
import { AchievementDetailModal } from '../components/AchievementDetailModal';
import type { AchievementCategory, EvaluatedAchievement } from '../shared/types';

export function AchievementsPage() {
  const { evaluations, analytics, loading } = useAppContext();
  const [tab, setTab] = useState<AchievementCategory | 'all'>('all');
  const [selected, setSelected] = useState<EvaluatedAchievement | null>(null);

  const filtered =
    tab === 'all' ? evaluations : evaluations.filter((e) => e.definition.category === tab);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Award className="h-6 w-6 text-cyan-400" aria-hidden="true" />
            GitHub Achievements Database
          </h1>
          <p className="text-sm bf-muted mt-1">
            Official badge rules, community-reported tier thresholds, and transparent API progress
            for{' '}
            <span className="font-mono text-cyan-400">@{analytics?.user.login || 'developer'}</span>
            .
          </p>
        </div>

        <div className="inline-flex rounded-xl bf-card p-1 text-xs font-medium" role="tablist">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'badge', label: 'Active Badges' },
              { id: 'program', label: 'Programs' },
              { id: 'retired', label: 'Retired / Historical' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 transition ${
                tab === t.id
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'bf-muted hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-xs flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 text-indigo-300 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="bf-muted">
          <strong className="text-indigo-200">Truthfulness Guarantee:</strong> GitHub REST and
          GraphQL APIs do not expose a direct badge-inventory endpoint. Progress cards below clearly
          separate <em>API Estimates</em> from <em>Manual Checks</em> and never fabricate unlocked
          badges.
        </p>
      </div>

      {loading && evaluations.length === 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-40 rounded-xl bf-card" />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item, idx) => (
            <AchievementCard
              key={item.definition.id}
              item={item}
              index={idx}
              onSelect={setSelected}
            />
          ))}
        </div>
      )}

      {tab === 'retired' && (
        <div className="rounded-xl bf-card p-4 text-xs bf-muted flex items-center gap-2">
          <History className="h-4 w-4 shrink-0" aria-hidden="true" />
          Retired badges (Arctic Code Vault, Mars 2020) and unreleased experimental assets are
          displayed purely for educational history.
        </div>
      )}

      <AchievementDetailModal
        item={selected}
        username={analytics?.user.login}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
