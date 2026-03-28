/**
 * AtBatDetail - At-bat detail modal
 *
 * Shows pitcher/batter info, pitch sequence, and strike zone for selected at-bat
 */
import { AtBat } from '../types';
import StrikeZone from './StrikeZone';
import { PITCH_TYPE_NAMES } from '../utils/pitchTypes';

function getHeadshotUrl(playerId: number): string {
  return `https://midfield.mlbstatic.com/v1/people/${playerId}/silo/60?circle=true`;
}

interface AtBatDetailProps {
  atBat: AtBat;
  onClose: () => void;
}

export default function AtBatDetail({ atBat, onClose }: AtBatDetailProps) {
  const halfText = atBat.halfInning === 'top' ? 'Top' : 'Bottom';

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-blue-900/30 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <div className="text-sm text-gray-500 dark:text-slate-400">{atBat.inning}{atBat.inning === 1 ? 'st' : atBat.inning === 2 ? 'nd' : atBat.inning === 3 ? 'rd' : 'th'} {halfText}</div>
            <div className="font-bold text-lg text-gray-900 dark:text-white">{atBat.event}</div>
          </div>
          {atBat.wpa != null && (
            <div className={`text-sm font-bold px-3 py-1 rounded-full ${
              atBat.wpa > 0 ? 'bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400'
            }`}>
              WPA: {atBat.wpa > 0 ? '+' : ''}{atBat.wpa.toFixed(1)}%
            </div>
          )}
          <button onClick={onClose} className="text-gray-400 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white text-xl px-2">
            x
          </button>
        </div>

        {/* Matchup */}
        <div className="p-4 flex items-center justify-around border-b border-gray-200 dark:border-slate-700/50">
          <div className="text-center">
            <img
              src={getHeadshotUrl(atBat.batter.id)}
              alt={atBat.batter.name}
              className="w-16 h-16 rounded-full mx-auto mb-2 bg-gray-200 dark:bg-slate-700"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
            <div className="font-bold text-gray-900 dark:text-white">{atBat.batter.name}</div>
            <div className="text-xs text-gray-500 dark:text-slate-400">{atBat.batSide === 'R' ? 'RHB' : 'LHB'} Batter</div>
          </div>
          <div className="text-gray-400 dark:text-slate-500 text-sm font-bold">vs</div>
          <div className="text-center">
            <img
              src={getHeadshotUrl(atBat.pitcher.id)}
              alt={atBat.pitcher.name}
              className="w-16 h-16 rounded-full mx-auto mb-2 bg-gray-200 dark:bg-slate-700"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
            <div className="font-bold text-gray-900 dark:text-white">{atBat.pitcher.name}</div>
            <div className="text-xs text-gray-500 dark:text-slate-400">{atBat.pitchHand === 'R' ? 'RHP' : 'LHP'} Pitcher</div>
          </div>
        </div>

        {/* Content: Strike Zone + Pitch Table */}
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Strike Zone</h4>
            <StrikeZone pitches={atBat.pitches} />
          </div>

          <div>
            <h4 className="text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Pitch Sequence</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-gray-500 dark:text-slate-400 border-b border-gray-200 dark:border-slate-700">
                    <th className="py-1 px-1 text-center">#</th>
                    <th className="py-1 px-1 text-left">Type</th>
                    <th className="py-1 px-1 text-center">Velo</th>
                    <th className="py-1 px-1 text-left">Result</th>
                    <th className="py-1 px-1 text-center">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {atBat.pitches.map((p, i) => (
                    <tr key={i} className="border-b border-gray-100 dark:border-slate-700/30 hover:bg-gray-100 dark:hover:bg-slate-700/30">
                      <td className="py-1.5 px-1 text-center text-gray-500 dark:text-slate-400">{p.pitchNumber || i + 1}</td>
                      <td className="py-1.5 px-1 font-bold text-gray-900 dark:text-white">
                        {PITCH_TYPE_NAMES[p.typeCode] ?? p.typeCode}
                      </td>
                      <td className="py-1.5 px-1 text-center font-mono text-gray-700 dark:text-slate-300">
                        {p.speed ? `${Math.round(p.speed)}` : '-'}
                        <span className="text-gray-400 dark:text-slate-500 text-[10px] ml-0.5">mph</span>
                      </td>
                      <td className={`py-1.5 px-1 ${
                        p.description.includes('Ball') ? 'text-red-500 dark:text-red-400' :
                        p.description.includes('Strike') ? 'text-green-600 dark:text-green-400' :
                        p.description.includes('Foul') ? 'text-yellow-600 dark:text-yellow-400' :
                        p.description.includes('In play') ? 'text-blue-500 dark:text-blue-400' :
                        'text-gray-700 dark:text-slate-300'
                      }`}>
                        {p.description}
                      </td>
                      <td className="py-1.5 px-1 text-center text-gray-500 dark:text-slate-400">
                        {p.count.balls}-{p.count.strikes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Last pitch details */}
            {atBat.pitches.length > 0 && (() => {
              const last = atBat.pitches[atBat.pitches.length - 1];
              return (
                <div className="mt-3 text-xs text-gray-500 dark:text-slate-500 bg-gray-100 dark:bg-slate-900/50 rounded-lg p-2">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-gray-400 dark:text-slate-600">Spin Rate</span>
                      <div className="font-mono text-gray-700 dark:text-slate-300">{last.spinRate || '-'} rpm</div>
                    </div>
                    <div>
                      <span className="text-gray-400 dark:text-slate-600">V-Break</span>
                      <div className="font-mono text-gray-700 dark:text-slate-300">{last.breakVertical?.toFixed(1) || '-'}&quot;</div>
                    </div>
                    <div>
                      <span className="text-gray-400 dark:text-slate-600">H-Break</span>
                      <div className="font-mono text-gray-700 dark:text-slate-300">{last.breakHorizontal?.toFixed(1) || '-'}&quot;</div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* ABS Challenge */}
        {atBat.reviewDetails && (
          <div className="px-4 pt-3">
            <div className={`rounded-lg p-3 ${
              atBat.reviewDetails.inProgress
                ? 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/50'
                : atBat.reviewDetails.isOverturned
                  ? 'bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/50'
                  : 'bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700'
            }`}>
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                  atBat.reviewDetails.inProgress
                    ? 'bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-200'
                    : atBat.reviewDetails.isOverturned
                      ? 'bg-purple-200 dark:bg-purple-800 text-purple-800 dark:text-purple-200'
                      : 'bg-gray-200 dark:bg-slate-600 text-gray-700 dark:text-slate-300'
                }`}>
                  {atBat.reviewDetails.inProgress ? 'ABS Review In Progress' : atBat.reviewDetails.isOverturned ? 'ABS Challenge Overturned' : 'ABS Challenge Confirmed'}
                </span>
              </div>
              {atBat.reviewDetails.challengePlayer && (
                <div className="text-xs text-gray-600 dark:text-slate-400">
                  Challenged by: <span className="font-bold text-gray-800 dark:text-slate-200">{atBat.reviewDetails.challengePlayer.name}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Result */}
        <div className="p-4 border-t border-gray-200 dark:border-slate-700/50">
          <div className="text-sm text-gray-700 dark:text-slate-300">{atBat.description}</div>
          <div className="flex gap-3 mt-1">
            {atBat.rbi > 0 && (
              <span className="text-sm text-yellow-600 dark:text-yellow-400">{atBat.rbi} RBI</span>
            )}
            <span className="text-xs text-gray-500 dark:text-slate-500">
              Score: {atBat.awayScore} - {atBat.homeScore}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
