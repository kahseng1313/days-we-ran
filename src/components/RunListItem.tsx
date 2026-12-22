import type { RunRecord } from '../types'
import { formatDuration, formatPace, formatSteps, getDayParts, getSourceLabel } from '../utils/format'

interface RunListItemProps {
  run: RunRecord
  onClick: (run: RunRecord) => void
}

export function RunListItem({ run, onClick }: RunListItemProps) {
  const { day, weekday } = getDayParts(run.runDate)
  const tagClass =
    run.source === 'photo_manual'
      ? 'source-tag treadmill-photo'
      : run.source === 'gpx'
        ? 'source-tag outdoor-gpx'
        : 'source-tag'

  return (
    <button type="button" className="run-row" onClick={() => onClick(run)}>
      <div className="run-date-col tabular">
        <span className="run-day">{day}</span>
        <span className="run-weekday">{weekday}</span>
      </div>

      <div className="run-mid-col">
        <div className="run-title-line">
          <span className="run-type-label">
            {run.runType === 'treadmill' ? '跑步机' : '户外跑'}
          </span>
          <span className={tagClass}>{getSourceLabel(run.source)}</span>
        </div>
        <div className="run-meta-line tabular">
          {formatDuration(run.durationSec)} · 配速 {formatPace(run.paceSecPerKm)}
          {run.steps ? ` · ${formatSteps(run.steps)}步` : ''}
        </div>
        {run.note && <div className="run-note-preview">{run.note}</div>}
      </div>

      <div className="run-dist-col tabular">
        <span className="run-dist-num">{run.distanceKm.toFixed(1)}</span>
        <span className="run-dist-unit">km</span>
      </div>
    </button>
  )
}
