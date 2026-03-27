/**
 * BattedBallLog - Batted ball event log
 *
 * In play events with Statcast data (exit velo, launch angle, distance)
 * in a sortable/filterable table
 */
import { useState, useMemo } from 'react';
import { AtBat } from '../types';

interface BattedBallLogProps {
  atBats: AtBat[];
}

const TRAJECTORY_NAMES: Record<string, string> = {
  ground_ball: 'Ground Ball',
  fly_ball: 'Fly Ball',
  line_drive: 'Line Drive',
  popup: 'Pop Up',
  bunt_grounder: 'Bunt',
  bunt_popup: 'Bunt Pop',
  bunt_line_drive: 'Bunt Line',
};

const EVENT_ABBREV: Record<string, string> = {
  'Home Run': 'HR',
  'Single': '1B',
  'Double': '2B',
  'Triple': '3B',
  'Flyout': 'FO',
  'Lineout': 'LO',
  'Pop Out': 'PO',
  'Groundout': 'GO',
  'Grounded Into DP': 'GIDP',
  'Double Play': 'DP',
  'Triple Play': 'TP',
  'Fielders Choice': 'FC',
  'Fielders Choice Out': 'FC',
  'Field Error': 'E',
  'Sac Fly': 'SF',
  'Sac Bunt': 'SH',
  'Forceout': 'FO',
  'Sac Fly Double Play': 'SFDP',
  'Bunt Groundout': 'BG',
  'Bunt Pop Out': 'BPO',
  'Bunt Lineout': 'BLO',
};

function getEventAbbrev(event: string): string {
  if (EVENT_ABBREV[event]) return EVENT_ABBREV[event];
  const lower = event.toLowerCase();
  if (lower.includes('home run')) return 'HR';
  if (lower.includes('double play')) return 'DP';
  if (lower.includes('triple play')) return 'TP';
  if (lower.includes('single')) return '1B';
  if (lower.includes('double')) return '2B';
  if (lower.includes('triple')) return '3B';
  if (lower.includes('flyout') || lower.includes('fly out')) return 'FO';
  if (lower.includes('lineout') || lower.includes('line out')) return 'LO';
  if (lower.includes('pop out')) return 'PO';
  if (lower.includes('groundout') || lower.includes('ground out')) return 'GO';
  if (lower.includes('forceout') || lower.includes('force out')) return 'FO';
  if (lower.includes('sac fly')) return 'SF';
  if (lower.includes('sac bunt')) return 'SH';
  if (lower.includes('field error') || lower.includes('error')) return 'E';
  if (lower.includes('fielder')) return 'FC';
  return event.slice(0, 4);
}

function getEventBadgeStyle(event: string): string {
  const abbrev = getEventAbbrev(event);
  if (abbrev === 'HR') return 'bg-yellow-500/30 text-yellow-600 dark:text-yellow-300 border-yellow-500/50';
  if (['1B', '2B', '3B'].includes(abbrev)) return 'bg-green-500/20 text-green-600 dark:text-green-400 border-green-500/40';
  if (abbrev === 'E' || abbrev === 'FC') return 'bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/40';
  if (['SF', 'SH'].includes(abbrev)) return 'bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/40';
  if (['GIDP', 'DP', 'TP'].includes(abbrev)) return 'bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/40';
  return 'bg-gray-200 dark:bg-slate-600/30 text-gray-500 dark:text-slate-400 border-gray-300 dark:border-slate-500/40';
}

interface BattedBallEntry {
  inning: number;
  halfInning: 'top' | 'bottom';
  batterName: string;
  batterId: number;
  event: string;
  launchSpeed: number;   // mph
  launchAngle: number;   // degrees
  totalDistance: number;  // feet
  trajectory: string;
  atBatIndex: number;
}

type SortMode = 'speed' | 'distance' | 'time';
type TeamFilter = 'all' | 'away' | 'home';

