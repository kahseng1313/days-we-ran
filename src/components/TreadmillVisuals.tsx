import type { RunRecord } from '../types'
import { formatPace } from '../utils/format'

interface TreadmillVisualsProps {
  runs: RunRecord[]
  onSelectRun: (run: RunRecord) => void
}

export function TreadmillVisuals({ runs, onSelectRun }: TreadmillVisualsProps) {
  const sorted = [...runs].sort((a, b) => a.runDate.localeCompare(b.runDate))
  const maxDist = Math.max(...sorted.map((r) => r.distanceKm), 5)

  // Pace distribution buckets
  const paces = sorted.map((r) => r.paceSecPerKm).filter((p) => Number.isFinite(p) && p > 0)
  const minPace = paces.length ? Math.min(...paces) : 330
  const maxPace = paces.length ? Math.max(...paces) : 450
  const paceSpan = Math.max(20, maxPace - minPace)

  const treadmillCount = sorted.filter((r) => r.runType === 'treadmill').length
  const outdoorCount = sorted.filter((r) => r.runType === 'outdoor').length
  const total = Math.max(1, sorted.length)
  const treadmillPct = Math.round((treadmillCount / total) * 100)

  if (sorted.length === 0) {
    return (
      <div className="paper-panel empty-state">
        本月暂无记录，去「记录」页写下第一笔吧。
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Distance Rhythm Barcode (Editorial Non-GPS Graphic) */}
      <div className="paper-panel">
        <div className="section-head" style={{ marginBottom: '12px' }}>
          <span className="section-title" style={{ fontSize: '13.5px' }}>
            单次里程韵律
          </span>
          <span className="section-meta tabular">共 {sorted.length} 次</span>
        </div>

        <svg
          viewBox="0 0 320 96"
          width="100%"
          style={{ display: 'block', overflow: 'visible' }}
          role="img"
          aria-label="单次里程韵律条形图"
        >
          <line x1="0" y1="74" x2="320" y2="74" stroke="#E2DDD2" strokeWidth="1" />
          {sorted.map((r, i) => {
            const slotW = 320 / Math.max(sorted.length, 6)
            const barW = Math.min(18, Math.max(6, slotW * 0.56))
            const x = i * slotW + (slotW - barW) / 2
            const barH = Math.max(10, (r.distanceKm / maxDist) * 58)
            const y = 74 - barH
            const isOutdoor = r.runType === 'outdoor'
            return (
              <g
                key={r.id}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelectRun(r)}
              >
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="2.5"
                  fill={isOutdoor ? '#A46148' : '#3D5242'}
                  fillOpacity={0.85}
                />
                <text
                  x={x + barW / 2}
                  y="89"
                  textAnchor="middle"
                  fill="#8D877D"
                  fontSize="8.5"
                >
                  {Number(r.runDate.split('-')[2])}
                </text>
              </g>
            )
          })}
        </svg>

        <div className="chart-legend" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '12px' }}>
            <span className="legend-item">
              <span className="legend-dot" />
              跑步机 {treadmillCount}
            </span>
            <span className="legend-item">
              <span className="legend-dot outdoor" />
              户外 {outdoorCount}
            </span>
          </div>
          <span className="section-meta tabular">跑步机占比 {treadmillPct}%</span>
        </div>
      </div>

      {/* Pace Strip (No-GPS Treadmill Rhythm Band) */}
      <div className="paper-panel">
        <div className="section-head" style={{ marginBottom: '12px' }}>
          <span className="section-title" style={{ fontSize: '13.5px' }}>
            配速分布带
          </span>
          <span className="section-meta tabular">
            {formatPace(minPace)} — {formatPace(maxPace)} /km
          </span>
        </div>

        <svg
          viewBox="0 0 320 46"
          width="100%"
          style={{ display: 'block' }}
          role="img"
          aria-label="配速分布带"
        >
          <line x1="10" y1="22" x2="310" y2="22" stroke="#E2DDD2" strokeWidth="1.5" strokeLinecap="round" />
          {sorted.map((r) => {
            const ratio = (r.paceSecPerKm - minPace) / paceSpan
            // Faster pace on the right? Let's put slower left, faster right for intuitive progress
            const cx = 310 - ratio * 300
            const radius = Math.min(8, Math.max(4, 3 + r.distanceKm * 0.45))
            return (
              <circle
                key={r.id}
                cx={cx}
                cy="22"
                r={radius}
                fill={r.runType === 'outdoor' ? '#A46148' : '#3D5242'}
                fillOpacity="0.68"
                stroke="#FCFBF8"
                strokeWidth="1.2"
                style={{ cursor: 'pointer' }}
                onClick={() => onSelectRun(r)}
              />
            )
          })}
          <text x="10" y="42" fill="#8D877D" fontSize="9">
            更轻松
          </text>
          <text x="310" y="42" textAnchor="end" fill="#8D877D" fontSize="9">
            更快节奏
          </text>
        </svg>
      </div>
    </div>
  )
}
