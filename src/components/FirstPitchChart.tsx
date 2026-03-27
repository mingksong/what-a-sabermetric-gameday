/**
 * FirstPitchChart - First pitch analysis chart
 *
 * Shows first pitch type and result for each batter across plate appearances
 */
import { AtBat, BoxScore } from '../types';
import { PITCH_TYPE_COLORS } from '../utils/pitchTypes';

interface FirstPitchChartProps {
  atBats: AtBat[];
  boxScore: BoxScore | null;
}

type PitchResult = 'strike' | 'ball' | 'swing' | 'inplay';

const RESULT_BORDER_COLORS: Record<PitchResult, string> = {
  strike: '#22c55e',
  ball:   '#ef4444',
  swing:  '#fbbf24',
  inplay: '#60a5fa',
};

function classifyFirstPitch(description: string): PitchResult {
  if (description.includes('Called Strike')) return 'strike';
  if (description.includes('Swinging Strike') || description.includes('Foul')) return 'swing';
  if (description.includes('In play')) return 'inplay';
  if (description.includes('Ball')) return 'ball';
  return 'ball';
}

interface BatterRow {
  batterId: number;
  batterName: string;
  isSubstitute: boolean;
  battingOrder: string;
  firstPitches: Array<{ typeCode: string; result: PitchResult } | null>;
}

function buildBatterRows(
  atBats: AtBat[],
  half: 'top' | 'bottom',
  boxScoreTeam: BoxScore['away'] | BoxScore['home'] | null,
): BatterRow[] {
  const relevant = atBats.filter(ab => ab.halfInning === half);

  const batterAtBatsMap = new Map<number, AtBat[]>();
  const batterAppearanceOrder: number[] = [];
  for (const ab of relevant) {
    const bid = ab.batter.id;
    if (!batterAtBatsMap.has(bid)) {
      batterAtBatsMap.set(bid, []);
      batterAppearanceOrder.push(bid);
    }
    batterAtBatsMap.get(bid)!.push(ab);
  }

  let orderedBatterIds: number[];
  const substituteMap = new Map<number, boolean>();
  const battingOrderMap = new Map<number, string>();
  const nameMap = new Map<number, string>();

  if (boxScoreTeam) {
    const sorted = [...boxScoreTeam.batters].sort((a, b) => {
      const ao = parseInt(a.battingOrder || '9999', 10);
      const bo = parseInt(b.battingOrder || '9999', 10);
      return ao - bo;
    });
    orderedBatterIds = sorted.map(b => b.personId);
    for (const b of boxScoreTeam.batters) {
      substituteMap.set(b.personId, b.isSubstitute);
      battingOrderMap.set(b.personId, b.battingOrder);
      nameMap.set(b.personId, b.name);
    }
    for (const bid of batterAppearanceOrder) {
      if (!orderedBatterIds.includes(bid)) {
        orderedBatterIds.push(bid);
      }
    }
  } else {
    orderedBatterIds = batterAppearanceOrder;
  }

  const rows: BatterRow[] = [];
  for (const bid of orderedBatterIds) {
    const abList = batterAtBatsMap.get(bid);
    if (!abList || abList.length === 0) continue;

    const name = nameMap.get(bid) ?? abList[0].batter.name;
    const isSub = substituteMap.get(bid) ?? false;
    const order = battingOrderMap.get(bid) ?? '';

    const firstPitches: Array<{ typeCode: string; result: PitchResult } | null> = Array(5).fill(null);
    for (let i = 0; i < Math.min(abList.length, 5); i++) {
      const ab = abList[i];
      if (ab.pitches.length > 0) {
        const fp = ab.pitches[0];
        firstPitches[i] = {
          typeCode: fp.typeCode,
          result: classifyFirstPitch(fp.description),
        };
      }
    }

    rows.push({ batterId: bid, batterName: name, isSubstitute: isSub, battingOrder: order, firstPitches });
  }

  return rows;
}

function calcStrikeRate(rows: BatterRow[]): { pct: string; strikes: number; total: number } {
  let strikes = 0;
  let total = 0;
  for (const row of rows) {
    for (const fp of row.firstPitches) {
      if (fp !== null) {
        total++;
        if (fp.result === 'strike' || fp.result === 'swing' || fp.result === 'inplay') {
          strikes++;
        }
      }
    }
  }
  if (total === 0) return { pct: '0.0', strikes: 0, total: 0 };
  return { pct: ((strikes / total) * 100).toFixed(1), strikes, total };
}

function PitchBadge({ typeCode, result }: { typeCode: string; result: PitchResult }) {
  const bg = PITCH_TYPE_COLORS[typeCode] ?? '#6b7280';
  const border = RESULT_BORDER_COLORS[result];
  return (
    <span
      className="inline-flex items-center justify-center w-8 h-6 rounded text-[10px] font-bold text-white border-2"
      style={{ backgroundColor: bg, borderColor: border }}
      title={`${typeCode} (${result})`}
    >
      {typeCode}
    </span>
  );
}

