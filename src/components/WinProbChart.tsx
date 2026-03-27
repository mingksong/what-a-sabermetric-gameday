/**
 * WinProbChart - Win probability chart component
 *
 * Displays home team win probability as SVG line chart per at-bat
 * - Area fill above/below 50%
 * - Scoring play highlights
 * - Inning dividers
 */
import { AtBat } from '../types';

interface WinProbChartProps {
  atBats: AtBat[];
  homeTeamName: string;
  awayTeamName: string;
  onAtBatClick?: (atBat: AtBat) => void;
}

export default function WinProbChart({
  atBats, homeTeamName, awayTeamName, onAtBatClick,
}: WinProbChartProps) {
  const wpData = atBats.filter(ab => ab.homeWP != null);

  if (wpData.length < 2) {
    return (
      <div className="text-center text-gray-500 dark:text-slate-500 text-sm py-4">
        Collecting win probability data...
      </div>
    );
  }

  const svgW = 600;
  const svgH = 180;
  const margin = { top: 16, right: 50, bottom: 28, left: 36 };
  const plotW = svgW - margin.left - margin.right;
  const plotH = svgH - margin.top - margin.bottom;

  const toX = (i: number) => margin.left + (i / (wpData.length - 1)) * plotW;
  const toY = (wp: number) => margin.top + ((100 - wp) / 100) * plotH;

  // Line path
  const linePath = wpData
    .map((ab, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(ab.homeWP!)}`)
    .join(' ');

  // Area fills above/below 50%
  const areaAbove50 = `M ${toX(0)} ${toY(50)} ` +
    wpData.map((ab, i) => `L ${toX(i)} ${toY(Math.max(ab.homeWP!, 50))}`).join(' ') +
    ` L ${toX(wpData.length - 1)} ${toY(50)} Z`;

  const areaBelow50 = `M ${toX(0)} ${toY(50)} ` +
    wpData.map((ab, i) => `L ${toX(i)} ${toY(Math.min(ab.homeWP!, 50))}`).join(' ') +
    ` L ${toX(wpData.length - 1)} ${toY(50)} Z`;

  // Inning boundaries
  const inningBounds: { x: number; label: string }[] = [];
  let lastInning = 0;
  wpData.forEach((ab, i) => {
    if (ab.inning !== lastInning) {
      inningBounds.push({ x: toX(i), label: `${ab.inning}` });
      lastInning = ab.inning;
    }
  });

  // Scoring plays
  const scoringPlays = wpData
    .map((ab, i) => ({ ab, i }))
    .filter(({ ab }) => ab.isScoringPlay);

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" preserveAspectRatio="xMidYMid meet">
        <rect x={0} y={0} width={svgW} height={svgH} fill="#0f172a" rx={8} />

        {/* Grid lines */}
        {[25, 75].map(wp => (
          <line
            key={wp}
            x1={margin.left} y1={toY(wp)}
            x2={svgW - margin.right} y2={toY(wp)}
            stroke="#1e293b" strokeWidth={1}
          />
        ))}

        {/* 50% line */}
        <line
          x1={margin.left} y1={toY(50)}
          x2={svgW - margin.right} y2={toY(50)}
          stroke="#475569" strokeWidth={1} strokeDasharray="4,4"
        />

        {/* Inning boundaries */}
        {inningBounds.map((ib, i) => (
          <g key={i}>
            <line
              x1={ib.x} y1={margin.top}
              x2={ib.x} y2={svgH - margin.bottom}
              stroke="#1e293b" strokeWidth={1}
            />
            <text
              x={ib.x} y={svgH - margin.bottom + 14}
              textAnchor="middle" fill="#64748b" fontSize={10}
            >
              {ib.label}
            </text>
          </g>
        ))}

        {/* Area fills */}
        <path d={areaAbove50} fill="#3b82f6" fillOpacity={0.15} />
        <path d={areaBelow50} fill="#ef4444" fillOpacity={0.15} />

        {/* Line */}
        <path d={linePath} fill="none" stroke="#60a5fa" strokeWidth={2} />

        {/* Scoring play dots */}
        {scoringPlays.map(({ ab, i }) => (
          <circle
            key={ab.atBatIndex}
            cx={toX(i)} cy={toY(ab.homeWP!)}
            r={4} fill="#fbbf24" stroke="#f59e0b" strokeWidth={1.5}
            className="cursor-pointer"
            onClick={() => onAtBatClick?.(ab)}
          />
        ))}

        {/* Current position dot */}
        {wpData.length > 0 && (
          <circle
            cx={toX(wpData.length - 1)}
            cy={toY(wpData[wpData.length - 1].homeWP!)}
            r={5} fill="#fff" stroke="#60a5fa" strokeWidth={2}
          />
        )}

        {/* Y-axis labels */}
        <text x={margin.left - 4} y={toY(100)} textAnchor="end" dominantBaseline="central" fill="#64748b" fontSize={9}>100</text>
        <text x={margin.left - 4} y={toY(50)} textAnchor="end" dominantBaseline="central" fill="#64748b" fontSize={9}>50</text>
        <text x={margin.left - 4} y={toY(0)} textAnchor="end" dominantBaseline="central" fill="#64748b" fontSize={9}>0</text>

        {/* Team labels */}
        <text x={svgW - margin.right + 4} y={toY(80)} textAnchor="start" fill="#60a5fa" fontSize={9}>{homeTeamName}</text>
        <text x={svgW - margin.right + 4} y={toY(20)} textAnchor="start" fill="#f87171" fontSize={9}>{awayTeamName}</text>

        {/* X-axis label */}
        <text x={svgW / 2} y={svgH - 4} textAnchor="middle" fill="#64748b" fontSize={10}>Inning</text>
      </svg>
    </div>
  );
}
