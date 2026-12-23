import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Download, Trash2, X } from 'lucide-react'
import type { RunRecord } from '../types'
import { formatDuration, formatPace, getDayParts, getSourceLabel } from '../utils/format'
import { OutdoorMap } from './OutdoorMap'

interface RunDetailSheetProps {
  run: RunRecord | null
  onClose: () => void
  onDelete: (id: string) => void
  onToast?: (msg: string) => void
}

function TreadmillCardGraphic({ run }: { run: RunRecord }) {
  const bars = 24
  const seed = run.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  return (
    <div
      className="paper-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        padding: '16px',
      }}
    >
      <div className="section-head" style={{ marginBottom: 0 }}>
        <span className="section-meta">跑步机节奏印记 · 无 GPS</span>
        <span className="section-meta tabular">{formatPace(run.paceSecPerKm)} /km</span>
      </div>
      <svg viewBox="0 0 300 44" width="100%" style={{ display: 'block' }} aria-hidden="true">
        {Array.from({ length: bars }).map((_, i) => {
          const wave = Math.sin((i + seed) * 0.65) * 0.5 + 0.5
          const drift = Math.cos((i * 1.1 + seed) * 0.4) * 0.25
          const h = Math.max(8, Math.min(34, Math.round(12 + (wave + drift) * 18)))
          const x = i * (300 / bars) + 2
          const y = 22 - h / 2
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width="6"
              height={h}
              rx="3"
              fill="#3D5242"
              fillOpacity={0.35 + wave * 0.45}
            />
          )
        })}
      </svg>
    </div>
  )
}

export function RunDetailSheet({ run, onClose, onDelete, onToast }: RunDetailSheetProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [exporting, setExporting] = useState(false)

  if (!run) return null
  const { full } = getDayParts(run.runDate)

  const handleDelete = () => {
    if (window.confirm('确定要删除这条跑步记录吗？')) {
      onDelete(run.id)
      onClose()
    }
  }

  const handleSaveCard = async () => {
    if (!cardRef.current) return
    setExporting(true)
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 3,
        cacheBust: true,
        backgroundColor: '#F6F3ED',
      })
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `days-we-ran-${run.runDate}.png`
      a.click()
      onToast?.('已保存单次分享卡片')
    } catch {
      onToast?.('导出图片失败（户外地图瓦片可能受跨域限制，可先用月报海报）')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        <div className="section-head" style={{ marginBottom: '12px' }}>
          <span className="section-meta">单次跑步详情</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭详情">
            <X size={16} />
          </button>
        </div>

        {/* Shareable Card Area */}
        <div
          ref={cardRef}
          style={{
            background: '#F6F3ED',
            borderRadius: '14px',
            padding: '6px 2px 12px',
          }}
        >
          <div style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '12px', color: 'var(--ink-tertiary)' }}>{full}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
              <span className="month-title" style={{ fontSize: '18px' }}>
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
              >
                {getSourceLabel(run.source)}
              </span>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <div className="hero-figure tabular">
              <span className="hero-value" style={{ fontSize: '48px' }}>
                {run.distanceKm.toFixed(2)}
              </span>
              <span className="hero-unit">km</span>
            </div>
          </div>

          <div
            className="metrics-strip"
            style={{ borderTop: '1px solid var(--rule)', marginBottom: '16px' }}
          >
            <div className="metric-item tabular">
              <span className="metric-label">时长</span>
              <span className="metric-value" style={{ fontSize: '17px' }}>
                {formatDuration(run.durationSec)}
              </span>
            </div>
            <div className="metric-item tabular">
              <span className="metric-label">配速</span>
              <span className="metric-value" style={{ fontSize: '17px' }}>
                {formatPace(run.paceSecPerKm)}
              </span>
            </div>
            <div className="metric-item tabular">
              <span className="metric-label">步数</span>
              <span className="metric-value" style={{ fontSize: '17px' }}>
                {run.steps ? run.steps.toLocaleString('zh-CN') : '—'}
              </span>
            </div>
            <div className="metric-item tabular">
              <span className="metric-label">消耗</span>
              <span className="metric-value" style={{ fontSize: '17px' }}>
                {run.calories ? `${run.calories}` : '—'}
              </span>
              {run.calories ? <span className="metric-sub">kcal</span> : null}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '12px' }}>
            {run.gpxTrack && run.gpxTrack.length >= 2 && <OutdoorMap track={run.gpxTrack} />}

            {run.photoDataUrl && (
              <div className="photo-preview-wrap">
                <img src={run.photoDataUrl} alt="跑步机仪表盘照片凭证" />
                <div className="photo-preview-bar">
                  <span>仪表盘留档</span>
                  {run.photoSizeLabel && <span className="tabular">{run.photoSizeLabel}</span>}
                </div>
              </div>
            )}

            {!run.gpxTrack?.length && !run.photoDataUrl && <TreadmillCardGraphic run={run} />}
          </div>

          {run.note && (
            <div
              className="paper-panel-inset"
              style={{
                fontFamily: 'var(--font-serif-cn)',
                fontSize: '13.5px',
                color: 'var(--ink-secondary)',
                lineHeight: 1.7,
              }}
            >
              “{run.note}”
            </div>
          )}

          <div
            style={{
              marginTop: '12px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '10px',
              color: 'var(--ink-tertiary)',
              letterSpacing: '0.06em',
            }}
          >
            <span>我们跑过的日子</span>
            <span style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic' }}>days we ran</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', gap: '10px' }}>
          <button type="button" className="btn-ghost-danger" onClick={handleDelete}>
            <Trash2 size={14} />
            删除记录
          </button>

          <button type="button" className="btn-secondary" disabled={exporting} onClick={handleSaveCard}>
            <Download size={14} />
            {exporting ? '生成中…' : '保存卡片 PNG'}
          </button>
        </div>
      </div>
    </div>
  )
}