export default function BattedBallLog({ atBats }: BattedBallLogProps) {
  const [sortMode, setSortMode] = useState<SortMode>('speed');
  const [teamFilter, setTeamFilter] = useState<TeamFilter>('all');

  // atBats -> BattedBallEntry[] extraction
  const allEntries = useMemo<BattedBallEntry[]>(() => {
    const result: BattedBallEntry[] = [];
    for (const ab of atBats) {
      if (ab.pitches.length === 0) continue;
      const lastPitch = ab.pitches[ab.pitches.length - 1];
      if (
        lastPitch.launchSpeed == null ||
        lastPitch.launchAngle == null ||
        lastPitch.totalDistance == null
      ) continue;
      result.push({
        inning: ab.inning,
        halfInning: ab.halfInning,
        batterName: ab.batter.name,
        batterId: ab.batter.id,
        event: ab.event,
        launchSpeed: lastPitch.launchSpeed,
        launchAngle: lastPitch.launchAngle,
        totalDistance: lastPitch.totalDistance,
        trajectory: lastPitch.trajectory ?? '',
        atBatIndex: ab.atBatIndex,
      });
    }
    return result;
  }, [atBats]);

  // Team filter + sort
  const entries = useMemo<BattedBallEntry[]>(() => {
    let filtered = allEntries;
    if (teamFilter === 'away') {
      filtered = allEntries.filter(e => e.halfInning === 'top');
    } else if (teamFilter === 'home') {
      filtered = allEntries.filter(e => e.halfInning === 'bottom');
    }

    const sorted = [...filtered];
    if (sortMode === 'speed') {
      sorted.sort((a, b) => b.launchSpeed - a.launchSpeed);
    } else if (sortMode === 'distance') {
      sorted.sort((a, b) => b.totalDistance - a.totalDistance);
    } else {
      sorted.sort((a, b) => a.atBatIndex - b.atBatIndex);
    }
    return sorted;
  }, [allEntries, sortMode, teamFilter]);

  // Summary stats (filtered entries)
  const summary = useMemo(() => {
    if (entries.length === 0) return null;

    const speeds = entries.map(e => e.launchSpeed);
    const avgSpeed = Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length * 10) / 10;
    const maxSpeedVal = Math.max(...speeds);
    const maxEntry = entries.find(e => e.launchSpeed === maxSpeedVal);
    const maxSpeedBatter = maxEntry?.batterName ?? '';

    // Barrel: EV >= 98mph && LA 26-30 degrees
    const barrelCount = entries.filter(
      e => e.launchSpeed >= 98 && e.launchAngle >= 26 && e.launchAngle <= 30
    ).length;

    return { avgSpeed, maxSpeed: maxSpeedVal, maxSpeedBatter, barrelCount };
  }, [entries]);

  // No data fallback
  if (allEntries.length === 0) {
    return (
      <div className="text-center text-gray-500 dark:text-slate-500 text-sm py-8">
        No batted ball data
        <div className="text-xs mt-1 text-gray-400 dark:text-slate-600">No in-play events or no Statcast</div>
      </div>
    );
  }

  return (
    <div className="text-gray-900 dark:text-white">
      {/* Controls: sort + team filter */}
      <div className="flex flex-wrap gap-3 mb-3 items-center">
        {/* Sort buttons */}
        <div className="flex gap-1">
          {(['speed', 'distance', 'time'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setSortMode(mode)}
              className={`px-2 py-1 rounded text-xs font-bold transition ${
                sortMode === mode
                  ? 'bg-orange-700 text-white'
                  : 'bg-gray-200 dark:bg-slate-700/60 text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-300 dark:hover:bg-slate-600/60'
              }`}
            >
              {mode === 'speed' ? 'Exit Velo' : mode === 'distance' ? 'Distance' : 'Time'}
            </button>
          ))}
        </div>

        {/* Team filter buttons */}
        <div className="flex gap-1">
          {(['all', 'away', 'home'] as const).map(f => (
            <button
              key={f}
              onClick={() => setTeamFilter(f)}
              className={`px-2 py-1 rounded text-xs font-bold transition ${
                teamFilter === f
                  ? 'bg-blue-700 text-white'
                  : 'bg-gray-200 dark:bg-slate-700/60 text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-300 dark:hover:bg-slate-600/60'
              }`}
            >
              {f === 'all' ? 'All' : f === 'away' ? 'Away' : 'Home'}
            </button>
          ))}
        </div>

        <span className="text-gray-400 dark:text-slate-600 text-xs ml-auto">{entries.length}</span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <div className="overflow-y-auto max-h-[480px]">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-white dark:bg-slate-900">
              <tr className="text-xs text-gray-500 dark:text-slate-500 uppercase tracking-wide border-b border-gray-200 dark:border-slate-700">
                <th className="py-2 px-2 text-left">Inn.</th>
                <th className="py-2 px-2 text-left">Batter</th>
                <th className="py-2 px-2 text-left">Result</th>
                <th className="py-2 px-2 text-right">EV</th>
                <th className="py-2 px-2 text-right">LA</th>
                <th className="py-2 px-2 text-right">Dist.</th>
                <th className="py-2 px-2 text-left">Type</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry, idx) => {
                const isBarrel = entry.launchSpeed >= 98 && entry.launchAngle >= 26 && entry.launchAngle <= 30;
                const rowBg = isBarrel
                  ? 'bg-yellow-50 dark:bg-yellow-500/10 border-l-2 border-l-yellow-400'
                  : idx % 2 === 0 ? 'bg-white dark:bg-slate-800/40' : 'bg-gray-50 dark:bg-slate-700/20';

                // Inning display: "3T" or "5B"
                const innDisplay = `${entry.inning}${entry.halfInning === 'top' ? 'T' : 'B'}`;

                return (
                  <tr
                    key={entry.atBatIndex}
                    className={`border-b border-gray-100 dark:border-slate-700/30 ${rowBg}`}
                  >
                    {/* Inning */}
                    <td className="py-2 px-2 text-xs text-gray-500 dark:text-slate-500 font-mono whitespace-nowrap">
                      {innDisplay}
                    </td>

                    {/* Batter */}
                    <td className="py-2 px-2">
                      <span className="text-sm text-gray-900 dark:text-white">
                        {entry.batterName}
                      </span>
                    </td>

                    {/* Result */}
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-xs font-bold border ${getEventBadgeStyle(entry.event)}`}
                        title={entry.event}
                      >
                        {getEventAbbrev(entry.event)}
                      </span>
                    </td>

                    {/* Exit Velo (mph) */}
                    <td className="py-2 px-2 text-right font-mono whitespace-nowrap">
                      <span className={entry.launchSpeed >= 95 ? 'text-red-500 dark:text-red-400 font-bold' : 'text-orange-500 dark:text-orange-300'}>
                        {Math.round(entry.launchSpeed * 10) / 10}
                        <span className="text-gray-400 dark:text-slate-500 text-xs ml-0.5">mph</span>
                      </span>
                    </td>

                    {/* Launch Angle */}
                    <td className="py-2 px-2 text-right font-mono text-gray-700 dark:text-slate-300 whitespace-nowrap">
                      {entry.launchAngle}&deg;
                    </td>

                    {/* Distance (feet) */}
                    <td className="py-2 px-2 text-right font-mono whitespace-nowrap">
                      <span className={entry.totalDistance >= 350 ? 'text-cyan-600 dark:text-cyan-400 font-bold' : 'text-cyan-500 dark:text-cyan-300'}>
                        {Math.round(entry.totalDistance)}
                        <span className="text-gray-400 dark:text-slate-500 text-xs ml-0.5">ft</span>
                      </span>
                    </td>

                    {/* Type */}
                    <td className="py-2 px-2 text-xs whitespace-nowrap">
                      <span className="text-gray-500 dark:text-slate-400">{TRAJECTORY_NAMES[entry.trajectory] ?? entry.trajectory ?? '-'}</span>
                      {isBarrel && (
                        <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded text-[10px] font-black bg-yellow-500/25 text-yellow-600 dark:text-yellow-300 border border-yellow-500/50 tracking-wide">
                          BARREL
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom summary */}
      {summary && (
        <div className="grid grid-cols-3 gap-3 text-center mt-3 pt-3 border-t border-gray-200 dark:border-slate-700/50">
          <div>
            <div className="text-gray-500 dark:text-slate-500 text-xs">Avg EV</div>
            <div className="text-orange-500 dark:text-orange-300 text-lg font-bold font-mono">{summary.avgSpeed} mph</div>
          </div>
          <div>
            <div className="text-gray-500 dark:text-slate-500 text-xs">Max EV</div>
            <div className="text-red-500 dark:text-red-400 text-lg font-bold font-mono">{Math.round(summary.maxSpeed * 10) / 10} mph</div>
            <div className="text-gray-400 dark:text-slate-500 text-[10px]">{summary.maxSpeedBatter}</div>
          </div>
          <div>
            <div className="text-gray-500 dark:text-slate-500 text-xs">Barrels</div>
            <div className="text-yellow-500 dark:text-yellow-400 text-lg font-bold font-mono">{summary.barrelCount}</div>
            <div className="text-gray-400 dark:text-slate-500 text-[10px]">EV&ge;98mph &amp; LA 26-30&deg;</div>
          </div>
        </div>
      )}
    </div>
  );
}
