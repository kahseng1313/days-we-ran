import type { RunRecord } from '../types'
import { summarizeMonth } from '../utils/format'

interface MultiMonthChartProps {
  runs: RunRecord[]
  endYear: number
  endMonth: number
  monthsCount?: number
  onSelectMonth?: (year: number, month: number) => void
}

export function MultiMonthChart({
  runs,
  endYear,
  endMonth,
  monthsCount = 6,
  onSelectMonth,
}: MultiMonthChartProps) {
  const buckets = Array.from({ length: monthsCount }).map((_, idx) => {
    const offset = idx - (monthsCount - 1)
    const dt = new Date(endYear, endMonth + offset, 1)
    const summary = summarizeMonth(runs, dt.getFullYear(), dt.getMonth())
    return {
      year: dt.getFullYear(),
      month: dt.getMonth(),
      label: `${dt.getMonth() + 1}月`,
      km: summary.totalDistanceKm,
      runs: summary.runCount,
      isCurrent: offset === 0,
    }
  })

  const maxKm = Math.max(...buckets.map((b) => b.km), 20)

  return (
    <div className="paper-panel">
      <div className="section-head" style={{ marginBottom: '12px' }}>
        <span className="section-title" style={{ fontSize: '13.5px' }}>
          近 {monthsCount} 个月跑量趋势
        </span>
        <span className="section-meta tabular">最高 {Math.max(...buckets.map((b) => b.km)).toFixed(1)} km</span>
      </div>

      <svg viewBox="0 0 320 112" width="100%" style={{ display: 'block' }} role="img" aria-label="近几个月跑量对比柱状图">
        <line x1="8" y1="84" x2="312" y2="84" stroke="#E2DDD2" strokeWidth="1" />
        {buckets.map((b, i) => {
          const slotW = 304 / monthsCount
          const barW = Math.min(28, slotW * 0.56)
          const x = 8 + i * slotW + (slotW - barW) / 2
          const barH = b.km > 0 ? Math.max(8, (b.km / maxKm) * 58) : 3
          const y = 84 - barH
          return (
            <g
              key={`${b.year}-${b.month}`}
              style={{ cursor: onSelectMonth ? 'pointer' : 'default' }}
              onClick={() => onSelectMonth?.(b.year, b.month)}
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="4"
                fill={b.isCurrent ? '#3D5242' : b.km > 0 ? 'rgba(61, 82, 66, 0.34)' : '#E8E3D8'}
              />
              {b.km > 0 && (
                <text
                  x={x + barW / 2}
                  y={y - 6}
                  textAnchor="middle"
                  fill={b.isCurrent ? '#1E1C19' : '#8D877D'}
                  fontSize="9.5"
                >
                  {b.km.toFixed(0)}
                </text>
              )}
              <text
                x={x + barW / 2}
                y="101"
                textAnchor="middle"
                fill={b.isCurrent ? '#3D5242' : '#8D877D'}
                fontSize="10"
                fontWeight={b.isCurrent ? 600 : 400}
              >
                {b.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
