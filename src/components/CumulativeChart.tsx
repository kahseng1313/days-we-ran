import type { MonthlySummary } from '../types'

interface CumulativeChartProps {
  current: MonthlySummary
  previous: MonthlySummary
  goalKm: number
}

export function CumulativeChart({ current, previous, goalKm }: CumulativeChartProps) {
  const width = 340
  const height = 148
  const padL = 8
  const padR = 8
  const padT = 14
  const padB = 22
  const innerW = width - padL - padR
  const innerH = height - padT - padB

  const maxDay = Math.max(current.dailyCumulative.length, previous.dailyCumulative.length, 30)
  const maxVal = Math.max(
    current.totalDistanceKm,
    previous.totalDistanceKm,
    goalKm > 0 ? goalKm : 0,
    20
  ) * 1.1

  const xAt = (dayIdx: number) => padL + (dayIdx / Math.max(1, maxDay - 1)) * innerW
  const yAt = (val: number) => padT + innerH - (val / maxVal) * innerH

  const buildPath = (series: number[]) =>
    series
      .map((val, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(val).toFixed(1)}`)
      .join(' ')

  const currPath = buildPath(current.dailyCumulative)
  const prevPath = buildPath(previous.dailyCumulative)
  const lastIdx = current.dailyCumulative.length - 1
  const areaPath =
    currPath +
    ` L ${xAt(lastIdx).toFixed(1)} ${(padT + innerH).toFixed(1)} L ${xAt(0).toFixed(1)} ${(padT + innerH).toFixed(1)} Z`

  // Find latest active day marker
  let activeIdx = current.dailyCumulative.length - 1
  const now = new Date()
  if (current.year === now.getFullYear() && current.month === now.getMonth()) {
    activeIdx = Math.min(current.dailyCumulative.length - 1, now.getDate() - 1)
  }
  const activeVal = current.dailyCumulative[activeIdx] ?? 0
  const goalY = goalKm > 0 ? yAt(goalKm) : null

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        role="img"
        aria-label="本月累计里程与上月对比曲线"
        style={{ display: 'block', overflow: 'visible' }}
      >
        <defs>
          <linearGradient id="mossFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3D5242" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#3D5242" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Baseline */}
        <line
          x1={padL}
          y1={padT + innerH}
          x2={width - padR}
          y2={padT + innerH}
          stroke="#E2DDD2"
          strokeWidth="1"
        />

        {/* Mid subtle reference line */}
        <line
          x1={padL}
          y1={padT + innerH * 0.5}
          x2={width - padR}
          y2={padT + innerH * 0.5}
          stroke="#EFECE4"
          strokeWidth="1"
        />

        {/* Optional goal hairline */}
        {goalY !== null && goalY >= padT && goalY <= padT + innerH && (
          <g>
            <line
              x1={padL}
              y1={goalY}
              x2={width - padR}
              y2={goalY}
              stroke="#C8C1B3"
              strokeWidth="1"
              strokeDasharray="2 4"
            />
            <text
              x={width - padR}
              y={goalY - 4}
              textAnchor="end"
              fill="#8D877D"
              fontSize="9.5"
            >
              目标 {goalKm} km
            </text>
          </g>
        )}

        {/* Previous month dashed curve */}
        <path
          d={prevPath}
          fill="none"
          stroke="#C8C1B3"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />

        {/* Current month subtle fill + curve */}
        <path d={areaPath} fill="url(#mossFill)" />
        <path
          d={currPath}
          fill="none"
          stroke="#3D5242"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Active day dot */}
        <circle
          cx={xAt(activeIdx)}
          cy={yAt(activeVal)}
          r="4"
          fill="#FCFBF8"
          stroke="#3D5242"
          strokeWidth="2"
        />

        {/* Day axis labels */}
        <text x={padL} y={height - 4} fill="#8D877D" fontSize="9.5">
          1日
        </text>
        <text x={padL + innerW / 2} y={height - 4} textAnchor="middle" fill="#8D877D" fontSize="9.5">
          15日
        </text>
        <text x={width - padR} y={height - 4} textAnchor="end" fill="#8D877D" fontSize="9.5">
          {current.dailyCumulative.length}日
        </text>
      </svg>

      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-line" />
          本月累计 ({current.totalDistanceKm.toFixed(1)} km)
        </span>
        <span className="legend-item">
          <span className="legend-line dashed" />
          上月同期 ({previous.totalDistanceKm.toFixed(1)} km)
        </span>
      </div>
    </div>
  )
}
