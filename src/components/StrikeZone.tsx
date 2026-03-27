/**
 * StrikeZone - Strike zone visualization component
 *
 * MLB Stats API pitch data rendered as pure SVG
 * - Pitch type color coding
 * - Pitch sequence numbers
 * - Batter-specific strike zone
 */
import { PitchDetail } from '../types';
import { PITCH_TYPE_COLORS, PITCH_TYPE_NAMES } from '../utils/pitchTypes';

interface StrikeZoneProps {
  pitches: PitchDetail[];
  compact?: boolean;
}

export default function StrikeZone({ pitches, compact = false }: StrikeZoneProps) {
  if (pitches.length === 0) {
    return (
      <div className="text-center text-gray-500 dark:text-slate-500 text-sm py-4">
        No pitch data
      </div>
    );
  }

  const szTop = pitches[0]?.szTop ?? 3.5;
  const szBot = pitches[0]?.szBot ?? 1.5;

  const svgW = compact ? 160 : 240;
  const svgH = compact ? 200 : 300;
  const margin = { top: 15, right: 15, bottom: 15, left: 15 };
  const plotW = svgW - margin.left - margin.right;
  const plotH = svgH - margin.top - margin.bottom;

  const xMin = -2.5, xMax = 2.5;
  const zMin = 0, zMax = 5;

  const toSvgX = (x: number) => margin.left + ((x - xMin) / (xMax - xMin)) * plotW;
  const toSvgY = (z: number) => margin.top + ((zMax - z) / (zMax - zMin)) * plotH;

  const szLeft = toSvgX(-0.7083);
  const szRight = toSvgX(0.7083);
  const szTopY = toSvgY(szTop);
  const szBotY = toSvgY(szBot);

  const pitchTypes = [...new Set(pitches.map(p => p.typeCode))];
  const dotR = compact ? 7 : 10;
  const fontSize = compact ? 7 : 9;

  return (
    <div>
      <svg width={svgW} height={svgH} className="mx-auto">
        <rect x={0} y={0} width={svgW} height={svgH} fill="#0f172a" rx={8} />

        {/* Strike zone box */}
        <rect
          x={szLeft} y={szTopY}
          width={szRight - szLeft} height={szBotY - szTopY}
          fill="none" stroke="#475569" strokeWidth={2}
        />

        {/* 3x3 grid */}
        {[1, 2].map(i => (
          <g key={`grid-${i}`}>
            <line
              x1={szLeft + (szRight - szLeft) * i / 3} y1={szTopY}
              x2={szLeft + (szRight - szLeft) * i / 3} y2={szBotY}
              stroke="#334155" strokeWidth={1} strokeDasharray="2,2"
            />
            <line
              x1={szLeft} y1={szTopY + (szBotY - szTopY) * i / 3}
              x2={szRight} y2={szTopY + (szBotY - szTopY) * i / 3}
              stroke="#334155" strokeWidth={1} strokeDasharray="2,2"
            />
          </g>
        ))}

        {/* Home plate - catcher's view: point down, flat edge up (pitcher side) */}
        <polygon
          points={`${toSvgX(-0.7083)},${toSvgY(0.15)} ${toSvgX(0.7083)},${toSvgY(0.15)} ${toSvgX(0.35)},${toSvgY(0)} ${toSvgX(0)},${toSvgY(-0.15)} ${toSvgX(-0.35)},${toSvgY(0)}`}
          fill="#94a3b8" fillOpacity={0.3} stroke="#94a3b8" strokeWidth={1}
        />

        {/* Pitch dots */}
        {pitches.map((p, idx) => {
          const cx = toSvgX(p.pX);
          const cy = toSvgY(p.pZ);
          const color = PITCH_TYPE_COLORS[p.typeCode] ?? '#6b7280';

          const isBall = p.description.includes('Ball');
          const isCalledStrike = p.description.includes('Called Strike');
          const isSwing = p.description.includes('Swinging') || p.description.includes('Foul');
          const isInPlay = p.description.includes('In play');

          let strokeColor = '#94a3b8';
          if (isBall) strokeColor = '#ef4444';
          else if (isCalledStrike) strokeColor = '#22c55e';
          else if (isSwing) strokeColor = '#fbbf24';
          else if (isInPlay) strokeColor = '#60a5fa';

          return (
            <g key={idx}>
              <circle
                cx={cx} cy={cy} r={dotR}
                fill={color} stroke={strokeColor} strokeWidth={2}
                opacity={0.9}
              />
              <text
                x={cx} y={cy}
                textAnchor="middle" dominantBaseline="central"
                fill="white" fontSize={fontSize} fontWeight="bold"
              >
                {p.pitchNumber || idx + 1}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      {!compact && (
        <div className="flex flex-wrap gap-2 justify-center mt-2">
          {pitchTypes.map(code => (
            <div key={code} className="flex items-center gap-1">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: PITCH_TYPE_COLORS[code] ?? '#6b7280' }}
              />
              <span className="text-xs text-gray-500 dark:text-slate-400">
                {PITCH_TYPE_NAMES[code] ?? code}
              </span>
            </div>
          ))}
          <div className="w-full flex gap-3 justify-center mt-1 text-[10px] text-gray-500 dark:text-slate-500">
            <span><span className="inline-block w-2 h-2 rounded-full border-2 border-red-500 mr-0.5" />Ball</span>
            <span><span className="inline-block w-2 h-2 rounded-full border-2 border-green-500 mr-0.5" />Called Strike</span>
            <span><span className="inline-block w-2 h-2 rounded-full border-2 border-yellow-400 mr-0.5" />Swing/Foul</span>
            <span><span className="inline-block w-2 h-2 rounded-full border-2 border-blue-400 mr-0.5" />In Play</span>
          </div>
        </div>
      )}
    </div>
  );
}
