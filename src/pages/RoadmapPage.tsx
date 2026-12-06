import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Compass, ExternalLink, Sparkles, Wrench } from 'lucide-react';
import { useAppContext } from '../client/AppContext';

export function RoadmapPage() {
  const { roadmap, loading } = useAppContext();
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');

  if (loading && !roadmap) {
    return <div className="h-64 rounded-2xl bf-card animate-pulse" />;
  }

  if (!roadmap) {
    return (
      <div className="rounded-2xl bf-card p-6 text-sm bf-muted">
        Search for a GitHub username above to generate a personalized contribution roadmap.
      </div>
    );
  }

  const actions =
    difficultyFilter === 'all'
      ? roadmap.actions
      : roadmap.actions.filter((a) => a.difficulty === difficultyFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Compass className="h-6 w-6 text-cyan-400" aria-hidden="true" />
          Personalized Achievement Roadmap
        </h1>
        <p className="text-sm bf-muted mt-1">
          Prioritized, legitimate engineering actions for{' '}
          <span className="font-mono text-cyan-400">@{roadmap.username}</span>.
        </p>
      </div>

      {roadmap.closestBadge && (
        <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 p-6 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Closest Achievable Milestone
          </div>
          <h2 className="text-xl font-bold">{roadmap.closestBadge.definition.name}</h2>
          <p className="text-sm bf-muted">{roadmap.closestBadge.remainingText}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Prioritized Contribution Queue</h2>
        <div className="flex items-center gap-2 text-xs">
          {['all', 'Quick Win', 'Moderate', 'Substantial'].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setDifficultyFilter(lvl)}
              className={`rounded-lg px-3 py-1.5 border transition ${
                difficultyFilter === lvl
                  ? 'bg-cyan-500 text-slate-950 font-semibold border-cyan-500'
                  : 'bf-card bf-muted hover:border-cyan-500/40'
              }`}
            >
              {lvl === 'all' ? 'All Difficulties' : lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {actions.map((act) => (
          <div key={act.id} className="rounded-xl bf-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 font-semibold text-cyan-300">
                  {act.difficulty}
                </span>
                <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-medium text-indigo-300">
                  {act.participation}
                </span>
              </div>
              <h3 className="text-base font-semibold">{act.title}</h3>
              <p className="text-xs bf-muted">{act.description}</p>
            </div>

            {act.actionUrl && act.actionLabel && (
              <div>
                {act.actionUrl.startsWith('/') ? (
                  <Link
                    to={act.actionUrl}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
                  >
                    {act.actionLabel}
                  </Link>
                ) : (
                  <a
                    href={act.actionUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
                  >
                    {act.actionLabel}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bf-card p-5 space-y-3">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Wrench className="h-4 w-4 text-amber-400" aria-hidden="true" />
            Repository Improvement Opportunities
          </h2>
          {roadmap.repoImprovements.length === 0 ? (
            <p className="text-xs bf-muted">
              Your top owned repositories already include licenses, topics, and Discussions.
            </p>
          ) : (
            <div className="divide-y bf-border">
              {roadmap.repoImprovements.map((item) => (
                <div key={item.repo} className="py-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono font-semibold text-cyan-400 hover:underline"
                    >
                      {item.repo}
                    </a>
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-300">
                      {item.reason}
                    </span>
                  </div>
                  <p className="bf-muted">{item.suggestion}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bf-card p-5 space-y-3">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Official Guides & Learning Resources
          </h2>
          <div className="divide-y bf-border">
            {roadmap.learningResources.map((res) => (
              <div key={res.url} className="py-3 text-xs flex items-center justify-between gap-3">
                <div>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold hover:text-cyan-400"
                  >
                    {res.title}
                  </a>
                  <p className="bf-muted mt-0.5">{res.topic}</p>
                </div>
                <ExternalLink className="h-3.5 w-3.5 bf-muted shrink-0" aria-hidden="true" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
