import { GameInfo } from '../types';

interface Props {
  game: GameInfo;
  onSelect: (game: GameInfo) => void;
}

const statusBadge = (status: GameInfo['statusCode'], inning: number) => {
  if (status === 'PROGRESS') return <span className="text-[10px] font-bold text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/40 px-1.5 py-0.5 rounded">LIVE {inning > 0 ? `Inn ${inning}` : ''}</span>;
  if (status === 'FINAL') return <span className="text-[10px] font-bold text-gray-500 dark:text-slate-400 bg-gray-100 dark:bg-slate-700 px-1.5 py-0.5 rounded">FINAL</span>;
  return <span className="text-[10px] font-bold text-blue-500 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded">SCHED</span>;
};

export default function GameCard({ game, onSelect }: Props) {
  const isLive = game.statusCode === 'PROGRESS';
  const isFinal = game.statusCode === 'FINAL';

  return (
    <button
      onClick={() => onSelect(game)}
      className={`w-full text-left bg-white dark:bg-slate-800/80 rounded-xl border transition hover:shadow-md active:scale-[0.99] p-3 ${
        isLive
          ? 'border-green-300 dark:border-green-700/60'
          : 'border-gray-200 dark:border-slate-700'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        {statusBadge(game.statusCode, game.currentInning)}
        {game.stadium && (
          <span className="text-[10px] text-gray-400 dark:text-slate-500 truncate max-w-[140px]">{game.stadium}</span>
        )}
      </div>

      {/* Teams + Score */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm w-10">{game.awayTeamCode}</span>
            <span className="text-[11px] text-gray-400 dark:text-slate-500 truncate max-w-[100px]">{game.awayTeamName}</span>
          </div>
          {(isLive || isFinal) && (
            <span className={`font-mono font-bold text-lg ${game.awayScore > game.homeScore ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-slate-500'}`}>
              {game.awayScore}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm w-10">{game.homeTeamCode}</span>
            <span className="text-[11px] text-gray-400 dark:text-slate-500 truncate max-w-[100px]">{game.homeTeamName}</span>
          </div>
          {(isLive || isFinal) && (
            <span className={`font-mono font-bold text-lg ${game.homeScore > game.awayScore ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-slate-500'}`}>
              {game.homeScore}
            </span>
          )}
        </div>
      </div>

      {/* Starters */}
      {(game.awayStarterName || game.homeStarterName) && !isLive && !isFinal && (
        <div className="mt-2 pt-2 border-t border-gray-100 dark:border-slate-700/50 text-[10px] text-gray-400 dark:text-slate-500">
          {game.awayStarterName} vs {game.homeStarterName}
        </div>
      )}

      {/* Description for live */}
      {game.description && isLive && (
        <div className="mt-1.5 text-[10px] text-gray-500 dark:text-slate-400 truncate">{game.description}</div>
      )}
    </button>
  );
}
