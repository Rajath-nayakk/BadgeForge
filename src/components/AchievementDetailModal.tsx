import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { EvaluatedAchievement } from '../shared/types';

export function AchievementDetailModal({
  item,
  username,
  onClose,
}: {
  item: EvaluatedAchievement | null;
  username?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;
  const { definition } = item;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievement-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bf-card p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 border-b bf-border pb-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-cyan-400 font-semibold">
              {definition.category === 'badge'
                ? 'Active GitHub Achievement'
                : definition.category === 'program'
                  ? 'Program & Profile Highlight'
                  : 'Historical / Unreleased Archive'}
            </p>
            <h2 id="achievement-modal-title" className="text-xl font-bold mt-1">
              {definition.name}
            </h2>
            <p className="text-sm bf-muted mt-1">{definition.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close achievement details"
            className="rounded-lg bf-elevated p-2 hover:border-cyan-500/40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bf-elevated p-3.5">
            <p className="bf-muted font-medium">Status & Evidence</p>
            <p className="mt-1 font-semibold">{item.verificationLabel}</p>
            <p className="mt-1 bf-muted">
              Evaluated: {new Date(item.evaluatedAt).toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl bf-elevated p-3.5">
            <p className="bf-muted font-medium">Eligibility Rule</p>
            <p className="mt-1">{definition.eligibilitySummary}</p>
          </div>
        </div>

        <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3.5 text-xs">
          <p className="font-semibold text-cyan-300">Official vs. Community Rules Note</p>
          <p className="mt-1 bf-muted">{definition.officialRuleNote}</p>
        </div>

        {definition.category !== 'retired' && (
          <div>
            <h3 className="text-sm font-semibold mb-2">Tiers</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {definition.tiers.map((t) => {
                const met =
                  item.currentValue >= t.threshold && item.verificationStatus !== 'manual-check';
                return (
                  <div
                    key={t.tier}
                    className={`rounded-lg p-3 border text-xs ${
                      met ? 'border-emerald-500/40 bg-emerald-500/10' : 'bf-elevated'
                    }`}
                  >
                    <p className="font-bold">{t.tier}</p>
                    <p className="bf-muted mt-0.5">{t.label}</p>
                    <span className="inline-block mt-1.5 text-[10px] uppercase tracking-wider bf-muted">
                      {t.thresholdType}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <h3 className="text-sm font-semibold mb-2">Recommended Next Actions</h3>
          <ul className="space-y-1.5 text-xs bf-muted list-disc pl-5">
            {item.recommendedActions.map((act, i) => (
              <li key={i}>{act}</li>
            ))}
          </ul>
        </div>

        <div className="border-t bf-border pt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap gap-3">
            {definition.sources.map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-cyan-400 hover:underline"
              >
                {s.label}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ))}
          </div>
          {username && definition.category !== 'retired' && (
            <a
              href={`https://github.com/${encodeURIComponent(username)}?tab=achievements`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bf-elevated px-3 py-1.5 font-medium text-cyan-300 hover:border-cyan-400/50 transition"
            >
              Verify on GitHub Profile
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
