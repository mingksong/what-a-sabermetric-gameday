/**
 * useMlbSchedule - MLB game schedule hook
 *
 * Fetches MLB regular season schedule from statsapi.mlb.com directly.
 * sportId=1 (MLB regular season)
 * Date handling in ET (Eastern Time) timezone.
 * Dynamic date range: today ± 1 day.
 */

import { useState, useCallback } from 'react';
import { GameInfo } from '../types';

// MLB Stats API internal types
interface MlbTeamInfo {
  team: {
    id: number;
    name: string;
    abbreviation: string;
    teamCode: string;
  };
  score?: number;
  probablePitcher?: {
    id: number;
    fullName: string;
  };
}

interface MlbLinescore {
  innings: Array<{
    num: number;
    away: { runs?: number };
    home: { runs?: number };
  }>;
  teams: {
    away: { runs?: number; hits?: number; errors?: number };
    home: { runs?: number; hits?: number; errors?: number };
  };
  currentInning?: number;
  inningHalf?: string;
}

interface MlbGame {
  gamePk: number;
  gameDate: string;
  status: {
    abstractGameState: string;  // Final, Live, Preview
    detailedState: string;      // Final, In Progress, Scheduled, Pre-Game
  };
  teams: {
    away: MlbTeamInfo;
    home: MlbTeamInfo;
  };
  venue: {
    id: number;
    name: string;
  };
  linescore?: MlbLinescore;
}

interface MlbScheduleResponse {
  dates: Array<{
    date: string;
    games: MlbGame[];
  }>;
}

export interface MlbGameInfo extends GameInfo {
  stadium?: string;
  homeStarterName?: string;
  awayStarterName?: string;
  gameDate: string;
  gameDateTime?: string;
}

interface UseMlbScheduleReturn {
  games: MlbGameInfo[];
  isLoading: boolean;
  error: string | null;
  fetchSchedule: (date: string) => Promise<void>;
  fetchToday: () => Promise<void>;
}

/**
 * Convert UTC date string to ET date (YYYY-MM-DD)
 */
function toEtDate(utcDateStr: string): string {
  return new Date(utcDateStr).toLocaleDateString('sv-SE', { timeZone: 'America/New_York' });
}

/**
 * Get today's date in ET timezone
 */
function getTodayEt(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/New_York' });
}

/**
 * Get previous date string (YYYY-MM-DD → YYYY-MM-DD)
 */
function getPrevDate(dateStr: string): string {
  const dt = new Date(dateStr + 'T12:00:00Z');
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().split('T')[0];
}

/**
 * Convert MLB game data to MlbGameInfo
 */
function toMlbGameInfo(game: MlbGame): MlbGameInfo {
  const awayTeam = game.teams.away;
  const homeTeam = game.teams.home;

  // Normalize statusCode
  let statusCode: 'PROGRESS' | 'FINAL' | 'SCHEDULED' = 'SCHEDULED';
  const state = game.status.abstractGameState;
  if (state === 'Final') {
    statusCode = 'FINAL';
  } else if (state === 'Live') {
    statusCode = 'PROGRESS';
  }

  const homeScore = game.linescore?.teams?.home?.runs ?? homeTeam.score ?? 0;
  const awayScore = game.linescore?.teams?.away?.runs ?? awayTeam.score ?? 0;
  const currentInning = game.linescore?.currentInning ?? 0;

  // Status description
  let description = '';
  if (statusCode === 'FINAL') {
    description = 'Final';
  } else if (statusCode === 'PROGRESS') {
    const half = game.linescore?.inningHalf === 'Bottom' ? 'Bot' : 'Top';
    description = `${half} ${currentInning}`;
  } else {
    const dt = new Date(game.gameDate);
    description = dt.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'America/New_York',
      hour12: true,
    }) + ' ET';
  }

  return {
    gameId: String(game.gamePk),
    homeTeamCode: homeTeam.team.abbreviation,
    homeTeamName: homeTeam.team.name,
    awayTeamCode: awayTeam.team.abbreviation,
    awayTeamName: awayTeam.team.name,
    statusCode,
    homeScore,
    awayScore,
    currentInning,
    description,
    stadium: game.venue.name,
    homeStarterName: homeTeam.probablePitcher?.fullName,
    awayStarterName: awayTeam.probablePitcher?.fullName,
    gameDate: toEtDate(game.gameDate),
    gameDateTime: game.gameDate,
  };
}

/**
 * MLB schedule hook (MLB Stats API direct)
 */
export function useMlbSchedule(): UseMlbScheduleReturn {
  const [games, setGames] = useState<MlbGameInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSchedule = useCallback(async (date: string) => {
    setIsLoading(true);
    setError(null);

    try {
      // Fetch 2 days to handle ET date boundary correctly
      const prevDate = getPrevDate(date);
      const url = `https://statsapi.mlb.com/api/v1/schedule?sportId=1&startDate=${prevDate}&endDate=${date}&hydrate=team,linescore,probablePitcher`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: MlbScheduleResponse = await response.json();

      // Collect all games and filter by ET date
      const seen = new Set<number>();
      const allGames: MlbGameInfo[] = [];
      for (const dateEntry of data.dates || []) {
        for (const game of dateEntry.games || []) {
          if (seen.has(game.gamePk)) continue;
          seen.add(game.gamePk);

          const etDate = toEtDate(game.gameDate);
          if (etDate === date) {
            allGames.push(toMlbGameInfo(game));
          }
        }
      }

      setGames(allGames);
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : 'Failed to fetch MLB schedule';
      setError(errorMsg);
      setGames([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchToday = useCallback(async () => {
    await fetchSchedule(getTodayEt());
  }, [fetchSchedule]);

  return {
    games,
    isLoading,
    error,
    fetchSchedule,
    fetchToday,
  };
}

export default useMlbSchedule;