function TeamSection({
  teamName,
  rows,
}: {
  teamName: string;
  rows: BatterRow[];
}) {
  return (
    <div>
      {/* Team header */}
      <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-200 dark:bg-slate-700 border-b border-gray-300 dark:border-slate-600">
        <span className="text-xs font-semibold text-gray-700 dark:text-slate-200 tracking-wide uppercase">{teamName}</span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-500 dark:text-slate-400 border-b border-gray-200 dark:border-slate-700">
              <th className="text-center px-2 py-1.5 w-8 font-medium">#</th>
              <th className="text-left px-2 py-1.5 font-medium">Player</th>
              {[1, 2, 3, 4, 5].map(n => (
                <th key={n} className="text-center px-1 py-1.5 font-medium w-10">
                  {n}st
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const orderDisplay = row.isSubstitute
                ? '\u21b3'
                : row.battingOrder
                ? String(parseInt(row.battingOrder, 10) / 100 | 0)
                : String(idx + 1);

              return (
                <tr
                  key={row.batterId}
                  className={`border-b border-gray-100 dark:border-slate-700/50 ${
                    row.isSubstitute ? 'bg-gray-50 dark:bg-slate-800/40' : 'bg-white dark:bg-slate-800/20'
                  } hover:bg-gray-100 dark:hover:bg-slate-700/30 transition-colors`}
                >
                  <td className="text-center px-2 py-1.5 text-gray-500 dark:text-slate-400 font-mono">
                    {orderDisplay}
                  </td>
                  <td className="px-2 py-1.5">
                    <span
                      className={`truncate block max-w-[80px] ${
                        row.isSubstitute ? 'text-gray-500 dark:text-slate-400' : 'text-gray-700 dark:text-slate-200'
                      }`}
                      title={row.batterName}
                    >
                      {row.batterName}
                    </span>
                  </td>
                  {row.firstPitches.map((fp, colIdx) => (
                    <td key={colIdx} className="text-center px-1 py-1.5">
                      {fp ? (
                        <PitchBadge typeCode={fp.typeCode} result={fp.result} />
                      ) : (
                        <span className="text-gray-400 dark:text-slate-600">-</span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FirstPitchChart({ atBats, boxScore }: FirstPitchChartProps) {
  if (atBats.length === 0) {
    return (
      <div className="text-center text-gray-500 dark:text-slate-500 text-sm py-8">
        No at-bat data
      </div>
    );
  }

  const awayTeamName = boxScore?.away.teamName ?? 'Away';
  const homeTeamName = boxScore?.home.teamName ?? 'Home';

  const awayRows = buildBatterRows(atBats, 'top', boxScore?.away ?? null);
  const homeRows = buildBatterRows(atBats, 'bottom', boxScore?.home ?? null);

  const awayStat = calcStrikeRate(awayRows);
  const homeStat = calcStrikeRate(homeRows);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg overflow-hidden border border-gray-200 dark:border-slate-700">
      {/* Legend */}
      <div className="flex flex-wrap gap-3 px-3 py-2 bg-gray-100 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 text-[10px] text-gray-500 dark:text-slate-400">
        <span className="font-semibold text-gray-700 dark:text-slate-300 mr-1">First Pitch Result:</span>
        {(
          [
            { label: 'Called Strike', color: RESULT_BORDER_COLORS.strike },
            { label: 'Ball', color: RESULT_BORDER_COLORS.ball },
            { label: 'Swing/Foul', color: RESULT_BORDER_COLORS.swing },
            { label: 'In Play', color: RESULT_BORDER_COLORS.inplay },
          ] as const
        ).map(item => (
          <span key={item.label} className="flex items-center gap-1">
            <span
              className="inline-block w-3 h-3 rounded border-2"
              style={{ borderColor: item.color, backgroundColor: 'transparent' }}
            />
            {item.label}
          </span>
        ))}
      </div>

      {/* Away section */}
      {awayRows.length > 0 && (
        <TeamSection teamName={awayTeamName} rows={awayRows} />
      )}

      {/* Divider */}
      {awayRows.length > 0 && homeRows.length > 0 && (
        <div className="border-t-2 border-gray-300 dark:border-slate-600" />
      )}

      {/* Home section */}
      {homeRows.length > 0 && (
        <TeamSection teamName={homeTeamName} rows={homeRows} />
      )}

      {/* F-Strike% summary */}
      <div className="flex flex-wrap gap-4 px-3 py-2 bg-gray-100 dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700 text-xs text-gray-700 dark:text-slate-300">
        {awayRows.length > 0 && (
          <span>
            <span className="text-gray-500 dark:text-slate-400">{awayTeamName} F-Strike%: </span>
            <span className="font-semibold text-green-600 dark:text-green-400">{awayStat.pct}%</span>
            <span className="text-gray-400 dark:text-slate-500 ml-1">({awayStat.strikes}/{awayStat.total})</span>
          </span>
        )}
        {homeRows.length > 0 && (
          <span>
            <span className="text-gray-500 dark:text-slate-400">{homeTeamName} F-Strike%: </span>
            <span className="font-semibold text-green-600 dark:text-green-400">{homeStat.pct}%</span>
            <span className="text-gray-400 dark:text-slate-500 ml-1">({homeStat.strikes}/{homeStat.total})</span>
          </span>
        )}
      </div>
    </div>
  );
}

export default FirstPitchChart;
