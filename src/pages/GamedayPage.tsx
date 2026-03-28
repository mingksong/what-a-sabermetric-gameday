import { useState, useEffect, useCallback } from 'react';
import { useMlbRelay } from '../hooks/useMlbRelay';
import { useMlbSchedule } from '../hooks/useMlbSchedule';
import { useSettings } from '../hooks/useSettings';
import { PITCH_TYPE_NAMES } from '../utils/pitchTypes';
import { AtBat, GameInfo } from '../types';
import Header from '../components/Header';
import GameCard from '../components/GameCard';
import StrikeZone from '../components/StrikeZone';
import WinProbChart from '../components/WinProbChart';
import AtBatDetail from '../components/AtBatDetail';
import ScenarioPanel from '../components/ScenarioPanel';
import BoxScore from '../components/BoxScore';
import UmpireAccuracy from '../components/UmpireAccuracy';
import AnalysisPanel from '../components/AnalysisPanel';
import SettingsPanel from '../components/SettingsPanel';

const getTodayET = (): string => {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/New_York' });
};

const shiftDate = (dateStr: string, days: number): string => {
  const dt = new Date(dateStr + 'T12:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().split('T')[0];
};

const formatDateDisplay = (date: string): string => {
  const dt = new Date(date + 'T12:00:00');
  return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

const getAtBatStyle = (ab: AtBat): string => {
  if (ab.isScoringPlay) return 'border-l-4 border-red-500 bg-red-100 dark:bg-red-900/20';
  if (ab.event === 'Home Run') return 'border-l-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20';
  if (['Single', 'Double', 'Triple'].includes(ab.event)) return 'border-l-4 border-green-500 bg-green-50 dark:bg-green-900/20';
  if (['Strikeout', 'Strikeout Double Play'].includes(ab.event)) return 'border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-900/20';
  if (ab.event === 'Walk' || ab.event === 'Hit By Pitch') return 'border-l-4 border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20';
  return 'border-l-4 border-gray-300 dark:border-slate-600 bg-gray-50 dark:bg-slate-800/30';
};

const getWpaBadgeClass = (wpa?: number): string => {
  if (wpa == null) return 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-slate-400';
  if (wpa > 0) return 'bg-green-100 dark:bg-green-900/60 text-green-700 dark:text-green-300 border border-green-300 dark:border-green-700/50';
  return 'bg-red-100 dark:bg-red-900/60 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-700/50';
};

type MainTab = 'schedule' | 'live' | 'boxscore' | 'analysis' | 'umpire';

export default function GamedayPage() {
  const { pollInterval, updatePollInterval } = useSettings();
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [selectedGame, setSelectedGame] = useState<GameInfo | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayET());
  const [autoScroll, setAutoScroll] = useState(true);
  const [inningFilter, setInningFilter] = useState<number | null>(null);
  const [selectedAtBat, setSelectedAtBat] = useState<AtBat | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>('live');
  const [showSettings, setShowSettings] = useState(false);

  const { games, isLoading: scheduleLoading, error: scheduleError, fetchSchedule } = useMlbSchedule();
  const {
    atBats, currentAtBat, isPolling, isLive, gameEnded, error,
    lastUpdate, currentInning, currentHalf, scoreboard, boxScore, stopPolling,
  } = useMlbRelay(selectedGameId, pollInterval);

  useEffect(() => {
    if (selectedDate) fetchSchedule(selectedDate);
  }, [selectedDate, fetchSchedule]);

  useEffect(() => {
    if (autoScroll && atBats.length > 0) {
      const container = document.getElementById('atbats-container');
      if (container) container.scrollTop = container.scrollHeight;
    }
  }, [atBats, autoScroll]);

  const handleSelectGame = useCallback((game: GameInfo) => {
    setSelectedGame(game);
    setSelectedGameId(game.gameId);
    setActiveTab('live');
  }, []);

  const handleBack = useCallback(() => {
    stopPolling();
    setSelectedGameId(null);
    setSelectedGame(null);
  }, [stopPolling]);

  const sortedGames = [...games].sort((a, b) =>
    (a.gameDateTime || '').localeCompare(b.gameDateTime || '')
  );

  const homeScore = scoreboard?.totals.home.runs ?? selectedGame?.homeScore ?? 0;
  const awayScore = scoreboard?.totals.away.runs ?? selectedGame?.awayScore ?? 0;
  const outs = scoreboard?.outs ?? 0;
  const balls = scoreboard?.balls ?? 0;
  const strikes = scoreboard?.strikes ?? 0;

  const TABS: { key: MainTab; label: string }[] = [
    { key: 'live', label: 'Live' },
    { key: 'boxscore', label: 'Box' },
    { key: 'analysis', label: 'Analysis' },
    { key: 'umpire', label: 'Umpire' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white">
      <Header
        isLive={isLive}
        isPolling={isPolling}
        lastUpdate={lastUpdate ? lastUpdate.toLocaleTimeString() : null}
        error={error}
        hasSelectedGame={!!selectedGameId}
        onBack={handleBack}
        onOpenSettings={() => setShowSettings(true)}
      />

      {/* ===== SCHEDULE VIEW ===== */}
      {!selectedGameId && (
        <div className="p-3 space-y-3">
          {/* Date Navigation */}
          <div className="flex items-center justify-between bg-white dark:bg-slate-800/80 rounded-xl p-3 border border-gray-200 dark:border-slate-700">
            <button
              onClick={() => setSelectedDate(d => shiftDate(d, -1))}
              className="px-3 py-1.5 rounded-lg text-sm bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-slate-300"
            >
              ← Prev
            </button>
            <span className="font-bold text-sm text-gray-900 dark:text-white">
              {formatDateDisplay(selectedDate)}
            </span>
            <button
              onClick={() => setSelectedDate(d => shiftDate(d, 1))}
              className="px-3 py-1.5 rounded-lg text-sm bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-slate-300"
            >
              Next →
            </button>
          </div>

          {scheduleError && (
            <div className="p-3 bg-red-100 dark:bg-red-900/50 border border-red-300 dark:border-red-700 rounded-lg text-red-700 dark:text-red-300 text-sm">
              {scheduleError}
            </div>
          )}

          {scheduleLoading && (
            <div className="text-center py-12">
              <span className="animate-spin inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
              <p className="text-gray-500 dark:text-slate-400 mt-3 text-sm">Loading schedule...</p>
            </div>
          )}

          {!scheduleLoading && games.length === 0 && (
            <div className="text-center text-gray-500 dark:text-slate-500 py-12 text-sm">
              No MLB games on {formatDateDisplay(selectedDate)}
            </div>
          )}

          {!scheduleLoading && sortedGames.length > 0 && (
            <div className="space-y-2">
              {sortedGames.map(game => (
                <GameCard key={game.gameId} game={game} onSelect={handleSelectGame} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===== LIVE VIEW ===== */}
      {selectedGameId && selectedGame && (
        <div className="space-y-0">
          {/* Compact Scoreboard */}
          <div className="bg-white dark:bg-slate-800/90 border-b border-gray-200 dark:border-slate-700 p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{selectedGame.awayTeamCode}</span>
                  <span className="font-mono font-bold text-xl text-blue-600 dark:text-blue-400">{awayScore}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{selectedGame.homeTeamCode}</span>
                  <span className="font-mono font-bold text-xl text-red-600 dark:text-red-400">{homeScore}</span>
                </div>
              </div>
              <div className="text-center px-4">
                <div className="text-xs text-gray-500 dark:text-slate-400 font-mono">
                  {currentHalf === 'TOP' ? '▲' : '▼'} {currentInning}
                </div>
                {/* B-S-O */}
                <div className="flex gap-2 mt-1 text-xs font-mono">
                  <span className="text-green-600 dark:text-green-400">B{balls}</span>
                  <span className="text-yellow-600 dark:text-yellow-400">S{strikes}</span>
                  <span className="text-red-600 dark:text-red-400">O{outs}</span>
                </div>
                {gameEnded && <div className="text-purple-600 dark:text-purple-400 font-bold text-[10px] mt-0.5">FINAL</div>}
              </div>
            </div>

            {/* Linescore */}
            {scoreboard && scoreboard.innings.length > 0 && (
              <div className="overflow-x-auto mt-2 pt-2 border-t border-gray-200 dark:border-slate-700/50">
                <table className="w-full text-[10px]">
                  <thead>
                    <tr className="text-gray-400 dark:text-slate-500">
                      <th className="text-left py-0.5 pr-2 w-10 font-normal">Team</th>
                      {scoreboard.innings.map(inn => (
                        <th key={inn.num} className="text-center py-0.5 px-0.5 min-w-[16px] font-normal">{inn.num}</th>
                      ))}
                      <th className="text-center py-0.5 px-1 font-bold border-l border-gray-300 dark:border-slate-600 min-w-[20px]">R</th>
                      <th className="text-center py-0.5 px-1 font-bold min-w-[20px]">H</th>
                      <th className="text-center py-0.5 px-1 font-bold min-w-[20px]">E</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-0.5 pr-2 text-blue-600 dark:text-blue-300 font-bold">{selectedGame.awayTeamCode}</td>
                      {scoreboard.innings.map(inn => (
                        <td key={inn.num} className={`text-center py-0.5 px-0.5 font-mono ${inn.away.runs > 0 ? 'text-yellow-600 dark:text-yellow-400 font-bold' : 'text-gray-400 dark:text-slate-500'}`}>
                          {inn.away.runs}
                        </td>
                      ))}
                      <td className="text-center py-0.5 px-1 font-bold text-blue-600 dark:text-blue-400 border-l border-gray-300 dark:border-slate-600 font-mono">{scoreboard.totals.away.runs}</td>
                      <td className="text-center py-0.5 px-1 text-gray-600 dark:text-slate-300 font-mono">{scoreboard.totals.away.hits}</td>
                      <td className="text-center py-0.5 px-1 text-gray-600 dark:text-slate-300 font-mono">{scoreboard.totals.away.errors}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 pr-2 text-red-600 dark:text-red-300 font-bold">{selectedGame.homeTeamCode}</td>
                      {scoreboard.innings.map(inn => (
                        <td key={inn.num} className={`text-center py-0.5 px-0.5 font-mono ${inn.home.runs > 0 ? 'text-yellow-600 dark:text-yellow-400 font-bold' : 'text-gray-400 dark:text-slate-500'}`}>
                          {inn.home.runs}
                        </td>
                      ))}
                      <td className="text-center py-0.5 px-1 font-bold text-red-600 dark:text-red-400 border-l border-gray-300 dark:border-slate-600 font-mono">{scoreboard.totals.home.runs}</td>
                      <td className="text-center py-0.5 px-1 text-gray-600 dark:text-slate-300 font-mono">{scoreboard.totals.home.hits}</td>
                      <td className="text-center py-0.5 px-1 text-gray-600 dark:text-slate-300 font-mono">{scoreboard.totals.home.errors}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Tab Bar */}
          <div className="flex bg-white dark:bg-slate-800/80 border-b border-gray-200 dark:border-slate-700">
            {TABS.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 px-2 py-2 text-xs font-bold transition ${
                  activeTab === tab.key
                    ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-3">
            {activeTab === 'live' && (
              <div className="space-y-3">
                {/* Current At-Bat */}
                {currentAtBat && (
                  <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 p-3">
                    <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Current At-Bat</h3>
                    <div className="flex items-center gap-3 mb-2">
                      <img
                        src={`https://midfield.mlbstatic.com/v1/people/${currentAtBat.batter.id}/silo/60?circle=true`}
                        alt={currentAtBat.batter.name}
                        className="w-10 h-10 rounded-full object-cover bg-gray-200 dark:bg-slate-700"
                        onError={e => { (e.target as HTMLImageElement).src = 'https://midfield.mlbstatic.com/v1/people/0/silo/60?circle=true'; }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm truncate">{currentAtBat.batter.name}</div>
                        <div className="text-xs text-gray-500 dark:text-slate-400">
                          {currentAtBat.batSide === 'R' ? 'RHB' : currentAtBat.batSide === 'L' ? 'LHB' : 'SHB'}
                          {' vs '}
                          {currentAtBat.pitcher.name} ({currentAtBat.pitchHand === 'R' ? 'RHP' : 'LHP'})
                        </div>
                      </div>
                    </div>
                    <StrikeZone pitches={currentAtBat.pitches} compact />
                    {/* Pitch Sequence Mini */}
                    {currentAtBat.pitches.length > 0 && (
                      <div className="mt-2 space-y-0.5 max-h-[120px] overflow-y-auto">
                        {currentAtBat.pitches.map(p => (
                          <div key={p.pitchNumber} className="flex items-center gap-1 text-[11px] py-0.5 px-1.5 bg-gray-50 dark:bg-slate-700/40 rounded">
                            <span className="text-gray-400 dark:text-slate-500 w-3 text-right font-mono">{p.pitchNumber}</span>
                            <span className="text-gray-700 dark:text-slate-300 w-14">{PITCH_TYPE_NAMES[p.typeCode] ?? p.typeCode}</span>
                            <span className="text-blue-600 dark:text-blue-300 font-mono w-12">{p.speed > 0 ? `${Math.round(p.speed)} mph` : '-'}</span>
                            <span className="text-gray-500 dark:text-slate-400 flex-1 truncate">{p.description}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Scenario Panel */}
                <ScenarioPanel
                  inning={currentInning}
                  isBottom={currentHalf === 'BOTTOM'}
                  outs={outs}
                  baseState={scoreboard?.baseState ?? '000'}
                  homeScore={homeScore}
                  awayScore={awayScore}
                />

                {/* Win Probability */}
                <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 p-3">
                  <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Win Probability</h3>
                  <WinProbChart
                    atBats={atBats}
                    homeTeamName={selectedGame.homeTeamCode}
                    awayTeamName={selectedGame.awayTeamCode}
                    onAtBatClick={setSelectedAtBat}
                  />
                </div>

                {/* Play-by-Play */}
                <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Play-by-Play</h3>
                    <label className="flex items-center gap-1 text-[10px] text-gray-400 dark:text-slate-500 cursor-pointer">
                      <input type="checkbox" checked={autoScroll} onChange={e => setAutoScroll(e.target.checked)} className="rounded w-3 h-3" />
                      Auto-scroll
                    </label>
                  </div>
                  {/* Inning Filter */}
                  {atBats.length > 0 && (() => {
                    const innings = [...new Set(atBats.map(ab => ab.inning))].sort((a, b) => a - b);
                    const scoringInnings = new Set(
                      atBats.filter(ab => ab.isScoringPlay).map(ab => ab.inning)
                    );
                    return (
                      <div className="flex flex-wrap gap-1 mb-2">
                        <button
                          onClick={() => setInningFilter(null)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                            inningFilter == null
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600'
                          }`}
                        >
                          All
                        </button>
                        {innings.map(inn => (
                          <button
                            key={inn}
                            onClick={() => setInningFilter(prev => prev === inn ? null : inn)}
                            className={`relative px-2 py-0.5 rounded text-[10px] font-bold transition ${
                              inningFilter === inn
                                ? 'bg-blue-600 text-white'
                                : inn === currentInning
                                  ? 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 ring-1 ring-blue-400 dark:ring-blue-500'
                                  : 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600'
                            }`}
                          >
                            {inn}
                            {scoringInnings.has(inn) && (
                              <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
                            )}
                          </button>
                        ))}
                      </div>
                    );
                  })()}

                  <div id="atbats-container" className="overflow-y-auto space-y-1 pr-1" style={{ maxHeight: '400px' }}>
                    {atBats.length === 0 ? (
                      <div className="text-center text-gray-400 dark:text-slate-500 py-8 text-sm">
                        {isPolling ? 'Loading...' : gameEnded ? 'Game Over' : 'Waiting for data'}
                      </div>
                    ) : (
                      (inningFilter != null ? atBats.filter(ab => ab.inning === inningFilter) : atBats).map(ab => (
                        <div
                          key={ab.atBatIndex}
                          className={`p-2 rounded-lg cursor-pointer hover:brightness-110 transition-all ${getAtBatStyle(ab)}`}
                          onClick={() => setSelectedAtBat(ab)}
                        >
                          <div className="flex items-start gap-1.5">
                            <span className="text-[10px] text-gray-400 dark:text-slate-500 w-6 shrink-0 font-mono pt-0.5">
                              {ab.inning}{ab.halfInning === 'top' ? 'T' : 'B'}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span className="font-bold text-xs">{ab.event}</span>
                                {ab.pitches.length > 0 && <span className="text-[10px] text-gray-400 dark:text-slate-500">{ab.pitches.length}P</span>}
                                {ab.wpa != null && (
                                  <span className={`text-[10px] px-1 py-0.5 rounded font-mono ${getWpaBadgeClass(ab.wpa)}`}>
                                    WPA {ab.wpa > 0 ? '+' : ''}{ab.wpa.toFixed(1)}%
                                  </span>
                                )}
                                {ab.rbi > 0 && (
                                  <span className="text-[10px] bg-yellow-200 dark:bg-yellow-600/50 text-yellow-800 dark:text-yellow-300 px-1 py-0.5 rounded">
                                    {ab.rbi} RBI
                                  </span>
                                )}
                                {ab.reviewDetails && (
                                  <span className={`text-[10px] px-1 py-0.5 rounded font-mono ${
                                    ab.reviewDetails.inProgress
                                      ? 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-700 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-700/50'
                                      : ab.reviewDetails.isOverturned
                                        ? 'bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700/50'
                                        : 'bg-gray-200 dark:bg-slate-600 text-gray-600 dark:text-slate-300 border border-gray-300 dark:border-slate-500'
                                  }`}>
                                    {ab.reviewDetails.inProgress ? 'ABS Review...' : ab.reviewDetails.isOverturned ? 'ABS Overturned' : 'ABS Confirmed'}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-gray-500 dark:text-slate-400 mt-0.5">
                                {ab.batter.name} vs {ab.pitcher.name}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'boxscore' && (
              <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 p-3">
                {boxScore ? (
                  <BoxScore boxScore={boxScore} />
                ) : (
                  <div className="text-center text-gray-400 dark:text-slate-500 text-sm py-12">
                    {isPolling ? 'Loading box score...' : 'No data available'}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'analysis' && (
              <AnalysisPanel atBats={atBats} boxScore={boxScore} />
            )}

            {activeTab === 'umpire' && (
              <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 p-3">
                <UmpireAccuracy atBats={atBats} boxScore={boxScore} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* At-Bat Detail Modal */}
      {selectedAtBat && (
        <AtBatDetail atBat={selectedAtBat} onClose={() => setSelectedAtBat(null)} />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsPanel
          pollInterval={pollInterval}
          onChangePollInterval={updatePollInterval}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
