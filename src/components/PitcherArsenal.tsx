/**
 * PitcherArsenal - Pitcher arsenal report table
 *
 * Per-pitcher pitch type usage, Whiff Rate, Chase Rate in tabular format
 */
import { useState, useMemo } from 'react';
import { AtBat, BoxScore } from '../types';
import { PITCH_TYPE_COLORS, PITCH_TYPE_NAMES } from '../utils/pitchTypes';

interface PitchTypeStats {
  typeCode: string;
  count: number;
  percentage: number;
  avgSpeed: number;
  maxSpeed: number;
  avgSpinRate: number;
  whiffRate: number | null;
  chaseRate: number | null;
}

interface PitcherInfo {
  id: number;
  name: string;
  pitchHand: string;
}

interface PitcherArsenalProps {
  atBats: AtBat[];
  boxScore: BoxScore | null;
}

function isSwing(description: string): boolean {
  return (
    description.includes('Swinging Strike') ||
    description.includes('Foul') ||
    description.includes('In play')
  );
}

function isWhiff(description: string): boolean {
  return description.includes('Swinging Strike');
}

function isInZone(pX: number, pZ: number, szBot: number, szTop: number): boolean {
  return Math.abs(pX) <= 0.7083 && pZ >= szBot && pZ <= szTop;
}

