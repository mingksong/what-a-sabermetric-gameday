export interface PitchDetail {
  pitchNumber: number;
  description: string;
  typeCode: string;
  typeName: string;
  speed: number;
  endSpeed: number;
  zone: number;
  pX: number;
  pZ: number;
  szTop: number;
  szBot: number;
  spinRate: number;
  breakVertical: number;
  breakHorizontal: number;
  count: { balls: number; strikes: number; outs: number };
  launchSpeed?: number;
  launchAngle?: number;
  totalDistance?: number;
  trajectory?: string;
}

export interface AtBat {
  atBatIndex: number;
  inning: number;
  halfInning: 'top' | 'bottom';
  isComplete: boolean;
  isScoringPlay: boolean;
  event: string;
  eventType: string;
  description: string;
  rbi: number;
  awayScore: number;
  homeScore: number;
  batter: { id: number; name: string };
  pitcher: { id: number; name: string };
  batSide: string;
  pitchHand: string;
  pitches: PitchDetail[];
  homeWP?: number;
  awayWP?: number;
  wpa?: number;
  reviewDetails?: {
    isOverturned: boolean;
    inProgress: boolean;
    reviewType: string;
    challengeTeamId: number;
    challengePlayer?: { id: number; name: string };
  };
}

export interface Scoreboard {
  innings: Array<{
    num: number;
    away: { runs: number; hits: number; errors: number };
    home: { runs: number; hits: number; errors: number };
  }>;
  totals: {
    away: { runs: number; hits: number; errors: number };
    home: { runs: number; hits: number; errors: number };
  };
  currentInning: number;
  inningHalf: string;
  outs: number;
  balls: number;
  strikes: number;
  baseState: string;
}

export interface BoxScoreBatter {
  personId: number;
  name: string;
  position: string;
  battingOrder: string;
  isSubstitute: boolean;
  stats: {
    summary: string;
    atBats: number;
    runs: number;
    hits: number;
    doubles: number;
    triples: number;
    homeRuns: number;
    rbi: number;
    baseOnBalls: number;
    strikeOuts: number;
    stolenBases: number;
    avg: string;
  };
}

export interface BoxScorePitcher {
  personId: number;
  name: string;
  stats: {
    summary: string;
    inningsPitched: string;
    hits: number;
    runs: number;
    earnedRuns: number;
    baseOnBalls: number;
    strikeOuts: number;
    homeRuns: number;
    pitchesThrown: number;
    strikes: number;
    wins: number;
    losses: number;
    saves: number;
    holds: number;
    blownSaves: number;
    era: string;
  };
  isWinner?: boolean;
  isLoser?: boolean;
  isSave?: boolean;
}

export interface BoxScoreTeam {
  teamName: string;
  batters: BoxScoreBatter[];
  pitchers: BoxScorePitcher[];
  totals: {
    atBats: number;
    runs: number;
    hits: number;
    doubles: number;
    triples: number;
    homeRuns: number;
    rbi: number;
    baseOnBalls: number;
    strikeOuts: number;
    stolenBases: number;
    avg: string;
    obp: string;
    slg: string;
  };
}

export interface BoxScore {
  away: BoxScoreTeam;
  home: BoxScoreTeam;
  gameInfo: Array<{ label: string; value?: string; fieldList?: Array<{ label: string; value: string }> }>;
}

export interface GameInfo {
  gameId: string;
  homeTeamName: string;
  awayTeamName: string;
  homeTeamCode: string;
  awayTeamCode: string;
  statusCode: 'PROGRESS' | 'FINAL' | 'SCHEDULED';
  homeScore: number;
  awayScore: number;
  currentInning: number;
  description: string;
  stadium?: string;
  homeStarterName?: string;
  awayStarterName?: string;
  gameDate: string;
  gameDateTime?: string;
}
