/**
 * ScenarioPanel - Scenario analysis panel
 *
 * Win probability matrix-based scenario analysis
 * showing WP changes for possible outcomes
 */
import { useMemo } from 'react';
import { analyzeScenarios } from '../utils/wpMatrix';

interface ScenarioPanelProps {
  inning: number;
  isBottom: boolean;
  outs: number;
  baseState: string;
  homeScore: number;
  awayScore: number;
}

const RUNS_LABEL: Record<number, string> = {
  0: 'No runs',
  1: '1 run',
  2: '2 runs',
  3: '3 runs',
  4: '4+ runs',
};

export default function ScenarioPanel({
  inning, isBottom, outs, baseState, homeScore, awayScore,
}: ScenarioPanelProps) {
  const analysis = useMemo(
    () => analyzeScenarios(inning, isBottom, outs, baseState, homeScore, awayScore),
    [inning, isBottom, outs, baseState, homeScore, awayScore],
  );

  if (!analysis || analysis.scenarios.length === 0) {
    return null;
  }

  const wpPct = (analysis.currentWp * 100).toFixed(1);

  // Leverage level
  const li = analysis.leverageApprox;
  let liLabel = 'Medium';
  let liColor = 'text-gray-500 dark:text-slate-400';
  if (li >= 3.0) { liLabel = 'Extreme'; liColor = 'text-red-500 dark:text-red-400'; }
  else if (li >= 2.0) { liLabel = 'Very High'; liColor = 'text-orange-500 dark:text-orange-400'; }
  else if (li >= 1.5) { liLabel = 'High'; liColor = 'text-yellow-500 dark:text-yellow-400'; }
  else if (li < 0.5) { liLabel = 'Low'; liColor = 'text-gray-400 dark:text-slate-500'; }

  // Max swing calculation
  const maxPositive = Math.max(...analysis.scenarios.map(s => s.wpaDelta));
  const maxNegative = Math.min(...analysis.scenarios.map(s => s.wpaDelta));
  const maxSwing = Math.max(Math.abs(maxPositive), Math.abs(maxNegative));

  // Inning display helpers
  const inningOrdinal = inning === 1 ? '1st' : inning === 2 ? '2nd' : inning === 3 ? '3rd' : `${inning}th`;
  const halfLabel = isBottom ? 'Bot' : 'Top';
  const outsLabel = `${outs} Out${outs !== 1 ? 's' : ''}`;

  // Runner display
  const runnerDisplay = baseState === '000'
    ? 'None'
    : baseState.split('').map((b, i) => {
        if (b === '1') {
          return i === 0 ? '1st' : i === 1 ? '2nd' : '3rd';
        }
        return '';
      }).filter(Boolean).join(', ');

  return (
    <div className="bg-gray-100 dark:bg-slate-800/80 rounded-xl border border-blue-200 dark:border-blue-900/20 p-3">
      <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">
        Scenario Analysis
        <span className="ml-1.5 text-[10px] text-gray-400 dark:text-slate-600 normal-case tracking-normal">powered by Dormammu</span>
      </h3>

      {/* Current WP + LI */}
      <div className="flex items-center justify-between mb-3 py-2 px-3 bg-gray-200 dark:bg-slate-700/50 rounded-lg">
        <div>
          <div className="text-xs text-gray-500 dark:text-slate-500">Home Win Prob.</div>
          <div className="text-2xl font-black font-mono text-gray-900 dark:text-white">{wpPct}%</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-500 dark:text-slate-500">Leverage (LI)</div>
          <div className={`text-lg font-bold font-mono ${liColor}`}>
            {li.toFixed(1)}
          </div>
          <div className={`text-[10px] ${liColor}`}>{liLabel}</div>
        </div>
      </div>

      {/* Scenario bars */}
      <div className="space-y-1.5">
        {analysis.scenarios.map((s) => {
          const wpaDeltaPct = s.wpaDelta * 100;
          const wpAfterPct = (s.wpAfter * 100).toFixed(1);
          const probPct = (s.probability * 100).toFixed(0);
          const barWidth = maxSwing > 0 ? (Math.abs(s.wpaDelta) / maxSwing) * 100 : 0;
          const isPositive = s.wpaDelta >= 0;

          const barColor = isPositive
            ? 'bg-gradient-to-r from-green-600 to-green-500'
            : 'bg-gradient-to-r from-red-600 to-red-500';

          return (
            <div key={s.runs} className="flex items-center gap-2 text-xs">
              {/* Scenario label */}
              <div className="w-16 text-gray-500 dark:text-slate-400 text-right shrink-0">
                {RUNS_LABEL[s.runs] ?? `${s.runs} runs`}
              </div>

              {/* Probability */}
              <div className="w-9 text-gray-400 dark:text-slate-500 font-mono text-right shrink-0">
                {probPct}%
              </div>

              {/* WP change bar */}
              <div className="flex-1 h-5 bg-gray-200 dark:bg-slate-700/50 rounded relative overflow-hidden">
                <div
                  className={`absolute top-0 h-full rounded ${barColor}`}
                  style={{
                    width: `${Math.max(barWidth, 2)}%`,
                    left: isPositive ? '0%' : undefined,
                    right: !isPositive ? '0%' : undefined,
                    opacity: 0.8,
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className={`font-mono font-bold text-[11px] ${
                    isPositive ? 'text-green-600 dark:text-green-300' : 'text-red-600 dark:text-red-300'
                  }`}>
                    {isPositive ? '+' : ''}{wpaDeltaPct.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Result WP */}
              <div className="w-14 text-right font-mono text-gray-700 dark:text-slate-300 shrink-0">
                {wpAfterPct}%
              </div>
            </div>
          );
        })}
      </div>

      {/* Situation summary */}
      <div className="mt-2 pt-2 border-t border-gray-200 dark:border-slate-700/50 text-[10px] text-gray-400 dark:text-slate-600 flex justify-between">
        <span>{inningOrdinal} Inn. {halfLabel} {outsLabel}</span>
        <span>Runners: {runnerDisplay}</span>
        <span>Score: {awayScore}-{homeScore}</span>
      </div>
    </div>
  );
}
