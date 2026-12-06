import { motion } from 'motion/react';
import { Award, CheckCircle2, ChevronRight, Clock, HelpCircle } from 'lucide-react';
import type { EvaluatedAchievement } from '../shared/types';

export function AchievementCard({
  item,
  onSelect,
  index = 0,
}: {
  item: EvaluatedAchievement;
  onSelect: (item: EvaluatedAchievement) => void;
  index?: number;
}) {
  const { definition, verificationStatus, currentTier, nextTier, progressPercent, remainingText } =
    item;

  const badgePill =
    definition.category === 'retired'
      ? { label: 'Retired / Unreleased', cls: 'bg-slate-700/60 text-slate-300', Icon: Clock }
      : verificationStatus === 'verified'
        ? {
            label: 'Verified Unlocked',
            cls: 'bg-emerald-500/20 text-emerald-300',
            Icon: CheckCircle2,
          }
        : verificationStatus === 'estimated'
          ? { label: 'API Estimate', cls: 'bg-cyan-500/20 text-cyan-300', Icon: Award }
          : { label: 'Manual Check', cls: 'bg-amber-500/20 text-amber-300', Icon: HelpCircle };

  const PillIcon = badgePill.Icon;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.04, 0.25) }}
      onClick={() => onSelect(item)}
      className="text-left w-full rounded-xl bf-card p-5 hover:border-cyan-500/50 transition group focus:outline-none focus:ring-2 focus:ring-cyan-400"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badgePill.cls}`}
          >
            <PillIcon className="h-3 w-3" aria-hidden="true" />
            {badgePill.label}
          </span>
          <h3 className="mt-2.5 text-base font-semibold group-hover:text-cyan-300 transition">
            {definition.name}
          </h3>
          <p className="text-xs bf-muted mt-0.5">{definition.shortTagline}</p>
        </div>

        <ChevronRight
          className="h-4 w-4 bf-muted group-hover:translate-x-0.5 group-hover:text-cyan-400 transition shrink-0 mt-1"
          aria-hidden="true"
        />
      </div>

      {definition.category !== 'retired' && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="bf-muted">
              {currentTier ? `Current Tier: ${currentTier.tier}` : 'Not yet at first threshold'}
            </span>
            <span className="font-mono font-semibold text-cyan-400">{progressPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-800/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-xs bf-muted">
            {nextTier ? remainingText : currentTier ? 'All tracked thresholds met' : remainingText}
          </p>
        </div>
      )}

      {definition.retiredNote && (
        <p className="mt-4 text-xs bf-muted italic">{definition.retiredNote}</p>
      )}
    </motion.button>
  );
}
