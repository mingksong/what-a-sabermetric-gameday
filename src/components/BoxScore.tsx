/**
 * BoxScore - Box score component
 *
 * MLB Stats API boxscore data in traditional box score format
 */
import { BoxScore as BoxScoreType, BoxScoreTeam } from '../types';

interface BoxScoreProps {
  boxScore: BoxScoreType;
  awayTeamCode?: string;
  homeTeamCode?: string;
}

export default function BoxScore({ boxScore }: BoxScoreProps) {
  return (
    <div className="space-y-4 overflow-y-auto" style={{ maxHeight: '680px' }}>
      {/* Away Team */}
      <TeamBoxScore
        team={boxScore.away}
        accentColor="blue"
        label="AWAY"
      />

      {/* Home Team */}
      <TeamBoxScore
        team={boxScore.home}
        accentColor="red"
        label="HOME"
      />

      {/* Game Info */}
      {boxScore.gameInfo.length > 0 && (
        <div className="bg-gray-100 dark:bg-slate-800/60 rounded-lg p-3">
          <h4 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Game Info</h4>
          <div className="space-y-1 text-xs text-gray-500 dark:text-slate-400">
            {boxScore.gameInfo.map((info, i) => (
              <div key={i}>
                {info.value ? (
                  <span><span className="text-gray-600 dark:text-slate-500 font-semibold">{info.label}:</span> {info.value}</span>
                ) : info.fieldList ? (
                  <div>
                    <span className="text-gray-600 dark:text-slate-500 font-semibold">{info.label}:</span>{' '}
                    {info.fieldList.map((f, j) => (
                      <span key={j}>
                        {j > 0 && ', '}
                        <span className="text-gray-700 dark:text-slate-300">{f.label}</span> {f.value}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TeamBoxScore({ team, accentColor, label }: {
  team: BoxScoreTeam;
  accentColor: 'blue' | 'red';
  label: string;
}) {
  const headerBg = accentColor === 'blue' ? 'bg-blue-50 dark:bg-blue-900/30' : 'bg-red-50 dark:bg-red-900/30';
  const headerText = accentColor === 'blue' ? 'text-blue-600 dark:text-blue-300' : 'text-red-600 dark:text-red-300';
  const borderColor = accentColor === 'blue' ? 'border-blue-200 dark:border-blue-800/30' : 'border-red-200 dark:border-red-800/30';

  return (
    <div className={`bg-gray-100 dark:bg-slate-800/80 rounded-xl border ${borderColor} overflow-hidden`}>
      {/* Team Header */}
      <div className={`${headerBg} px-3 py-2 flex items-center gap-2`}>
        <span className={`font-bold text-sm ${headerText}`}>{team.teamName}</span>
        <span className="text-xs text-gray-500 dark:text-slate-500 ml-auto">{label}</span>
      </div>

      {/* Batting Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-500 dark:text-slate-500 border-b border-gray-200 dark:border-slate-700/50">
              <th className="text-left py-1.5 px-2 w-[180px] font-normal">Batter</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">AB</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">R</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">H</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">2B</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">3B</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">HR</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">RBI</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">BB</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">SO</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">SB</th>
            </tr>
          </thead>
          <tbody>
            {team.batters.map((batter, i) => {
              const isStarter = !batter.isSubstitute;
              const hasHit = batter.stats.hits > 0;
              const hasHR = batter.stats.homeRuns > 0;
              return (
                <tr
                  key={`${batter.personId}-${i}`}
                  className={`border-b border-gray-100 dark:border-slate-800/50 hover:bg-gray-200/50 dark:hover:bg-slate-700/30 ${
                    hasHR ? 'bg-yellow-50 dark:bg-yellow-900/10' : hasHit ? 'bg-green-50 dark:bg-green-900/10' : ''
                  }`}
                >
                  <td className="py-1 px-2">
                    <div className={`flex items-center gap-1.5 ${!isStarter ? 'ml-4' : ''}`}>
                      <img
                        src={`https://midfield.mlbstatic.com/v1/people/${batter.personId}/silo/60?circle=true`}
                        alt={batter.name}
                        className="w-5 h-5 rounded-full object-cover bg-gray-200 dark:bg-slate-700 shrink-0"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                      <span className="text-gray-900 dark:text-white truncate">{batter.name}</span>
                      <span className="text-gray-500 dark:text-slate-500 shrink-0">{batter.position}</span>
                    </div>
                  </td>
                  <td className="text-center py-1 px-1 font-mono text-gray-700 dark:text-slate-300">{batter.stats.atBats}</td>
                  <td className={`text-center py-1 px-1 font-mono ${batter.stats.runs > 0 ? 'text-yellow-600 dark:text-yellow-400 font-bold' : 'text-gray-500 dark:text-slate-400'}`}>{batter.stats.runs}</td>
                  <td className={`text-center py-1 px-1 font-mono ${batter.stats.hits > 0 ? 'text-green-600 dark:text-green-400 font-bold' : 'text-gray-500 dark:text-slate-400'}`}>{batter.stats.hits}</td>
                  <td className={`text-center py-1 px-1 font-mono ${batter.stats.doubles > 0 ? 'text-blue-500 dark:text-blue-400' : 'text-gray-400 dark:text-slate-500'}`}>{batter.stats.doubles}</td>
                  <td className={`text-center py-1 px-1 font-mono ${batter.stats.triples > 0 ? 'text-blue-500 dark:text-blue-400' : 'text-gray-400 dark:text-slate-500'}`}>{batter.stats.triples}</td>
                  <td className={`text-center py-1 px-1 font-mono ${batter.stats.homeRuns > 0 ? 'text-yellow-600 dark:text-yellow-400 font-bold' : 'text-gray-400 dark:text-slate-500'}`}>{batter.stats.homeRuns}</td>
                  <td className={`text-center py-1 px-1 font-mono ${batter.stats.rbi > 0 ? 'text-orange-500 dark:text-orange-400' : 'text-gray-400 dark:text-slate-500'}`}>{batter.stats.rbi}</td>
                  <td className={`text-center py-1 px-1 font-mono ${batter.stats.baseOnBalls > 0 ? 'text-cyan-600 dark:text-cyan-400' : 'text-gray-400 dark:text-slate-500'}`}>{batter.stats.baseOnBalls}</td>
                  <td className={`text-center py-1 px-1 font-mono ${batter.stats.strikeOuts > 0 ? 'text-red-500 dark:text-red-400' : 'text-gray-400 dark:text-slate-500'}`}>{batter.stats.strikeOuts}</td>
                  <td className={`text-center py-1 px-1 font-mono ${batter.stats.stolenBases > 0 ? 'text-purple-500 dark:text-purple-400' : 'text-gray-400 dark:text-slate-500'}`}>{batter.stats.stolenBases}</td>
                </tr>
              );
            })}
            {/* Totals */}
            <tr className="border-t border-gray-300 dark:border-slate-600/50 bg-gray-200/50 dark:bg-slate-700/30 font-bold">
              <td className="py-1.5 px-2 text-gray-700 dark:text-slate-300">TOTALS</td>
              <td className="text-center py-1.5 px-1 font-mono text-gray-700 dark:text-slate-300">{team.totals.atBats}</td>
              <td className="text-center py-1.5 px-1 font-mono text-yellow-600 dark:text-yellow-400">{team.totals.runs}</td>
              <td className="text-center py-1.5 px-1 font-mono text-green-600 dark:text-green-400">{team.totals.hits}</td>
              <td className="text-center py-1.5 px-1 font-mono text-gray-700 dark:text-slate-300">{team.totals.doubles}</td>
              <td className="text-center py-1.5 px-1 font-mono text-gray-700 dark:text-slate-300">{team.totals.triples}</td>
              <td className="text-center py-1.5 px-1 font-mono text-gray-700 dark:text-slate-300">{team.totals.homeRuns}</td>
              <td className="text-center py-1.5 px-1 font-mono text-gray-700 dark:text-slate-300">{team.totals.rbi}</td>
              <td className="text-center py-1.5 px-1 font-mono text-gray-700 dark:text-slate-300">{team.totals.baseOnBalls}</td>
              <td className="text-center py-1.5 px-1 font-mono text-gray-700 dark:text-slate-300">{team.totals.strikeOuts}</td>
              <td className="text-center py-1.5 px-1 font-mono text-gray-700 dark:text-slate-300">{team.totals.stolenBases}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Pitching Table */}
      <div className="border-t border-gray-200 dark:border-slate-700/50 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-500 dark:text-slate-500 border-b border-gray-200 dark:border-slate-700/50">
              <th className="text-left py-1.5 px-2 w-[180px] font-normal">Pitcher</th>
              <th className="text-center py-1.5 px-1 w-10 font-normal">IP</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">H</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">R</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">ER</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">BB</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">SO</th>
              <th className="text-center py-1.5 px-1 w-8 font-normal">HR</th>
              <th className="text-center py-1.5 px-2 w-14 font-normal">P-S</th>
            </tr>
          </thead>
          <tbody>
            {team.pitchers.map((pitcher, i) => (
              <tr
                key={`${pitcher.personId}-${i}`}
                className="border-b border-gray-100 dark:border-slate-800/50 hover:bg-gray-200/50 dark:hover:bg-slate-700/30"
              >
                <td className="py-1 px-2">
                  <div className="flex items-center gap-1.5">
                    <img
                      src={`https://midfield.mlbstatic.com/v1/people/${pitcher.personId}/silo/60?circle=true`}
                      alt={pitcher.name}
                      className="w-5 h-5 rounded-full object-cover bg-gray-200 dark:bg-slate-700 shrink-0"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                    <span className="text-gray-900 dark:text-white truncate">{pitcher.name}</span>
                    {pitcher.stats.wins > 0 && <span className="text-green-600 dark:text-green-400 text-[10px] font-bold shrink-0">W</span>}
                    {pitcher.stats.losses > 0 && <span className="text-red-500 dark:text-red-400 text-[10px] font-bold shrink-0">L</span>}
                    {pitcher.stats.saves > 0 && <span className="text-blue-500 dark:text-blue-400 text-[10px] font-bold shrink-0">SV</span>}
                    {pitcher.stats.holds > 0 && <span className="text-cyan-600 dark:text-cyan-400 text-[10px] font-bold shrink-0">H</span>}
                    {pitcher.stats.blownSaves > 0 && <span className="text-orange-500 dark:text-orange-400 text-[10px] font-bold shrink-0">BS</span>}
                  </div>
                </td>
                <td className="text-center py-1 px-1 font-mono text-gray-700 dark:text-slate-300">{pitcher.stats.inningsPitched}</td>
                <td className={`text-center py-1 px-1 font-mono ${pitcher.stats.hits > 0 ? 'text-orange-500 dark:text-orange-400' : 'text-gray-500 dark:text-slate-400'}`}>{pitcher.stats.hits}</td>
                <td className={`text-center py-1 px-1 font-mono ${pitcher.stats.runs > 0 ? 'text-red-500 dark:text-red-400 font-bold' : 'text-gray-500 dark:text-slate-400'}`}>{pitcher.stats.runs}</td>
                <td className={`text-center py-1 px-1 font-mono ${pitcher.stats.earnedRuns > 0 ? 'text-red-500 dark:text-red-400' : 'text-gray-500 dark:text-slate-400'}`}>{pitcher.stats.earnedRuns}</td>
                <td className={`text-center py-1 px-1 font-mono ${pitcher.stats.baseOnBalls > 0 ? 'text-cyan-600 dark:text-cyan-400' : 'text-gray-500 dark:text-slate-400'}`}>{pitcher.stats.baseOnBalls}</td>
                <td className={`text-center py-1 px-1 font-mono ${pitcher.stats.strikeOuts > 0 ? 'text-green-600 dark:text-green-400 font-bold' : 'text-gray-500 dark:text-slate-400'}`}>{pitcher.stats.strikeOuts}</td>
                <td className={`text-center py-1 px-1 font-mono ${pitcher.stats.homeRuns > 0 ? 'text-yellow-600 dark:text-yellow-400' : 'text-gray-400 dark:text-slate-500'}`}>{pitcher.stats.homeRuns}</td>
                <td className="text-center py-1 px-2 font-mono text-gray-500 dark:text-slate-400">
                  {pitcher.stats.pitchesThrown}-{pitcher.stats.strikes}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
