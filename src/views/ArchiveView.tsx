import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Heatmap } from '../components/Heatmap'
import { RunListItem } from '../components/RunListItem'
import { TreadmillVisuals } from '../components/TreadmillVisuals'
import type { RunRecord, RunType } from '../types'
import { getMonthEn, getMonthTitle } from '../utils/format'

interface ArchiveViewProps {
  year: number
  month: number
  onChangeMonth: (delta: number) => void
  allRuns: RunRecord[]
  monthRuns: RunRecord[]
  onSelectRun: (run: RunRecord) => void
}

export function ArchiveView({
  year,
  month,
  onChangeMonth,
  allRuns,
  monthRuns,
  onSelectRun,
}: ArchiveViewProps) {
  const [heatMode, setHeatMode] = useState<'month' | 'year'>('month')
  const [typeFilter, setTypeFilter] = useState<'all' | RunType>('all')

  const filteredRuns = [...monthRuns]
    .filter((r) => (typeFilter === 'all' ? true : r.runType === typeFilter))
    .sort((a, b) => b.runDate.localeCompare(a.runDate))

  const yearRunsCount = allRuns.filter((r) => r.runDate.startsWith(`${year}-`)).length
  const yearKm = allRuns
    .filter((r) => r.runDate.startsWith(`${year}-`))
    .reduce((acc, r) => acc + r.distanceKm, 0)

  return (
    <div className="view-enter">
      <div className="month-switcher">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onChangeMonth(-1)}
          aria-label="上个月"
        >
          <ChevronLeft size={16} />
        </button>

        <div className="month-label">
          <h1 className="month-title">{getMonthTitle(year, month)}</h1>
          <span className="month-en">{getMonthEn(month)}</span>
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={() => onChangeMonth(1)}
          aria-label="下个月"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Heatmap */}
      <section className="section-block" style={{ paddingTop: 0 }}>
        <div className="section-head">
          <h2 className="section-title">活跃热力图</h2>
          <div className="segmented">
            <button
              type="button"
              className={`segmented-btn ${heatMode === 'month' ? 'active' : ''}`}
              onClick={() => setHeatMode('month')}
            >
              本月
            </button>
            <button
              type="button"
              className={`segmented-btn ${heatMode === 'year' ? 'active' : ''}`}
              onClick={() => setHeatMode('year')}
            >
              {year} 年
            </button>
          </div>
        </div>

        <div className="paper-panel">
          <Heatmap runs={allRuns} year={year} month={month} mode={heatMode} />
          <div className="chart-legend" style={{ justifyContent: 'space-between', marginTop: '12px' }}>
            <span className="section-meta tabular">
              {heatMode === 'year'
                ? `${year} 累计 ${yearKm.toFixed(1)} km · ${yearRunsCount} 次`
                : '陶土描边表示当日含户外跑'}
            </span>
            <span className="section-meta">浅 → 深表示里程递增</span>
          </div>
        </div>
      </section>

      {/* Non-GPS Treadmill Visual Graphics */}
      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">跑步机视觉手记</h2>
          <span className="section-meta">点击图形查看详情</span>
        </div>
        <TreadmillVisuals runs={monthRuns} onSelectRun={onSelectRun} />
      </section>

      {/* Full Month List */}
      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">全部记录</h2>
          <div className="segmented">
            <button
              type="button"
              className={`segmented-btn ${typeFilter === 'all' ? 'active' : ''}`}
              onClick={() => setTypeFilter('all')}
            >
              全部
            </button>
            <button
              type="button"
              className={`segmented-btn ${typeFilter === 'treadmill' ? 'active' : ''}`}
              onClick={() => setTypeFilter('treadmill')}
            >
              跑步机
            </button>
            <button
              type="button"
              className={`segmented-btn ${typeFilter === 'outdoor' ? 'active' : ''}`}
              onClick={() => setTypeFilter('outdoor')}
            >
              户外
            </button>
          </div>
        </div>

        {filteredRuns.length > 0 ? (
          <div className="run-list">
            {filteredRuns.map((run) => (
              <RunListItem key={run.id} run={run} onClick={onSelectRun} />
            ))}
          </div>
        ) : (
          <div className="paper-panel empty-state">该筛选条件下暂无记录。</div>
        )}
      </section>
    </div>
  )
}
