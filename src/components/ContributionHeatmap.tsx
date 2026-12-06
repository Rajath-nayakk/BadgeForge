import { useState } from 'react';
import type { ContributionDay } from '../shared/types';

const LEVEL_COLORS: Record<ContributionDay['level'], string> = {
  0: 'fill-slate-800/70',
  1: 'fill-cyan-900',
  2: 'fill-cyan-700',
  3: 'fill-cyan-500',
  4: 'fill-emerald-400',
};

export function ContributionHeatmap({ days }: { days: ContributionDay[] }) {
  const [hovered, setHovered] = useState<ContributionDay | null>(null);

  if (days.length === 0) {
    return (
      <div className="rounded-xl bf-elevated p-6 text-center text-sm bf-muted">
        No recent contribution timeline data available for this profile.
      </div>
    );
  }

  // Organize chronologically into columns (weeks of 7 days)
  const weeks: ContributionDay[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const cell = 12;
  const gap = 3;
  const width = weeks.length * (cell + gap);
  const height = 7 * (cell + gap);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto pb-2">
        <svg
          viewBox={`0 0 ${Math.max(100, width)} ${height}`}
          className="w-full min-w-[460px] h-28"
          role="img"
          aria-label="Developer contribution activity heatmap over recent weeks"
        >
          {weeks.map((week, wIdx) =>
            week.map((day, dIdx) => (
              <rect
                key={day.date}
                x={wIdx * (cell + gap)}
                y={dIdx * (cell + gap)}
                width={cell}
                height={cell}
                rx={2.5}
                tabIndex={0}
                className={`${LEVEL_COLORS[day.level]} cursor-pointer outline-none focus:ring-2 focus:ring-cyan-400 transition-opacity hover:opacity-80`}
                aria-label={`${day.date}: ${day.count} tracked events`}
                onMouseEnter={() => setHovered(day)}
                onFocus={() => setHovered(day)}
                onMouseLeave={() => setHovered(null)}
              />
            )),
          )}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs bf-muted">
        <span>
          {hovered ? (
            <>
              <strong className="text-cyan-400">{hovered.date}</strong>: {hovered.count} activity
              event(s)
            </>
          ) : (
            'Hover or focus any square to inspect daily activity.'
          )}
        </span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={`inline-block h-2.5 w-2.5 rounded-sm ${
                lvl === 0
                  ? 'bg-slate-800'
                  : lvl === 1
                    ? 'bg-cyan-900'
                    : lvl === 2
                      ? 'bg-cyan-700'
                      : lvl === 3
                        ? 'bg-cyan-500'
                        : 'bg-emerald-400'
              }`}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
