interface Props {
  isLive: boolean;
  isPolling: boolean;
  lastUpdate: string | null;
  error: string | null;
  hasSelectedGame: boolean;
  onBack: () => void;
  onOpenSettings: () => void;
}

export default function Header({ isLive, isPolling, lastUpdate, error, hasSelectedGame, onBack, onOpenSettings }: Props) {
  return (
    <header className="bg-blue-700 dark:bg-slate-900 border-b border-blue-800 dark:border-slate-700 px-3 py-2 flex items-center gap-2">
      {hasSelectedGame && (
        <button
          onClick={onBack}
          className="text-white/80 hover:text-white text-sm px-2 py-1 rounded hover:bg-white/10 transition"
        >
          ←
        </button>
      )}

      <div className="flex items-center gap-2 flex-1 min-w-0">
        <span className="font-bold text-white text-sm tracking-tight">MLB Gameday</span>
        {isLive && (
          <span className="flex items-center gap-1 text-[10px] font-bold text-green-300">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
            LIVE
          </span>
        )}
        {isPolling && !isLive && (
          <span className="text-[10px] text-blue-200 dark:text-slate-400">polling...</span>
        )}
        {error && (
          <span className="text-[10px] text-red-300 truncate max-w-[120px]" title={error}>⚠ {error}</span>
        )}
      </div>

      <div className="flex items-center gap-1">
        {lastUpdate && (
          <span className="text-[10px] text-blue-200 dark:text-slate-500 hidden sm:block">{lastUpdate}</span>
        )}
        <button
          onClick={onOpenSettings}
          className="text-white/70 hover:text-white p-1.5 rounded hover:bg-white/10 transition"
          title="Settings"
        >
          ⚙
        </button>
      </div>
    </header>
  );
}
