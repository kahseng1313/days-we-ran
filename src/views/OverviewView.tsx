import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, ImageDown } from 'lucide-react'
import { CumulativeChart } from '../components/CumulativeChart'
import { RunListItem } from '../components/RunListItem'
import type { MonthlySummary, RunRecord } from '../types'
import {
  formatDurationShort,
  formatPace,
  formatSteps,
  getMonthEn,
  getMonthTitle,
} from '../utils/format'

interface OverviewViewProps {
  year: number
  month: number
  onChangeMonth: (delta: number) => void
  current: MonthlySummary
  previous: MonthlySummary
  goalKm: number
  monthRuns: RunRecord[]
  onSelectRun: (run: RunRecord) => void
  onOpenPoster: () => void
  onGoToArchive: () => void
  onGoToLog: () => void
}

export function OverviewView({
  year,
  month,
  onChangeMonth,
  current,
  previous,
  goalKm,
  monthRuns,
  onSelectRun,
  onOpenPoster,
  onGoToArchive,
  onGoToLog,
}: OverviewViewProps) {
  const diffKm = current.totalDistanceKm - previous.totalDistanceKm
  const hasPrev = previous.totalDistanceKm > 0
  const pctDiff = hasPrev ? Math.round((diffKm / previous.totalDistanceKm) * 100) : null
  const recentRuns = [...monthRuns]
    .sort((a, b) => b.runDate.localeCompare(a.runDate))
    .slice(0, 5)

  return (
    <div className="view-enter">
      {/* Month Switcher */}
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

      {/* Editorial Hero */}
      <section className="hero-block">
        <div className="hero-eyebrow" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>本月累计跑量</span>
          <button
            type="button"
            className="link-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', letterSpacing: '0.02em' }}
            onClick={onOpenPoster}
          >
            <ImageDown size={13} />
            生成月报海报
          </button>
        </div>
        <div className="hero-number-row">
          <div className="hero-figure tabular">
            <span className="hero-value">{current.totalDistanceKm.toFixed(1)}</span>
            <span className="hero-unit">km</span>
          </div>

          {hasPrev ? (
            <div className={`hero-delta tabular ${diffKm >= 0 ? 'up' : 'down'}`}>
              {diffKm >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              <span>
                较上月 {diffKm >= 0 ? '+' : ''}
                {diffKm.toFixed(1)} km
                {pctDiff !== null ? ` (${diffKm >= 0 ? '+' : ''}${pctDiff}%)` : ''}
              </span>
            </div>
          ) : (
            <div className="hero-delta">本月开启新篇章</div>
          )}
        </div>
      </section>

      {/* 4 Core Stats (including Steps) */}
      <section className="metrics-strip" aria-label="月度关键指标">
        <div className="metric-item tabular">
          <span className="metric-label">总步数</span>
          <span className="metric-value">{formatSteps(current.totalSteps)}</span>
          <span className="metric-sub">步</span>
        </div>
        <div className="metric-item tabular">
          <span className="metric-label">总时长</span>
          <span className="metric-value">{formatDurationShort(current.totalDurationSec)}</span>
          <span className="metric-sub">累计</span>
        </div>
        <div className="metric-item tabular">
          <span className="metric-label">平均配速</span>
          <span className="metric-value">
            {current.avgPaceSecPerKm > 0 ? formatPace(current.avgPaceSecPerKm) : '—'}
          </span>
          <span className="metric-sub">/ km</span>
        </div>
        <div className="metric-item tabular">
          <span className="metric-label">跑步次数</span>
          <span className="metric-value">{current.runCount}</span>
          <span className="metric-sub">
            机 {current.treadmillCount} · 外 {current.outdoorCount}
          </span>
        </div>
      </section>

      {/* Progress Curve */}
      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">月度进步曲线</h2>
          <span className="section-meta tabular">
            目标完成 {goalKm > 0 ? `${Math.min(100, Math.round((current.totalDistanceKm / goalKm) * 100))}%` : '—'}
          </span>
        </div>
        <div className="paper-panel">
          <CumulativeChart current={current} previous={previous} goalKm={goalKm} />
        </div>
      </section>

      {/* Recent Runs */}
      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">近期记录</h2>
          {monthRuns.length > 0 ? (
            <button type="button" className="link-btn" onClick={onGoToArchive}>
              查看全部 {monthRuns.length} 条
            </button>
          ) : (
            <button type="button" className="link-btn" onClick={onGoToLog}>
              记一笔
            </button>
          )}
        </div>

        {recentRuns.length > 0 ? (
          <div className="run-list">
            {recentRuns.map((run) => (
              <RunListItem key={run.id} run={run} onClick={onSelectRun} />
            ))}
          </div>
        ) : (
          <div className="paper-panel empty-state">
            这个月还没有留下脚步。
            <br />
            <button
              type="button"
              className="link-btn"
              style={{ marginTop: '8px' }}
              onClick={onGoToLog}
            >
              现在记录第一次
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
