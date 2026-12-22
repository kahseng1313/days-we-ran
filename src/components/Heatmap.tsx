import type { RunRecord } from '../types'
import { daysInMonth, toDateKey } from '../utils/format'

interface HeatmapProps {
  runs: RunRecord[]
  year: number
  month: number
  mode: 'month' | 'year'
}

function intensityClass(km: number): string {
  if (km <= 0) return ''
  if (km < 4) return 'l1'
  if (km < 6) return 'l2'
  if (km < 8) return 'l3'
  return 'l4'
}

export function Heatmap({ runs, year, month, mode }: HeatmapProps) {
  const byDate = new Map<string, { km: number; hasOutdoor: boolean }>()
  for (const r of runs) {
    const prev = byDate.get(r.runDate) ?? { km: 0, hasOutdoor: false }
    byDate.set(r.runDate, {
      km: prev.km + r.distanceKm,
      hasOutdoor: prev.hasOutdoor || r.runType === 'outdoor',
    })
  }

  if (mode === 'month') {
    const totalDays = daysInMonth(year, month)
    const firstWeekday = new Date(year, month, 1).getDay() // 0 = Sun
    const offset = (firstWeekday + 6) % 7 // Monday first

    const cells: (null | { day: number; key: string; km: number; hasOutdoor: boolean })[] = []
    for (let i = 0; i < offset; i++) cells.push(null)
    for (let d = 1; d <= totalDays; d++) {
      const key = toDateKey(new Date(year, month, d))
      const entry = byDate.get(key)
      cells.push({
        day: d,
        key,
        km: entry?.km ?? 0,
        hasOutdoor: entry?.hasOutdoor ?? false,
      })
    }

    const weekLabels = ['一', '二', '三', '四', '五', '六', '日']

    return (
      <div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: '6px',
            marginBottom: '6px',
          }}
        >
          {weekLabels.map((w) => (
            <div
              key={w}
              style={{
                textAlign: 'center',
                fontSize: '10.5px',
                color: 'var(--ink-tertiary)',
              }}
            >
              {w}
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: '6px',
          }}
        >
          {cells.map((cell, idx) =>
            cell ? (
              <div
                key={cell.key}
                title={
                  cell.km > 0
                    ? `${cell.key} · ${cell.km.toFixed(1)} km${cell.hasOutdoor ? '（含户外）' : ''}`
                    : `${cell.key} · 休息`
                }
                style={{
                  aspectRatio: '1',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  background:
                    cell.km <= 0
                      ? 'var(--bg-inset)'
                      : cell.km < 4
                        ? 'rgba(61, 82, 66, 0.22)'
                        : cell.km < 6
                          ? 'rgba(61, 82, 66, 0.44)'
                          : cell.km < 8
                            ? 'rgba(61, 82, 66, 0.68)'
                            : '#3D5242',
                  color: cell.km >= 6 ? '#F6F3ED' : 'var(--ink-secondary)',
                  boxShadow: cell.hasOutdoor ? 'inset 0 0 0 1.5px #A46148' : undefined,
                }}
                className="tabular"
              >
                {cell.day}
              </div>
            ) : (
              <div key={`empty-${idx}`} />
            )
          )}
        </div>
      </div>
    )
  }

  // Year heatmap (compact GitHub-style, scrollable on small phones)
  const start = new Date(year, 0, 1)
  const startOffset = (start.getDay() + 6) % 7
  const end = new Date(year, 11, 31)
  const days: (null | { key: string; km: number; hasOutdoor: boolean })[] = []

  for (let i = 0; i < startOffset; i++) days.push(null)
  for (let dt = new Date(start); dt <= end; dt.setDate(dt.getDate() + 1)) {
    const key = toDateKey(dt)
    const entry = byDate.get(key)
    days.push({
      key,
      km: entry?.km ?? 0,
      hasOutdoor: entry?.hasOutdoor ?? false,
    })
  }

  return (
    <div className="heatmap-wrap">
      <div className="heatmap-grid" style={{ width: 'max-content' }}>
        {days.map((cell, i) =>
          cell ? (
            <div
              key={cell.key}
              className={`heat-cell ${intensityClass(cell.km)} ${cell.hasOutdoor ? 'outdoor' : ''}`}
              title={
                cell.km > 0
                  ? `${cell.key} · ${cell.km.toFixed(1)} km`
                  : `${cell.key} · 休息`
              }
            />
          ) : (
            <div key={`pad-${i}`} style={{ width: 11, height: 11 }} />
          )
        )}
      </div>
    </div>
  )
}
