/**
 * UmpireAccuracy - Umpire call accuracy panel
 *
 * Shows called strike/ball accuracy with strike zone chart
 */
import { useState } from 'react';
import { AtBat, BoxScore } from '../types';
import { calculateUmpireAccuracy, UmpireCallDetail } from '../utils/umpireAccuracy';

interface UmpireAccuracyProps {
  atBats: AtBat[];
  boxScore?: BoxScore | null;
}

export default function UmpireAccuracy({ atBats, boxScore }: UmpireAccuracyProps) {
  const [missedOnly, setMissedOnly] = useState(false);
  const allPitches = atBats.flatMap(ab => ab.pitches);
  const result = calculateUmpireAccuracy(allPitches);

  // Split pitches by team + pitch-to-team mapping (object reference based)
  const awayPitches = atBats.filter(ab => ab.halfInning === 'top').flatMap(ab => ab.pitches);
  const homePitches = atBats.filter(ab => ab.halfInning === 'bottom').flatMap(ab => ab.pitches);
  const awayPitchSet = new Set(awayPitches);
  const awayResult = calculateUmpireAccuracy(awayPitches);
  const homeResult = calculateUmpireAccuracy(homePitches);
  const awayTeamName = boxScore?.away.teamName ?? 'Away';
  const homeTeamName = boxScore?.home.teamName ?? 'Home';

  const { totalCalled, correct, incorrect, percentage, calls } = result;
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

          {/* Called pitch dots - missed calls colored by team (Away: orange, Home: purple) */}
          {displayCalls.map((call: UmpireCallDetail, idx: number) => {
            const { pitch, isCorrect } = call;
            const cx = toSvgX(pitch.pX);
            const cy = toSvgY(pitch.pZ);
            const isAway = awayPitchSet.has(pitch);
            const fillColor = isCorrect ? '#22c55e' : isAway ? '#f97316' : '#a855f7';
            const strokeColor = isCorrect ? 'white' : isAway ? '#fde68a' : '#e9d5ff';

            return (
              <g key={idx}>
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
            {calls.filter(c => !c.isCorrect && c.pitch.description.includes('Called Strike')).length}
          </div>
          <div className="text-gray-400 dark:text-slate-600 text-[9px]">Ball&rarr;Strike</div>
        </div>
        <div>
          <div className="text-purple-400/80 text-[10px]">FN</div>
          <div className="text-purple-500 dark:text-purple-400 text-sm font-semibold mt-0.5">
            {calls.filter(c => !c.isCorrect && c.pitch.description.includes('Ball')).length}
          </div>
          <div className="text-gray-400 dark:text-slate-600 text-[9px]">Strike&rarr;Ball</div>
        </div>
      </div>

      {/* Per-team accuracy */}
      {(awayResult.totalCalled > 0 || homeResult.totalCalled > 0) && (
        <div className="grid grid-cols-2 gap-3 pt-2 mt-1 border-t border-gray-200 dark:border-slate-700/50">
          {[
            { name: awayTeamName, r: awayResult },
            { name: homeTeamName, r: homeResult },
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
                        (<span className="text-orange-500 dark:text-orange-400">FP {r.calls.filter(c => !c.isCorrect && c.pitch.description.includes('Called Strike')).length}</span>
                        <span className="mx-0.5">&middot;</span>
                        <span className="text-purple-500 dark:text-purple-400">FN {r.calls.filter(c => !c.isCorrect && c.pitch.description.includes('Ball')).length}</span>)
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
