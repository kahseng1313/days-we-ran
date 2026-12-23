import { useState } from 'react'
import { ImageDown, Trash2, X } from 'lucide-react'
import type { RunRecord } from '../types'
import { formatDuration, formatPace, getDayParts, getSourceLabel } from '../utils/format'
import { OutdoorMap } from './OutdoorMap'
import { RunShareCardModal } from './RunShareCard'

interface RunDetailSheetProps {
  run: RunRecord | null
  nickname: string
  groupName: string
  onClose: () => void
  onDelete: (id: string) => void
  onToast?: (msg: string) => void
}

function TreadmillCardGraphic({ run }: { run: RunRecord }) {
  const count = Math.max(8, Math.min(18, Math.round(run.distanceKm * 2)))
  const seed = run.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  return (
    <div
      className="paper-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        padding: '16px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <span className="section-meta" style={{ whiteSpace: 'nowrap' }}>
          节奏印记 · 无 GPS
        </span>
        <span className="section-meta tabular" style={{ whiteSpace: 'nowrap' }}>
          {formatPace(run.paceSecPerKm)} /km
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '5px', height: '40px' }} aria-hidden="true">
        {Array.from({ length: count }).map((_, i) => {
          const wave = Math.sin((i + seed) * 0.72) * 0.5 + 0.5
          const pct = Math.round(32 + wave * 68)
          return (
            <div
              key={i}
              style={{
                flex: 1,
                height: `${pct}%`,
                borderRadius: '2px',
                background: '#3D5242',
                opacity: 0.28 + wave * 0.62,
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

export function RunDetailSheet({
  run,
  nickname,
  groupName,
  onClose,
  onDelete,
  onToast,
}: RunDetailSheetProps) {
  const [shareOpen, setShareOpen] = useState(false)

  if (!run) return null
  const { full } = getDayParts(run.runDate)

  const handleDelete = () => {
    if (window.confirm('确定要删除这条跑步记录吗？')) {
      onDelete(run.id)
      onClose()
    }
  }

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true">
        <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
          <div className="sheet-handle" />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '14px',
            }}
          >
            <span className="section-meta tabular" style={{ whiteSpace: 'nowrap' }}>
              {full}
            </span>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭详情">
              <X size={16} />
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '8px',
              flexWrap: 'wrap',
            }}
          >
            <span className="month-title" style={{ fontSize: '18px', whiteSpace: 'nowrap' }}>
              {run.runType === 'treadmill' ? '跑步机训练' : '户外跑步'}
            </span>
            <span
              className={`source-tag ${
                run.source === 'photo_manual'
                  ? 'treadmill-photo'
                  : run.source === 'gpx'
                    ? 'outdoor-gpx'
                    : ''
              }`}
              style={{ whiteSpace: 'nowrap' }}
            >
              {getSourceLabel(run.source)}
            </span>
          </div>

          <div style={{ marginBottom: '18px' }}>
            <div className="hero-figure tabular">
              <span className="hero-value" style={{ fontSize: '52px', lineHeight: 1 }}>
                {run.distanceKm.toFixed(2)}
              </span>
              <span className="hero-unit">km</span>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              borderTop: '1px solid var(--rule)',
              borderBottom: '1px solid var(--rule)',
              marginBottom: '18px',
            }}
            className="tabular"
          >
            <div style={{ padding: '12px 10px 12px 0', borderRight: '1px solid var(--rule)', borderBottom: '1px solid var(--rule)' }}>
              <div className="metric-label" style={{ whiteSpace: 'nowrap' }}>时长</div>
              <div className="metric-value" style={{ fontSize: '19px', whiteSpace: 'nowrap' }}>
                {formatDuration(run.durationSec)}
              </div>
            </div>
            <div style={{ padding: '12px 0 12px 14px', borderBottom: '1px solid var(--rule)' }}>
              <div className="metric-label" style={{ whiteSpace: 'nowrap' }}>平均配速</div>
              <div className="metric-value" style={{ fontSize: '19px', whiteSpace: 'nowrap' }}>
                {formatPace(run.paceSecPerKm)} <span style={{ fontSize: '11px', color: 'var(--ink-tertiary)' }}>/km</span>
              </div>
            </div>
            <div style={{ padding: '12px 10px 12px 0', borderRight: '1px solid var(--rule)' }}>
              <div className="metric-label" style={{ whiteSpace: 'nowrap' }}>步数</div>
              <div className="metric-value" style={{ fontSize: '19px', whiteSpace: 'nowrap' }}>
                {run.steps ? run.steps.toLocaleString('zh-CN') : '—'}
              </div>
            </div>
            <div style={{ padding: '12px 0 12px 14px' }}>
              <div className="metric-label" style={{ whiteSpace: 'nowrap' }}>消耗</div>
              <div className="metric-value" style={{ fontSize: '19px', whiteSpace: 'nowrap' }}>
                {run.calories ? (
                  <>
                    {run.calories} <span style={{ fontSize: '11px', color: 'var(--ink-tertiary)' }}>kcal</span>
                  </>
                ) : (
                  '—'
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
            {run.gpxTrack && run.gpxTrack.length >= 2 && <OutdoorMap track={run.gpxTrack} />}

            {run.photoDataUrl && (
              <div className="photo-preview-wrap">
                <img src={run.photoDataUrl} alt="跑步机仪表盘照片凭证" />
                <div className="photo-preview-bar">
                  <span style={{ whiteSpace: 'nowrap' }}>仪表盘留档</span>
                  {run.photoSizeLabel && <span className="tabular" style={{ whiteSpace: 'nowrap' }}>{run.photoSizeLabel}</span>}
                </div>
              </div>
            )}

            {!run.gpxTrack?.length && !run.photoDataUrl && <TreadmillCardGraphic run={run} />}
          </div>

          {run.note && (
            <div
              className="paper-panel-inset"
              style={{
                marginBottom: '18px',
                fontFamily: 'var(--font-serif-cn)',
                fontSize: '13.5px',
                color: 'var(--ink-secondary)',
                lineHeight: 1.7,
              }}
            >
              “{run.note}”
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <button type="button" className="btn-ghost-danger" onClick={handleDelete}>
              <Trash2 size={14} />
              删除记录
            </button>

            <button
              type="button"
              className="btn-primary"
              style={{ width: 'auto', padding: '10px 18px', fontSize: '13px' }}
              onClick={() => setShareOpen(true)}
            >
              <ImageDown size={15} />
              生成分享卡
            </button>
          </div>
        </div>
      </div>

      {shareOpen && (
        <RunShareCardModal
          run={run}
          nickname={nickname}
          groupName={groupName}
          onClose={() => setShareOpen(false)}
          onToast={onToast}
        />
      )}
    </>
  )
}
