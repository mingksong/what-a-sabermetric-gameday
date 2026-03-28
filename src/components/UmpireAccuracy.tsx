/**
 * UmpireAccuracy - Umpire call accuracy panel
 *
 * Shows called strike/ball accuracy with strike zone chart
 */
import { useState } from 'react';
import { AtBat, BoxScore, PitchDetail } from '../types';
import { calculateUmpireAccuracy, UmpireCallDetail, isCalledPitch, isPitchInZone } from '../utils/umpireAccuracy';

interface UmpireAccuracyProps {
  atBats: AtBat[];
  boxScore?: BoxScore | null;
}

export default function UmpireAccuracy({ atBats, boxScore }: UmpireAccuracyProps) {
  const [missedOnly, setMissedOnly] = useState(false);
  const allPitches = atBats.flatMap(ab => ab.pitches);
  const result = calculateUmpireAccuracy(allPitches);

  // Identify ABS-overturned pitches (umpire was wrong, ABS corrected the call)
  const absOverturnedPitchSet = new Set<PitchDetail>(
    atBats
      .filter(ab => ab.reviewDetails?.isOverturned)
      .map(ab => {
        // The challenged pitch: last called pitch, or last pitch if description was corrected
        const lastCalled = [...ab.pitches].reverse().find(p => isCalledPitch(p.description));
        return lastCalled ?? ab.pitches[ab.pitches.length - 1];
      })
      .filter(Boolean)
  );

  // Augment calls: mark ABS-overturned as incorrect + compute adjusted stats
  type AugmentedCall = UmpireCallDetail & { absOverturned: boolean };
  const augmentCalls = (r: ReturnType<typeof calculateUmpireAccuracy>): {
    totalCalled: number; correct: number; incorrect: number; percentage: number; calls: AugmentedCall[];
  } => {
    const adj: AugmentedCall[] = r.calls.map(c => ({
      ...c,
      absOverturned: absOverturnedPitchSet.has(c.pitch),
      isCorrect: absOverturnedPitchSet.has(c.pitch) ? false : c.isCorrect,
    }));
    const adjCorrect = adj.filter(c => c.isCorrect).length;
    return {
      totalCalled: r.totalCalled,
      correct: adjCorrect,
      incorrect: r.totalCalled - adjCorrect,
      percentage: r.totalCalled === 0 ? 0 : Math.round(adjCorrect / r.totalCalled * 1000) / 10,
      calls: adj,
    };
  };

  // Also collect ABS pitches NOT in the calls list (description may have been corrected by API)
  const absExtraPitches = [...absOverturnedPitchSet].filter(
    p => !result.calls.some(c => c.pitch === p)
  );
  const absCount = absOverturnedPitchSet.size;

  // FP/FN helpers (ABS-overturned pitches use zone position, not description)
  const countFP = (calls: AugmentedCall[]) => calls.filter(c => {
    if (c.isCorrect) return false;
    if (c.absOverturned) return !c.inZone; // outside zone → umpire wrongly called strike
    return c.pitch.description.includes('Called Strike');
  }).length;
  const countFN = (calls: AugmentedCall[]) => calls.filter(c => {
    if (c.isCorrect) return false;
    if (c.absOverturned) return c.inZone; // inside zone → umpire wrongly called ball
    return c.pitch.description.includes('Ball');
  }).length;

  // Split pitches by team + pitch-to-team mapping (object reference based)
  const awayPitches = atBats.filter(ab => ab.halfInning === 'top').flatMap(ab => ab.pitches);
  const homePitches = atBats.filter(ab => ab.halfInning === 'bottom').flatMap(ab => ab.pitches);
  const awayPitchSet = new Set(awayPitches);
  const awayTeamName = boxScore?.away.teamName ?? 'Away';
  const homeTeamName = boxScore?.home.teamName ?? 'Home';

  const { totalCalled, correct, incorrect, percentage, calls } = augmentCalls(result);
  const awayAdj = augmentCalls(calculateUmpireAccuracy(awayPitches));
  const homeAdj = augmentCalls(calculateUmpireAccuracy(homePitches));
  const displayCalls = missedOnly ? calls.filter(c => !c.isCorrect) : calls;

  if (totalCalled === 0) {
    return (
      <div className="flex items-center justify-center py-8 text-gray-500 dark:text-slate-500 text-sm">
        No called pitch data
      </div>
    );
  }

  const accuracyColor =
    percentage >= 90 ? '#22c55e' : percentage >= 80 ? '#facc15' : '#ef4444';

  // SVG coordinate system - zoomed in
  const svgW = 360;
  const svgH = 340;
  const margin = { top: 20, right: 20, bottom: 40, left: 20 };
  const plotW = svgW - margin.left - margin.right;
  const plotH = svgH - margin.top - margin.bottom;

  const xMin = -1.5, xMax = 1.5;
  const zMin = 0.5, zMax = 4.5;

  const toSvgX = (x: number) => margin.left + ((x - xMin) / (xMax - xMin)) * plotW;
  const toSvgY = (z: number) => margin.top + ((zMax - z) / (zMax - zMin)) * plotH;

  // Use szTop/szBot from first pitch with defaults
  const firstPitch = allPitches.find(p => p.szTop && p.szBot);
  const szTop = firstPitch?.szTop ?? 3.5;
  const szBot = firstPitch?.szBot ?? 1.5;

  const szLeft = toSvgX(-0.7083);
  const szRight = toSvgX(0.7083);
  const szTopY = toSvgY(szTop);
  const szBotY = toSvgY(szBot);

  const dotR = 8;

  // Home plate pentagon
  const plateTop = toSvgY(0.9);
  const plateMid = toSvgY(0.7);
  const plateBot = toSvgY(0.5);
  const plateLeft = toSvgX(-0.7083);
  const plateRight = toSvgX(0.7083);
  const plateCenterX = toSvgX(0);
  const platePoints = [
    `${plateLeft},${plateTop}`,
    `${plateRight},${plateTop}`,
    `${plateRight - (plateRight - plateCenterX) * 0.5},${plateMid}`,
    `${plateCenterX},${plateBot}`,
    `${plateLeft + (plateCenterX - plateLeft) * 0.5},${plateMid}`,
  ].join(' ');

  return (
    <div className="space-y-3">
      {/* Header: accuracy percentage */}
      <div className="text-center">
        <div className="text-3xl font-bold" style={{ color: accuracyColor }}>
          {percentage.toFixed(1)}%
        </div>
        <div className="text-gray-500 dark:text-slate-400 text-xs mt-0.5">
          {correct} / {totalCalled} Correct
        </div>
        {absCount > 0 && (
          <div className="text-cyan-600 dark:text-cyan-400 text-[10px] mt-0.5 font-medium">
            incl. {absCount} ABS-overturned
          </div>
        )}
      </div>

      {/* Show missed calls only toggle */}
      <div className="flex justify-center">
        <button
          onClick={() => setMissedOnly(v => !v)}
          className={`px-3 py-1 rounded-full text-xs font-bold transition ${
            missedOnly
              ? 'bg-red-700 text-white'
              : 'bg-gray-200 dark:bg-slate-700/60 text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-300 dark:hover:bg-slate-600/60'
          }`}
        >
          {missedOnly ? `Showing missed calls (${incorrect})` : 'Show missed calls only'}
        </button>
      </div>

      {/* Strike zone chart */}
      <div className="flex justify-center">
        <svg width={svgW} height={svgH}>
          <rect x={0} y={0} width={svgW} height={svgH} fill="#0f172a" rx={8} />

          {/* Strike zone box */}
          <rect
            x={szLeft} y={szTopY}
            width={szRight - szLeft} height={szBotY - szTopY}
            fill="none" stroke="#475569" strokeWidth={2}
          />

          {/* 3x3 grid */}
          {[1, 2].map(i => (
            <g key={`grid-${i}`}>
              <line
                x1={szLeft + (szRight - szLeft) * i / 3} y1={szTopY}
                x2={szLeft + (szRight - szLeft) * i / 3} y2={szBotY}
                stroke="#334155" strokeWidth={1} strokeDasharray="2,2"
              />
              <line
                x1={szLeft} y1={szTopY + (szBotY - szTopY) * i / 3}
                x2={szRight} y2={szTopY + (szBotY - szTopY) * i / 3}
                stroke="#334155" strokeWidth={1} strokeDasharray="2,2"
              />
            </g>
          ))}

          {/* Home plate pentagon */}
          <polygon
            points={platePoints}
            fill="#94a3b8" fillOpacity={0.3} stroke="#94a3b8" strokeWidth={1}
          />

          {/* Called pitch dots - missed calls colored by team (Away: orange, Home: purple), ABS: cyan */}
          {displayCalls.map((call, idx) => {
            const { pitch, isCorrect, absOverturned } = call;
            const cx = toSvgX(pitch.pX);
            const cy = toSvgY(pitch.pZ);
            const isAway = awayPitchSet.has(pitch);

            let fillColor: string, strokeColor: string;
            if (absOverturned) {
              fillColor = '#06b6d4';
              strokeColor = '#a5f3fc';
            } else if (isCorrect) {
              fillColor = '#22c55e';
              strokeColor = 'white';
            } else {
              fillColor = isAway ? '#f97316' : '#a855f7';
              strokeColor = isAway ? '#fde68a' : '#e9d5ff';
            }

            return (
              <g key={idx}>
                {absOverturned && (
                  <circle cx={cx} cy={cy} r={dotR + 3} fill="none" stroke="#06b6d4" strokeWidth={1.5} opacity={0.6} />
                )}
                <circle
                  cx={cx} cy={cy} r={dotR}
                  fill={fillColor} stroke={strokeColor} strokeWidth={1.5}
                  opacity={0.85}
                />
                {!isCorrect && (
                  <>
                    <line
                      x1={cx - 4} y1={cy - 4}
                      x2={cx + 4} y2={cy + 4}
                      stroke={strokeColor} strokeWidth={1.5}
                    />
                    <line
                      x1={cx + 4} y1={cy - 4}
                      x2={cx - 4} y2={cy + 4}
                      stroke={strokeColor} strokeWidth={1.5}
                    />
                  </>
                )}
              </g>
            );
          })}
          {/* ABS-overturned pitches not in called list (description corrected by API) */}
          {absExtraPitches.map((pitch, idx) => {
            const cx = toSvgX(pitch.pX);
            const cy = toSvgY(pitch.pZ);
            return (
              <g key={`abs-extra-${idx}`}>
                <circle cx={cx} cy={cy} r={dotR + 3} fill="none" stroke="#06b6d4" strokeWidth={1.5} opacity={0.6} />
                <circle cx={cx} cy={cy} r={dotR} fill="#06b6d4" stroke="#a5f3fc" strokeWidth={1.5} opacity={0.85} />
                <line x1={cx - 4} y1={cy - 4} x2={cx + 4} y2={cy + 4} stroke="#a5f3fc" strokeWidth={1.5} />
                <line x1={cx + 4} y1={cy - 4} x2={cx - 4} y2={cy + 4} stroke="#a5f3fc" strokeWidth={1.5} />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex justify-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <svg width={14} height={14}>
            <circle cx={7} cy={7} r={6} fill="#22c55e" stroke="white" strokeWidth={1.5} opacity={0.85} />
          </svg>
          <span className="text-gray-500 dark:text-slate-400">Correct</span>
        </div>
        <div className="flex items-center gap-1.5">
          <svg width={14} height={14}>
            <circle cx={7} cy={7} r={6} fill="#f97316" stroke="#fde68a" strokeWidth={1.5} opacity={0.85} />
            <line x1={3} y1={3} x2={11} y2={11} stroke="#fde68a" strokeWidth={1.5} />
            <line x1={11} y1={3} x2={3} y2={11} stroke="#fde68a" strokeWidth={1.5} />
          </svg>
          <span className="text-gray-500 dark:text-slate-400">Missed ({awayTeamName})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <svg width={14} height={14}>
            <circle cx={7} cy={7} r={6} fill="#a855f7" stroke="#e9d5ff" strokeWidth={1.5} opacity={0.85} />
            <line x1={3} y1={3} x2={11} y2={11} stroke="#e9d5ff" strokeWidth={1.5} />
            <line x1={11} y1={3} x2={3} y2={11} stroke="#e9d5ff" strokeWidth={1.5} />
          </svg>
          <span className="text-gray-500 dark:text-slate-400">Missed ({homeTeamName})</span>
        </div>
        {absCount > 0 && (
          <div className="flex items-center gap-1.5">
            <svg width={20} height={14}>
              <circle cx={10} cy={7} r={6} fill="#06b6d4" stroke="#a5f3fc" strokeWidth={1.5} opacity={0.85} />
              <circle cx={10} cy={7} r={9} fill="none" stroke="#06b6d4" strokeWidth={1} opacity={0.6} />
            </svg>
            <span className="text-gray-500 dark:text-slate-400">ABS Overturned</span>
          </div>
        )}
      </div>

      {/* Summary stats row */}
      <div className="grid grid-cols-5 gap-1.5 text-center pt-1">
        <div>
          <div className="text-gray-500 dark:text-slate-400 text-[10px]">Called Strikes</div>
          <div className="text-gray-900 dark:text-white text-sm font-semibold mt-0.5">
            {calls.filter(c => c.pitch.description.includes('Called Strike')).length}
          </div>
        </div>
        <div>
          <div className="text-gray-500 dark:text-slate-400 text-[10px]">Called Balls</div>
          <div className="text-gray-900 dark:text-white text-sm font-semibold mt-0.5">
            {calls.filter(c => c.pitch.description.includes('Ball')).length}
          </div>
        </div>
        <div>
          <div className="text-gray-500 dark:text-slate-400 text-[10px]">Missed</div>
          <div className="text-sm font-semibold mt-0.5" style={{ color: '#ef4444' }}>
            {incorrect}
          </div>
        </div>
        <div>
          <div className="text-orange-400/80 text-[10px]">FP</div>
          <div className="text-orange-500 dark:text-orange-400 text-sm font-semibold mt-0.5">
            {countFP(calls)}
          </div>
          <div className="text-gray-400 dark:text-slate-600 text-[9px]">Ball&rarr;Strike</div>
        </div>
        <div>
          <div className="text-purple-400/80 text-[10px]">FN</div>
          <div className="text-purple-500 dark:text-purple-400 text-sm font-semibold mt-0.5">
            {countFN(calls)}
          </div>
          <div className="text-gray-400 dark:text-slate-600 text-[9px]">Strike&rarr;Ball</div>
        </div>
      </div>

      {/* Per-team accuracy */}
      {(awayAdj.totalCalled > 0 || homeAdj.totalCalled > 0) && (
        <div className="grid grid-cols-2 gap-3 pt-2 mt-1 border-t border-gray-200 dark:border-slate-700/50">
          {[
            { name: awayTeamName, r: awayAdj },
            { name: homeTeamName, r: homeAdj },
          ].map(({ name, r }) => {
            const color = r.totalCalled === 0 ? '#94a3b8'
              : r.percentage >= 90 ? '#22c55e'
              : r.percentage >= 80 ? '#facc15'
              : '#ef4444';
            return (
              <div key={name} className="text-center">
                <div className="text-gray-500 dark:text-slate-400 text-[10px] uppercase tracking-wide">{name} batting</div>
                <div className="font-bold text-lg font-mono mt-0.5" style={{ color }}>
                  {r.totalCalled > 0 ? `${r.percentage.toFixed(1)}%` : '-'}
                </div>
                {r.totalCalled > 0 && (
                  <div className="text-gray-400 dark:text-slate-500 text-[10px]">
                    Missed <span className="text-red-500 dark:text-red-400 font-semibold">{r.incorrect}</span>
                    <span className="mx-0.5">/</span>
                    {r.totalCalled} calls
                    {r.incorrect > 0 && (
                      <span className="ml-1">
                        (<span className="text-orange-500 dark:text-orange-400">FP {countFP(r.calls)}</span>
                        <span className="mx-0.5">&middot;</span>
                        <span className="text-purple-500 dark:text-purple-400">FN {countFN(r.calls)}</span>)
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
