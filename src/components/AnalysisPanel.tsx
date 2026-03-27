import { AtBat, BoxScore } from '../types';
import { PITCH_TYPE_NAMES } from '../utils/pitchTypes';

interface Props {
  atBats: AtBat[];
  boxScore: BoxScore | null;
}

interface PitchStat {
  count: number;
  totalSpeed: number;
  whiffs: number;
  swings: number;
}

const WHIFF_DESCS = ['Swinging Strike', 'Swinging Strike (Blocked)', 'Foul Tip'];
const SWING_DESCS = [...WHIFF_DESCS, 'Foul', 'Foul Bunt', 'In play, no out', 'In play, out(s)', 'In play, run(s)'];

export default function AnalysisPanel({ atBats, boxScore }: Props) {
  // Build pitch-type arsenal from all pitches
  const pitcherMap = new Map<string, Map<string, PitchStat>>();

  for (const ab of atBats) {
    const pid = ab.pitcher.name;
    if (!pitcherMap.has(pid)) pitcherMap.set(pid, new Map());
    const arsenal = pitcherMap.get(pid)!;

    for (const p of ab.pitches) {
      if (!p.typeCode || p.typeCode === 'UN') continue;
      if (!arsenal.has(p.typeCode)) arsenal.set(p.typeCode, { count: 0, totalSpeed: 0, whiffs: 0, swings: 0 });
      const s = arsenal.get(p.typeCode)!;
      s.count++;
      if (p.speed > 0) s.totalSpeed += p.speed;
      if (SWING_DESCS.some(d => p.description?.includes(d))) s.swings++;
      if (WHIFF_DESCS.some(d => p.description?.includes(d))) s.whiffs++;
    }
  }

  // Top WPA plays
  const topPlays = [...atBats]
    .filter(ab => ab.wpa != null && Math.abs(ab.wpa) >= 5)
    .sort((a, b) => Math.abs(b.wpa!) - Math.abs(a.wpa!))
    .slice(0, 5);

  // Scoring plays
  const scoringPlays = atBats.filter(ab => ab.isScoringPlay);

  if (atBats.length === 0) {
    return (
      <div className="text-center text-gray-400 dark:text-slate-500 text-sm py-12">
        No data yet
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Pitcher Arsenal */}
      {pitcherMap.size > 0 && (
        <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 p-3">
          <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Pitcher Arsenal</h3>
          {Array.from(pitcherMap.entries()).map(([pitcher, arsenal]) => (
            <div key={pitcher} className="mb-3 last:mb-0">
              <p className="text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">{pitcher}</p>
              <div className="space-y-1">
                {Array.from(arsenal.entries())
                  .sort((a, b) => b[1].count - a[1].count)
                  .map(([code, stat]) => {
                    const pct = Math.round((stat.count / atBats.flatMap(a => a.pitcher.name === pitcher ? a.pitches : []).filter(p => p.typeCode === code).length) * 100) || 0;
                    const usage = Math.round((stat.count / Array.from(arsenal.values()).reduce((s, v) => s + v.count, 0)) * 100);
                    const avgSpd = stat.totalSpeed > 0 ? Math.round(stat.totalSpeed / stat.count) : null;
                    const whiffRate = stat.swings > 0 ? Math.round((stat.whiffs / stat.swings) * 100) : 0;
                    void pct;
                    return (
                      <div key={code} className="flex items-center gap-2 text-[11px]">
                        <span className="w-20 text-gray-600 dark:text-slate-300 font-medium truncate">{PITCH_TYPE_NAMES[code] ?? code}</span>
                        <div className="flex-1 bg-gray-100 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: `${usage}%` }} />
                        </div>
                        <span className="w-8 text-right text-gray-500 dark:text-slate-400">{usage}%</span>
                        {avgSpd && <span className="w-12 text-right text-blue-600 dark:text-blue-300 font-mono">{avgSpd} mph</span>}
                        {whiffRate > 0 && <span className="w-12 text-right text-orange-500 font-mono">{whiffRate}% W</span>}
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Key Plays */}
      {topPlays.length > 0 && (
        <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 p-3">
          <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Key Plays by WPA</h3>
          <div className="space-y-1.5">
            {topPlays.map(ab => (
              <div key={ab.atBatIndex} className="flex items-center gap-2 text-[11px]">
                <span className="text-gray-400 dark:text-slate-500 font-mono w-8 shrink-0">
                  {ab.inning}{ab.halfInning === 'top' ? 'T' : 'B'}
                </span>
                <span className="flex-1 text-gray-700 dark:text-slate-300 truncate">
                  {ab.event} — {ab.batter.name}
                </span>
                <span className={`font-mono font-bold shrink-0 ${ab.wpa! > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {ab.wpa! > 0 ? '+' : ''}{ab.wpa!.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scoring Plays */}
      {scoringPlays.length > 0 && (
        <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 p-3">
          <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Scoring Plays</h3>
          <div className="space-y-1.5">
            {scoringPlays.map(ab => (
              <div key={ab.atBatIndex} className="text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="text-gray-400 dark:text-slate-500 font-mono w-8 shrink-0">
                    {ab.inning}{ab.halfInning === 'top' ? 'T' : 'B'}
                  </span>
                  <span className="font-bold text-red-600 dark:text-red-400">{ab.event}</span>
                  {ab.rbi > 0 && <span className="text-yellow-600 dark:text-yellow-400 font-bold">{ab.rbi} RBI</span>}
                </div>
                <div className="ml-10 text-gray-500 dark:text-slate-400 truncate">{ab.batter.name}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Team Stats from BoxScore */}
      {boxScore && (
        <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 p-3">
          <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Team Batting</h3>
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-gray-400 dark:text-slate-500">
                <th className="text-left py-0.5 font-normal">Team</th>
                <th className="text-right py-0.5 font-normal">AB</th>
                <th className="text-right py-0.5 font-normal">H</th>
                <th className="text-right py-0.5 font-normal">HR</th>
                <th className="text-right py-0.5 font-normal">K</th>
                <th className="text-right py-0.5 font-normal">BB</th>
                <th className="text-right py-0.5 font-normal">AVG</th>
              </tr>
            </thead>
            <tbody>
              {[boxScore.away, boxScore.home].map(team => (
                <tr key={team.teamName}>
                  <td className="py-0.5 font-bold text-gray-700 dark:text-slate-300">{team.teamName}</td>
                  <td className="text-right font-mono text-gray-600 dark:text-slate-400">{team.totals.atBats}</td>
                  <td className="text-right font-mono text-gray-600 dark:text-slate-400">{team.totals.hits}</td>
                  <td className="text-right font-mono text-gray-600 dark:text-slate-400">{team.totals.homeRuns}</td>
                  <td className="text-right font-mono text-gray-600 dark:text-slate-400">{team.totals.strikeOuts}</td>
                  <td className="text-right font-mono text-gray-600 dark:text-slate-400">{team.totals.baseOnBalls}</td>
                  <td className="text-right font-mono text-blue-600 dark:text-blue-300">{team.totals.avg}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