export default function PitcherArsenal({ atBats }: PitcherArsenalProps) {
  // Extract pitcher list (maintain appearance order, deduplicate)
  const pitchers = useMemo<PitcherInfo[]>(() => {
    const seen = new Set<number>();
    const result: PitcherInfo[] = [];
    for (const ab of atBats) {
      if (!seen.has(ab.pitcher.id)) {
        seen.add(ab.pitcher.id);
        result.push({
          id: ab.pitcher.id,
          name: ab.pitcher.name,
          pitchHand: ab.pitchHand,
        });
      }
    }
    return result;
  }, [atBats]);

  const [selectedPitcherId, setSelectedPitcherId] = useState<number | null>(null);

  // Auto-select first pitcher
  const activePitcherId = selectedPitcherId ?? pitchers[0]?.id ?? null;
  const activePitcher = pitchers.find(p => p.id === activePitcherId) ?? null;

  // Collect all pitches for selected pitcher
  const allPitches = useMemo(() => {
    if (activePitcherId === null) return [];
    return atBats
      .filter(ab => ab.pitcher.id === activePitcherId)
      .flatMap(ab => ab.pitches);
  }, [atBats, activePitcherId]);

  // No data fallback
  if (pitchers.length === 0 || allPitches.length === 0 || !allPitches.some(p => p.speed > 0)) {
    return (
      <div className="text-center text-gray-500 dark:text-slate-500 text-sm py-8">
        No Statcast data available
        <div className="text-xs mt-1 text-gray-400 dark:text-slate-600">This venue may not have Statcast</div>
      </div>
    );
  }

  // Aggregate by pitch type
  const pitchStats = useMemo<PitchTypeStats[]>(() => {
    const totalPitches = allPitches.length;
    const typeMap = new Map<string, {
      speeds: number[];
      spinRates: number[];
      swings: number;
      whiffs: number;
      outZoneTotal: number;
      outZoneSwings: number;
    }>();

    for (const pitch of allPitches) {
      const code = pitch.typeCode || '??';
      if (!typeMap.has(code)) {
        typeMap.set(code, { speeds: [], spinRates: [], swings: 0, whiffs: 0, outZoneTotal: 0, outZoneSwings: 0 });
      }
      const entry = typeMap.get(code)!;

      if (pitch.speed > 0) entry.speeds.push(pitch.speed);
      if (pitch.spinRate > 0) entry.spinRates.push(pitch.spinRate);

      const swing = isSwing(pitch.description);
      const whiff = isWhiff(pitch.description);
      if (swing) entry.swings++;
      if (whiff) entry.whiffs++;

      const inZone = isInZone(pitch.pX, pitch.pZ, pitch.szBot, pitch.szTop);
      if (!inZone) {
        entry.outZoneTotal++;
        if (swing) entry.outZoneSwings++;
      }
    }

    return Array.from(typeMap.entries())
      .map(([typeCode, data]) => {
        const count = allPitches.filter(p => p.typeCode === typeCode).length;
        const avgSpeed = data.speeds.length > 0
          ? data.speeds.reduce((a, b) => a + b, 0) / data.speeds.length
          : 0;
        const maxSpeed = data.speeds.length > 0 ? Math.max(...data.speeds) : 0;
        const avgSpinRate = data.spinRates.length > 0
          ? Math.round(data.spinRates.reduce((a, b) => a + b, 0) / data.spinRates.length)
          : 0;
        const whiffRate = data.swings > 0 ? (data.whiffs / data.swings) * 100 : null;
        const chaseRate = data.outZoneTotal > 0 ? (data.outZoneSwings / data.outZoneTotal) * 100 : null;

        return {
          typeCode,
          count,
          percentage: (count / totalPitches) * 100,
          avgSpeed,
          maxSpeed,
          avgSpinRate,
          whiffRate,
          chaseRate,
        };
      })
      .sort((a, b) => b.percentage - a.percentage);
  }, [allPitches]);

  // Overall summary stats
  const totalPitches = allPitches.length;
  const totalSwings = allPitches.filter(p => isSwing(p.description)).length;
  const totalWhiffs = allPitches.filter(p => isWhiff(p.description)).length;
  const totalOutZone = allPitches.filter(p => !isInZone(p.pX, p.pZ, p.szBot, p.szTop)).length;
  const totalOutZoneSwings = allPitches.filter(
    p => !isInZone(p.pX, p.pZ, p.szBot, p.szTop) && isSwing(p.description)
  ).length;
  const overallWhiff = totalSwings > 0 ? (totalWhiffs / totalSwings) * 100 : null;
  const overallChase = totalOutZone > 0 ? (totalOutZoneSwings / totalOutZone) * 100 : null;

  return (
    <div className="text-gray-900 dark:text-white">
      {/* Pitcher selection buttons */}
      <div className="flex flex-wrap gap-2 mb-4">
        {pitchers.map(pitcher => {
          const isActive = pitcher.id === activePitcherId;
          return (
            <button
              key={pitcher.id}
              onClick={() => setSelectedPitcherId(pitcher.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-300 dark:hover:bg-slate-600 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {pitcher.name}
              <span className="ml-1 text-xs opacity-75">
                ({pitcher.pitchHand === 'L' ? 'L' : 'R'})
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected pitcher summary */}
      {activePitcher && (
        <div className="flex gap-4 mb-4 bg-gray-100 dark:bg-slate-800/60 rounded-lg px-4 py-3 text-sm">
          <div>
            <span className="text-gray-500 dark:text-slate-500 text-xs uppercase tracking-wide">Pitches</span>
            <div className="font-mono font-bold text-gray-900 dark:text-white">{totalPitches}</div>
          </div>
          <div className="border-l border-gray-200 dark:border-slate-700 pl-4">
            <span className="text-gray-500 dark:text-slate-500 text-xs uppercase tracking-wide">Whiff%</span>
            <div className="font-mono font-bold text-cyan-600 dark:text-cyan-400">
              {overallWhiff !== null ? `${overallWhiff.toFixed(1)}%` : '-'}
            </div>
          </div>
          <div className="border-l border-gray-200 dark:border-slate-700 pl-4">
            <span className="text-gray-500 dark:text-slate-500 text-xs uppercase tracking-wide">Chase%</span>
            <div className="font-mono font-bold text-orange-500 dark:text-orange-400">
              {overallChase !== null ? `${overallChase.toFixed(1)}%` : '-'}
            </div>
          </div>
        </div>
      )}

      {/* Pitch type table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-500 dark:text-slate-500 uppercase tracking-wide border-b border-gray-200 dark:border-slate-700">
              <th className="py-2 px-3 text-left">Pitch</th>
              <th className="py-2 px-3 text-right">Usage</th>
              <th className="py-2 px-3 text-right">Avg Velo</th>
              <th className="py-2 px-3 text-right">Max Velo</th>
              <th className="py-2 px-3 text-right">RPM</th>
              <th className="py-2 px-3 text-right">Whiff%</th>
              <th className="py-2 px-3 text-right">Chase%</th>
            </tr>
          </thead>
          <tbody>
            {pitchStats.map((stat, idx) => {
              const color = PITCH_TYPE_COLORS[stat.typeCode] ?? '#6b7280';
              const name = PITCH_TYPE_NAMES[stat.typeCode] ?? stat.typeCode;
              const rowBg = idx % 2 === 0 ? '' : 'bg-gray-50 dark:bg-slate-700/20';

              return (
                <tr key={stat.typeCode} className={`border-b border-gray-100 dark:border-slate-700/30 ${rowBg}`}>
                  {/* Pitch */}
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className="font-mono text-gray-500 dark:text-slate-300 text-xs w-6">{stat.typeCode}</span>
                      <span className="text-gray-900 dark:text-white">{name}</span>
                    </div>
                  </td>

                  {/* Usage */}
                  <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-slate-200">
                    {stat.percentage.toFixed(1)}%
                    <span className="text-gray-400 dark:text-slate-600 text-xs ml-1">({stat.count})</span>
                  </td>

                  {/* Avg Velo */}
                  <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-slate-200">
                    {stat.avgSpeed > 0 ? (
                      <>
                        {Math.round(stat.avgSpeed)}
                        <span className="text-gray-400 dark:text-slate-500 text-xs ml-0.5">mph</span>
                      </>
                    ) : '-'}
                  </td>

                  {/* Max Velo */}
                  <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-slate-200">
                    {stat.maxSpeed > 0 ? (
                      <>
                        {Math.round(stat.maxSpeed)}
                        <span className="text-gray-400 dark:text-slate-500 text-xs ml-0.5">mph</span>
                      </>
                    ) : '-'}
                  </td>

                  {/* RPM */}
                  <td className="py-2.5 px-3 text-right font-mono text-gray-500 dark:text-slate-400">
                    {stat.avgSpinRate > 0 ? stat.avgSpinRate.toLocaleString() : '-'}
                  </td>

                  {/* Whiff% */}
                  <td className="py-2.5 px-3 text-right font-mono">
                    {stat.whiffRate !== null ? (
                      <span className={stat.whiffRate >= 30 ? 'text-green-600 dark:text-green-400' : stat.whiffRate >= 20 ? 'text-cyan-600 dark:text-cyan-400' : 'text-gray-700 dark:text-slate-300'}>
                        {stat.whiffRate.toFixed(1)}%
                      </span>
                    ) : (
                      <span className="text-gray-400 dark:text-slate-600">-</span>
                    )}
                  </td>

                  {/* Chase% */}
                  <td className="py-2.5 px-3 text-right font-mono">
                    {stat.chaseRate !== null ? (
                      <span className={stat.chaseRate >= 35 ? 'text-orange-500 dark:text-orange-400' : stat.chaseRate >= 25 ? 'text-yellow-600 dark:text-yellow-400' : 'text-gray-700 dark:text-slate-300'}>
                        {stat.chaseRate.toFixed(1)}%
                      </span>
                    ) : (
                      <span className="text-gray-400 dark:text-slate-600">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
