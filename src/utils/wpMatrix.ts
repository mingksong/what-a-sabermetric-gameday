export interface ScenarioResult {
  runs: number;
  probability: number;
  wpAfter: number;
  wpaDelta: number;
}

export interface ScenarioAnalysis {
  currentWp: number;
  leverageApprox: number;
  scenarios: ScenarioResult[];
}

// Simplified WP estimation based on score differential and inning
// Full KBO matrix would be imported for production
export function getWinProbability(
  inning: number,
  isBottom: boolean,
  outs: number,
  baseState: string,
  scoreDiff: number,
): number {
  // Base WP from score diff using logistic function
  const baseWp = 1 / (1 + Math.exp(-0.35 * scoreDiff));

  // Inning factor: late innings amplify leads
  const inningFactor = Math.min(inning / 9, 1);
  const amplified = 0.5 + (baseWp - 0.5) * (0.6 + 0.4 * inningFactor);

  // Bottom of inning slight home advantage
  const homeAdj = isBottom ? 0.02 : -0.01;

  // Outs factor: more outs = closer to next half-inning
  const outsAdj = outs * 0.005 * (isBottom ? -1 : 1);

  return Math.max(0.01, Math.min(0.99, amplified + homeAdj + outsAdj));
}

// Simple run distribution for scenario analysis
const BASE_RUN_DIST: Record<string, Record<string, number>> = {
  '0.0': { '0': 0.726, '1': 0.150, '2': 0.074, '3': 0.033, '4': 0.017 },
  '0.1': { '0': 0.831, '1': 0.104, '2': 0.040, '3': 0.017, '4': 0.008 },
  '0.2': { '0': 0.924, '1': 0.052, '2': 0.016, '3': 0.006, '4': 0.002 },
};

export function analyzeScenarios(
  inning: number,
  isBottom: boolean,
  outs: number,
  baseState: string,
  homeScore: number,
  awayScore: number,
): ScenarioAnalysis {
  const scoreDiff = homeScore - awayScore;
  const currentWp = getWinProbability(inning, isBottom, outs, baseState, scoreDiff);

  const bi = ['000', '001', '010', '011', '100', '101', '110', '111'].indexOf(baseState);
  const rdKey = `${Math.max(0, bi)}.${outs}`;
  const dist = BASE_RUN_DIST[rdKey] ?? BASE_RUN_DIST['0.0'];

  const scenarios: ScenarioResult[] = [];
  let totalLiContrib = 0;

  for (const [runsStr, probability] of Object.entries(dist)) {
    const runs = parseInt(runsStr, 10);
    let newScoreDiff: number;
    if (isBottom) {
      newScoreDiff = scoreDiff + runs;
    } else {
      newScoreDiff = scoreDiff - runs;
    }

    const nextIsBottom = !isBottom;
    const nextInning = isBottom ? inning + 1 : inning;
    const wpAfter = getWinProbability(nextInning, nextIsBottom, 0, '000', newScoreDiff);
    const wpaDelta = wpAfter - currentWp;
    totalLiContrib += Math.abs(wpaDelta) * probability;

    scenarios.push({ runs, probability, wpAfter, wpaDelta });
  }

  return { currentWp, leverageApprox: totalLiContrib / 0.045, scenarios };
}
