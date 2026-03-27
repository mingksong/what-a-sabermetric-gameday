import { PollInterval } from '../hooks/useSettings';

interface Props {
  pollInterval: PollInterval;
  onChangePollInterval: (ms: PollInterval) => void;
  onClose: () => void;
}

const INTERVALS: { label: string; value: PollInterval }[] = [
  { label: '5s', value: 5000 },
  { label: '10s', value: 10000 },
  { label: '15s', value: 15000 },
  { label: '30s', value: 30000 },
  { label: '60s', value: 60000 },
];

export default function SettingsPanel({ pollInterval, onChangePollInterval, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={onClose}>
      <div
        className="w-full bg-white dark:bg-slate-900 rounded-t-2xl p-4 space-y-4 max-w-md"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base">Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-white text-xl leading-none">×</button>
        </div>

        <div>
          <p className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Poll Interval</p>
          <div className="flex gap-2 flex-wrap">
            {INTERVALS.map(opt => (
              <button
                key={opt.value}
                onClick={() => onChangePollInterval(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  pollInterval === opt.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-gray-200 dark:border-slate-700">
          <p className="text-[11px] text-gray-400 dark:text-slate-500">
            MLB Gameday Extension — Live pitch-by-pitch tracker
          </p>
        </div>
      </div>
    </div>
  );
}
