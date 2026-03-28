/**
 * useMlbRelay - MLB Stats API real-time polling hook
 *
 * Polls MLB live feed + winProbability for play-by-play,
 * per-pitch details, and win probability.
 * Direct fetch to https://statsapi.mlb.com (no proxy needed in extension).
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { AtBat, PitchDetail, Scoreboard, BoxScore, BoxScoreBatter, BoxScorePitcher, BoxScoreTeam } from '../types';

// ── MLB API internal types ──
interface MlbPlayEvent {
  isPitch: boolean;
  pitchNumber?: number;
  details: {
    description: string;
    type?: { code: string; description: string };
  };
  pitchData?: {
    startSpeed: number;
    endSpeed: number;
    zone: number;
    strikeZoneTop: number;
    strikeZoneBottom: number;
    coordinates: { pX: number; pZ: number };
    breaks: {
      spinRate: number;
      breakVertical: number;
      breakHorizontal: number;
    };
  };
  count?: { balls: number; strikes: number; outs: number };
  hitData?: {
    launchSpeed: number;
    launchAngle: number;
    totalDistance: number;
    trajectory: string;
    hardness: string;
    location: string;
    coordinates: { coordX: number; coordY: number };
  };
}

interface MlbPlay {
  result: {
    type: string;
    event: string;
    eventType: string;
    description: string;
    rbi: number;
    awayScore: number;
    homeScore: number;
  };
  about: {
    atBatIndex: number;
    halfInning: 'top' | 'bottom';
    inning: number;
    isComplete: boolean;
    isScoringPlay: boolean;
    hasReview?: boolean;
  };
  matchup: {
    batter: { id: number; fullName: string };
    pitcher: { id: number; fullName: string };
    batSide: { code: string };
    pitchHand: { code: string };
  };
  reviewDetails?: {
    isOverturned: boolean;
    inProgress: boolean;
    reviewType: string;
    challengeTeamId: number;
    player?: { id: number; fullName: string; link: string };
  };
  playEvents?: MlbPlayEvent[];
}

interface MlbWpEntry {
  atBatIndex: number;
  about: { atBatIndex: number };
  homeTeamWinProbability: number;
  awayTeamWinProbability: number;
  homeTeamWinProbabilityAdded: number;
}

interface MlbLinescore {
  innings: Array<{
    num: number;
    away: { runs?: number; hits?: number; errors?: number };
    home: { runs?: number; hits?: number; errors?: number };
  }>;
  teams: {
    away: { runs?: number; hits?: number; errors?: number };
    home: { runs?: number; hits?: number; errors?: number };
  };
  offense?: {
    first?: { id: number };
    second?: { id: number };
    third?: { id: number };
  };
  currentInning?: number;
  inningHalf?: string;
  outs?: number;
  balls?: number;
  strikes?: number;
}

interface MlbLiveFeed {
  gameData: {
    status: { abstractGameState: string; detailedState: string };
    teams: {
      away: { name: string; abbreviation: string };
      home: { name: string; abbreviation: string };
    };
  };
  liveData: {
    plays: { allPlays: MlbPlay[] };
    linescore: MlbLinescore;
    boxscore?: any; // raw MLB boxscore - parsed manually
  };
}

// ── Helper: MlbPlay → AtBat ──
function toAtBat(play: MlbPlay, wpMap: Map<number, MlbWpEntry>): AtBat {
  const pitches: PitchDetail[] = (play.playEvents || [])
    .filter(ev => ev.isPitch && ev.pitchData)
    .map(ev => {
      const pd = ev.pitchData!;
      const brk = pd.breaks || { spinRate: 0, breakVertical: 0, breakHorizontal: 0 };
      const cnt = ev.count || { balls: 0, strikes: 0, outs: 0 };
      return {
        pitchNumber: ev.pitchNumber ?? 0,
        description: ev.details.description,
        typeCode: ev.details.type?.code ?? '??',
        typeName: ev.details.type?.description ?? 'Unknown',
        speed: pd.startSpeed,
        endSpeed: pd.endSpeed,
        zone: pd.zone,
        pX: pd.coordinates.pX,
        pZ: pd.coordinates.pZ,
        szTop: pd.strikeZoneTop,
        szBot: pd.strikeZoneBottom,
        spinRate: brk.spinRate,
        breakVertical: brk.breakVertical,
        breakHorizontal: brk.breakHorizontal,
        count: cnt,
        launchSpeed: ev.hitData?.launchSpeed,
        launchAngle: ev.hitData?.launchAngle,
        totalDistance: ev.hitData?.totalDistance,
        trajectory: ev.hitData?.trajectory,
      };
    });

  const wp = wpMap.get(play.about.atBatIndex);

  return {
    atBatIndex: play.about.atBatIndex,
    inning: play.about.inning,
    halfInning: play.about.halfInning,
    isComplete: play.about.isComplete,
    isScoringPlay: play.about.isScoringPlay,
    event: play.result.event,
    eventType: play.result.eventType,
    description: play.result.description,
    rbi: play.result.rbi,
    awayScore: play.result.awayScore,
    homeScore: play.result.homeScore,
    batter: { id: play.matchup.batter.id, name: play.matchup.batter.fullName },
    pitcher: { id: play.matchup.pitcher.id, name: play.matchup.pitcher.fullName },
    batSide: play.matchup.batSide.code,
    pitchHand: play.matchup.pitchHand.code,
    pitches,
    homeWP: wp?.homeTeamWinProbability,
    awayWP: wp?.awayTeamWinProbability,
    wpa: wp?.homeTeamWinProbabilityAdded,
    reviewDetails: play.about.hasReview && play.reviewDetails?.reviewType === 'MJ'
      ? {
          isOverturned: play.reviewDetails.isOverturned,
          inProgress: play.reviewDetails.inProgress,
          reviewType: play.reviewDetails.reviewType,
          challengeTeamId: play.reviewDetails.challengeTeamId,
          challengePlayer: play.reviewDetails.player
            ? { id: play.reviewDetails.player.id, name: play.reviewDetails.player.fullName }
            : undefined,
        }
      : undefined,
  };
}

export function useMlbRelay(gameId: string | null, pollInterval: number = 10000) {
  const [atBats, setAtBats] = useState<AtBat[]>([]);
  const [currentAtBat, setCurrentAtBat] = useState<AtBat | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [gameEnded, setGameEnded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [currentInning, setCurrentInning] = useState(1);
  const [currentHalf, setCurrentHalf] = useState<'TOP' | 'BOTTOM'>('TOP');
  const [scoreboard, setScoreboard] = useState<Scoreboard | null>(null);
  const [boxScore, setBoxScore] = useState<BoxScore | null>(null);

  const pollTimerRef = useRef<number | null>(null);
  const lastPlayCountRef = useRef(0);

  const fetchLiveFeed = useCallback(async (gamePk: string) => {
    try {
      const feedRes = await fetch(`https://statsapi.mlb.com/api/v1.1/game/${gamePk}/feed/live`);
      if (!feedRes.ok) throw new Error(`HTTP ${feedRes.status}`);

      const data: MlbLiveFeed = await feedRes.json();

      // WP data from separate endpoint
      const wpMap = new Map<number, MlbWpEntry>();
      try {
        const wpRes = await fetch(`https://statsapi.mlb.com/api/v1/game/${gamePk}/winProbability`);
        if (wpRes.ok) {
          const wpData: MlbWpEntry[] = await wpRes.json();
          if (Array.isArray(wpData)) {
            for (const entry of wpData) {
              wpMap.set(entry.atBatIndex ?? entry.about?.atBatIndex, entry);
            }
          }
        }
      } catch {
        // WP data is optional; continue without it
      }

      const liveData = data.liveData;
      const gameData = data.gameData;

      // Linescore → Scoreboard
      const ls = liveData.linescore;
      if (ls) {
        setScoreboard({
          innings: (ls.innings || []).map(inn => ({
            num: inn.num,
            away: { runs: inn.away.runs ?? 0, hits: inn.away.hits ?? 0, errors: inn.away.errors ?? 0 },
            home: { runs: inn.home.runs ?? 0, hits: inn.home.hits ?? 0, errors: inn.home.errors ?? 0 },
          })),
          totals: {
            away: { runs: ls.teams.away.runs ?? 0, hits: ls.teams.away.hits ?? 0, errors: ls.teams.away.errors ?? 0 },
            home: { runs: ls.teams.home.runs ?? 0, hits: ls.teams.home.hits ?? 0, errors: ls.teams.home.errors ?? 0 },
          },
          currentInning: ls.currentInning ?? 0,
          inningHalf: ls.inningHalf ?? '',
          outs: ls.outs ?? 0,
          balls: ls.balls ?? 0,
          strikes: ls.strikes ?? 0,
          baseState: `${ls.offense?.first ? '1' : '0'}${ls.offense?.second ? '1' : '0'}${ls.offense?.third ? '1' : '0'}`,
        });
        setCurrentInning(ls.currentInning ?? 1);
        setCurrentHalf(ls.inningHalf === 'Bottom' ? 'BOTTOM' : 'TOP');
      }

      // Boxscore extraction
      const box = liveData.boxscore;
      if (box?.teams) {
        const parseTeam = (side: 'away' | 'home'): BoxScoreTeam => {
          const t = box.teams[side];
          const players = t.players || {};

          const batterIds: number[] = [...(t.batters || [])];
          const batters: BoxScoreBatter[] = batterIds.map((id: number) => {
            const p = players[`ID${id}`];
            if (!p) return null;
            const b = p.stats?.batting || {};
            return {
              personId: id,
              name: p.person?.fullName || '',
              position: (p.allPositions || []).map((pos: any) => pos.abbreviation).join('-') || p.position?.abbreviation || '',
              battingOrder: p.battingOrder || '',
              isSubstitute: p.gameStatus?.isSubstitute || false,
              stats: {
                summary: b.summary || '',
                atBats: b.atBats || 0,
                runs: b.runs || 0,
                hits: b.hits || 0,
                doubles: b.doubles || 0,
                triples: b.triples || 0,
                homeRuns: b.homeRuns || 0,
                rbi: b.rbi || 0,
                baseOnBalls: b.baseOnBalls || 0,
                strikeOuts: b.strikeOuts || 0,
                stolenBases: b.stolenBases || 0,
                avg: b.avg || '',
              },
            };
          }).filter(Boolean) as BoxScoreBatter[];

          const pitcherIds: number[] = [...(t.pitchers || [])];
          const pitchers: BoxScorePitcher[] = pitcherIds.map((id: number) => {
            const p = players[`ID${id}`];
            if (!p) return null;
            const ps = p.stats?.pitching || {};
            return {
              personId: id,
              name: p.person?.fullName || '',
              stats: {
                summary: ps.summary || '',
                inningsPitched: ps.inningsPitched || '0.0',
                hits: ps.hits || 0,
                runs: ps.runs || 0,
                earnedRuns: ps.earnedRuns || 0,
                baseOnBalls: ps.baseOnBalls || 0,
                strikeOuts: ps.strikeOuts || 0,
                homeRuns: ps.homeRuns || 0,
                pitchesThrown: ps.pitchesThrown || 0,
                strikes: ps.strikes || 0,
                wins: ps.wins || 0,
                losses: ps.losses || 0,
                saves: ps.saves || 0,
                holds: ps.holds || 0,
                blownSaves: ps.blownSaves || 0,
                era: ps.era || '',
              },
            };
          }).filter(Boolean) as BoxScorePitcher[];

          const tb = t.teamStats?.batting || {};
          return {
            teamName: t.team?.name || side,
            batters,
            pitchers,
            totals: {
              atBats: tb.atBats || 0,
              runs: tb.runs || 0,
              hits: tb.hits || 0,
              doubles: tb.doubles || 0,
              triples: tb.triples || 0,
              homeRuns: tb.homeRuns || 0,
              rbi: tb.rbi || 0,
              baseOnBalls: tb.baseOnBalls || 0,
              strikeOuts: tb.strikeOuts || 0,
              stolenBases: tb.stolenBases || 0,
              avg: tb.avg || '',
              obp: tb.obp || '',
              slg: tb.slg || '',
            },
          };
        };

        setBoxScore({
          away: parseTeam('away'),
          home: parseTeam('home'),
          gameInfo: box.info || [],
        });
      }

      // plays → AtBat[]
      const allPlays = liveData.plays.allPlays || [];
      if (allPlays.length > lastPlayCountRef.current || allPlays.length > 0) {
        const enrichedAtBats = allPlays
          .filter(p => p.about.isComplete)
          .map(p => toAtBat(p, wpMap));

        setAtBats(enrichedAtBats);

        // Current (possibly incomplete) at-bat for live strike zone
        const inProgressPlay = allPlays.find(p => !p.about.isComplete);
        if (inProgressPlay) {
          setCurrentAtBat(toAtBat(inProgressPlay, wpMap));
        } else if (allPlays.length > 0) {
          setCurrentAtBat(toAtBat(allPlays[allPlays.length - 1], wpMap));
        }

        lastPlayCountRef.current = allPlays.length;
        setLastUpdate(new Date());
      }

      // Game state
      const state = gameData.status.abstractGameState;
      if (state === 'Final') {
        setGameEnded(true);
        setIsLive(false);
        if (pollTimerRef.current) {
          clearInterval(pollTimerRef.current);
          pollTimerRef.current = null;
          setIsPolling(false);
        }
      } else if (state === 'Live') {
        setIsLive(true);
      }

      setError(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to fetch MLB data';
      setError(msg);
    }
  }, []);

  const startPolling = useCallback((gamePk: string) => {
    if (pollTimerRef.current) return;
    setIsPolling(true);
    setIsLive(true);
    setError(null);
    fetchLiveFeed(gamePk);
    pollTimerRef.current = window.setInterval(() => {
      fetchLiveFeed(gamePk);
    }, pollInterval);
  }, [fetchLiveFeed, pollInterval]);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    setIsPolling(false);
    setIsLive(false);
  }, []);

  const clearEvents = useCallback(() => {
    setAtBats([]);
    setCurrentAtBat(null);
    lastPlayCountRef.current = 0;
    setGameEnded(false);
    setError(null);
    setLastUpdate(null);
    setCurrentInning(1);
    setCurrentHalf('TOP');
    setScoreboard(null);
    setBoxScore(null);
  }, []);

  useEffect(() => {
    if (gameId) {
      clearEvents();
      startPolling(gameId);
    } else {
      stopPolling();
    }
    return () => { stopPolling(); };
  }, [gameId, startPolling, stopPolling, clearEvents]);

  return {
    atBats,
    currentAtBat,
    isPolling,
    isLive,
    gameEnded,
    error,
    lastUpdate,
    currentInning,
    currentHalf,
    scoreboard,
    boxScore,
    clearEvents,
    stopPolling,
  };
}

export default useMlbRelay;
