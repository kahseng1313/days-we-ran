import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Download, Share2, X } from 'lucide-react'
import type { RunRecord } from '../types'
import { formatDuration, formatPace, getSourceLabel } from '../utils/format'

export type ShareCardStyle = 'editorial' | 'obsidian' | 'receipt'

interface RunShareCardModalProps {
  run: RunRecord | null
  nickname: string
  groupName: string
  onClose: () => void
  onToast?: (msg: string) => void
}

function formatDotDate(dateStr: string): string {
  return dateStr.replace(/-/g, '.')
}

function buildSplits(run: RunRecord): number[] {
  const count = Math.max(4, Math.min(10, Math.round(run.distanceKm)))
  const seed = run.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  return Array.from({ length: count }).map((_, i) => {
    const wave = Math.sin((i + seed) * 0.85) * 0.5 + 0.5
    const push = i === count - 1 ? 0.2 : 0
    return Math.min(1, 0.36 + wave * 0.48 + push)
  })
}

export function RunShareCardModal({
  run,
  nickname,
  groupName,
  onClose,
  onToast,
}: RunShareCardModalProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [style, setStyle] = useState<ShareCardStyle>('editorial')
  const [exporting, setExporting] = useState(false)

  if (!run) return null

  const isOutdoor = run.runType === 'outdoor'
  const splits = buildSplits(run)
  const dotDate = formatDotDate(run.runDate)
  const runLabel = isOutdoor ? 'OUTDOOR RUN' : 'TREADMILL RUN'
  const runLabelCn = isOutdoor ? '户外跑步' : '跑步机'
  const sourceLabel = getSourceLabel(run.source)

  const handleExport = async (mode: 'download' | 'share') => {
    if (!cardRef.current) return
    setExporting(true)
    try {
      const bgMap: Record<ShareCardStyle, string> = {
        editorial: '#FAF8F4',
        obsidian: '#141513',
        receipt: '#F4F1EA',
      }
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 3,
        cacheBust: true,
        backgroundColor: bgMap[style],
      })
      const filename = `days-we-ran-${run.runDate}-${style}.png`

      if (mode === 'share') {
        const res = await fetch(dataUrl)
        const blob = await res.blob()
        const file = new File([blob], filename, { type: 'image/png' })
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `我们跑过的日子 · ${run.distanceKm.toFixed(2)} km`,
            files: [file],
          })
          onToast?.('已呼出系统分享')
          return
        }
      }

      const a = document.createElement('a')
      a.href = dataUrl
      a.download = filename
      a.click()
      onToast?.('已保存高清分享卡片')
    } catch {
      onToast?.('生成失败，请稍后重试')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        <div className="section-head" style={{ marginBottom: '12px' }}>
          <h2 className="month-title" style={{ fontSize: '17px' }}>
            生成单次分享卡
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭分享卡">
            <X size={16} />
          </button>
        </div>

        {/* 3 Style Presets */}
        <div
          className="segmented"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', width: '100%', marginBottom: '16px' }}
        >
          <button
            type="button"
            className={`segmented-btn ${style === 'editorial' ? 'active' : ''}`}
            onClick={() => setStyle('editorial')}
          >
            杂志白
          </button>
          <button
            type="button"
            className={`segmented-btn ${style === 'obsidian' ? 'active' : ''}`}
            onClick={() => setStyle('obsidian')}
          >
            胶片黑
          </button>
          <button
            type="button"
            className={`segmented-btn ${style === 'receipt' ? 'active' : ''}`}
            onClick={() => setStyle('receipt')}
          >
            小票风
          </button>
        </div>

        {/* Fixed-width poster canvas (prevents any mobile wrapping/overlap in PNG export) */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px', overflowX: 'auto' }}>
          {style === 'editorial' && (
            <div
              ref={cardRef}
              style={{
                width: '330px',
                flexShrink: 0,
                background: '#FAF8F4',
                color: '#191815',
                padding: '28px 26px 24px',
                border: '1px solid #DFDAD0',
                fontFamily: 'var(--font-sans)',
                boxSizing: 'border-box',
              }}
            >
              {/* Masthead */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: '14px',
                  borderBottom: '1px solid #191815',
                  fontSize: '10px',
                  letterSpacing: '0.14em',
                  fontWeight: 500,
                }}
              >
                <span style={{ whiteSpace: 'nowrap' }}>DAYS WE RAN</span>
                <span className="tabular" style={{ whiteSpace: 'nowrap', color: '#5F5A52' }}>
                  {dotDate}
                </span>
              </div>

              {/* Label line */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '18px',
                  fontSize: '11px',
                  color: '#6E6960',
                }}
              >
                <span style={{ whiteSpace: 'nowrap', letterSpacing: '0.06em' }}>{runLabelCn}</span>
                <span style={{ whiteSpace: 'nowrap', fontSize: '10.5px', color: isOutdoor ? '#A46148' : '#3D5242' }}>
                  {sourceLabel}
                </span>
              </div>

              {/* Giant Hero Distance */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: '10px',
                  marginTop: '8px',
                  marginBottom: '22px',
                }}
              >
                <span
                  className="tabular"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '68px',
                    fontWeight: 500,
                    lineHeight: 0.9,
                    letterSpacing: '-0.03em',
                    color: '#191815',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {run.distanceKm.toFixed(2)}
                </span>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    letterSpacing: '0.12em',
                    color: '#6E6960',
                    paddingBottom: '8px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  KM
                </span>
              </div>

              {/* 2x2 Architectural Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  borderTop: '1px solid #DFDAD0',
                  borderBottom: '1px solid #DFDAD0',
                }}
                className="tabular"
              >
                <div style={{ padding: '14px 12px 14px 0', borderRight: '1px solid #DFDAD0', borderBottom: '1px solid #DFDAD0' }}>
                  <div style={{ fontSize: '10px', letterSpacing: '0.08em', color: '#8D877D', marginBottom: '4px', whiteSpace: 'nowrap' }}>
                    时长
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '21px', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                    {formatDuration(run.durationSec)}
                  </div>
                </div>
                <div style={{ padding: '14px 0 14px 16px', borderBottom: '1px solid #DFDAD0' }}>
                  <div style={{ fontSize: '10px', letterSpacing: '0.08em', color: '#8D877D', marginBottom: '4px', whiteSpace: 'nowrap' }}>
                    配速 / KM
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '21px', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                    {formatPace(run.paceSecPerKm)}
                  </div>
                </div>
                <div style={{ padding: '14px 12px 14px 0', borderRight: '1px solid #DFDAD0' }}>
                  <div style={{ fontSize: '10px', letterSpacing: '0.08em', color: '#8D877D', marginBottom: '4px', whiteSpace: 'nowrap' }}>
                    步数
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '21px', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                    {run.steps ? run.steps.toLocaleString('zh-CN') : '—'}
                  </div>
                </div>
                <div style={{ padding: '14px 0 14px 16px' }}>
                  <div style={{ fontSize: '10px', letterSpacing: '0.08em', color: '#8D877D', marginBottom: '4px', whiteSpace: 'nowrap' }}>
                    消耗
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '21px', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                    {run.calories ? `${run.calories} kcal` : '—'}
                  </div>
                </div>
              </div>

              {/* Minimal Pace Rhythm Bars */}
              <div style={{ marginTop: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '38px' }}>
                  {splits.map((v, i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: `${Math.round(v * 100)}%`,
                        background: isOutdoor ? '#A46148' : '#3D5242',
                        opacity: 0.32 + v * 0.68,
                        borderRadius: '1.5px',
                      }}
                    />
                  ))}
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '9px',
                    letterSpacing: '0.08em',
                    color: '#8D877D',
                    marginTop: '6px',
                  }}
                  className="tabular"
                >
                  <span style={{ whiteSpace: 'nowrap' }}>0 KM</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{runLabel}</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{run.distanceKm.toFixed(1)} KM</span>
                </div>
              </div>

              {/* Optional Note */}
              {run.note && (
                <div
                  style={{
                    marginTop: '18px',
                    paddingTop: '14px',
                    borderTop: '1px solid #EBE6DC',
                    fontFamily: 'var(--font-serif-cn)',
                    fontSize: '12.5px',
                    color: '#4F4B43',
                    lineHeight: 1.65,
                  }}
                >
                  “{run.note}”
                </div>
              )}

              {/* Footer */}
              <div
                style={{
                  marginTop: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '10px',
                  color: '#8D877D',
                  letterSpacing: '0.05em',
                }}
              >
                <span style={{ whiteSpace: 'nowrap' }}>我们跑过的日子</span>
                <span style={{ whiteSpace: 'nowrap' }}>{nickname}</span>
              </div>
            </div>
          )}

          {style === 'obsidian' && (
            <div
              ref={cardRef}
              style={{
                width: '330px',
                flexShrink: 0,
                background: '#141513',
                color: '#F4F2EC',
                padding: '28px 26px 24px',
                border: '1px solid #2A2C27',
                fontFamily: 'var(--font-sans)',
                boxSizing: 'border-box',
              }}
            >
              {/* Top Row */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '10px',
                  letterSpacing: '0.14em',
                  color: 'rgba(244,242,236,0.58)',
                }}
              >
                <span style={{ whiteSpace: 'nowrap' }}>{runLabel}</span>
                <span className="tabular" style={{ whiteSpace: 'nowrap' }}>{dotDate}</span>
              </div>

              {/* Bold Athlete Hero */}
              <div style={{ marginTop: '28px', marginBottom: '28px' }}>
                <div
                  className="tabular"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '78px',
                    fontWeight: 500,
                    lineHeight: 0.88,
                    letterSpacing: '-0.035em',
                    color: '#F4F2EC',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {run.distanceKm.toFixed(2)}
                </div>
                <div
                  style={{
                    marginTop: '10px',
                    fontSize: '12px',
                    letterSpacing: '0.18em',
                    color: isOutdoor ? '#E39B7E' : '#C3D3B3',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  KILOMETERS · {runLabelCn}
                </div>
              </div>

              {/* Crisp Dark Bars */}
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '5px', height: '42px', marginBottom: '22px' }}>
                {splits.map((v, i) => (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      height: `${Math.round(v * 100)}%`,
                      background: isOutdoor ? '#E39B7E' : '#C3D3B3',
                      opacity: 0.25 + v * 0.75,
                      borderRadius: '2px',
                    }}
                  />
                ))}
              </div>

              {/* Horizontal Metrics */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: '10px',
                  paddingTop: '16px',
                  borderTop: '1px solid rgba(244,242,236,0.14)',
                }}
                className="tabular"
              >
                <div>
                  <div style={{ fontSize: '9.5px', color: 'rgba(244,242,236,0.48)', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
                    TIME
                  </div>
                  <div style={{ fontSize: '17px', fontWeight: 500, marginTop: '4px', whiteSpace: 'nowrap' }}>
                    {formatDuration(run.durationSec)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '9.5px', color: 'rgba(244,242,236,0.48)', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
                    PACE
                  </div>
                  <div style={{ fontSize: '17px', fontWeight: 500, marginTop: '4px', whiteSpace: 'nowrap' }}>
                    {formatPace(run.paceSecPerKm)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '9.5px', color: 'rgba(244,242,236,0.48)', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
                    STEPS
                  </div>
                  <div style={{ fontSize: '17px', fontWeight: 500, marginTop: '4px', whiteSpace: 'nowrap' }}>
                    {run.steps ? run.steps.toLocaleString('zh-CN') : '—'}
                  </div>
                </div>
              </div>

              {run.note && (
                <div
                  style={{
                    marginTop: '18px',
                    fontFamily: 'var(--font-serif-cn)',
                    fontSize: '12px',
                    color: 'rgba(244,242,236,0.74)',
                    lineHeight: 1.65,
                  }}
                >
                  {run.note}
                </div>
              )}

              <div
                style={{
                  marginTop: '22px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '10px',
                  color: 'rgba(244,242,236,0.45)',
                  letterSpacing: '0.08em',
                }}
              >
                <span style={{ whiteSpace: 'nowrap' }}>DAYS WE RAN</span>
                <span style={{ whiteSpace: 'nowrap' }}>{nickname}</span>
              </div>
            </div>
          )}

          {style === 'receipt' && (
            <div
              ref={cardRef}
              style={{
                width: '316px',
                flexShrink: 0,
                background: '#F4F1EA',
                color: '#1E1D1A',
                padding: '26px 24px 22px',
                border: '1px solid #DCD6C9',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                <div style={{ fontSize: '15px', fontWeight: 700, letterSpacing: '0.12em', whiteSpace: 'nowrap' }}>
                  DAYS WE RAN
                </div>
                <div style={{ fontSize: '10px', color: '#6E6960', marginTop: '4px', whiteSpace: 'nowrap' }}>
                  {groupName} · 我们跑过的日子
                </div>
              </div>

              <div style={{ borderTop: '1px dashed #B5AEA0', margin: '12px 0' }} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '11.5px' }} className="tabular">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6E6960', whiteSpace: 'nowrap' }}>DATE</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{dotDate}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6E6960', whiteSpace: 'nowrap' }}>RUNNER</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{nickname}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6E6960', whiteSpace: 'nowrap' }}>MODE</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{runLabelCn}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6E6960', whiteSpace: 'nowrap' }}>SOURCE</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{sourceLabel}</span>
                </div>
              </div>

              <div style={{ borderTop: '1px dashed #B5AEA0', margin: '12px 0' }} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }} className="tabular">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '16px' }}>
                  <span style={{ whiteSpace: 'nowrap' }}>DISTANCE</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{run.distanceKm.toFixed(2)} KM</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6E6960', whiteSpace: 'nowrap' }}>DURATION</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{formatDuration(run.durationSec)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6E6960', whiteSpace: 'nowrap' }}>AVG PACE</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{formatPace(run.paceSecPerKm)} /KM</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6E6960', whiteSpace: 'nowrap' }}>STEPS</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{run.steps ? run.steps.toLocaleString('zh-CN') : '—'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6E6960', whiteSpace: 'nowrap' }}>ENERGY</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{run.calories ? `${run.calories} KCAL` : '—'}</span>
                </div>
              </div>

              {run.note && (
                <>
                  <div style={{ borderTop: '1px dashed #B5AEA0', margin: '12px 0' }} />
                  <div
                    style={{
                      fontFamily: 'var(--font-serif-cn)',
                      fontSize: '12px',
                      color: '#3F3B34',
                      lineHeight: 1.65,
                      textAlign: 'center',
                    }}
                  >
                    {run.note}
                  </div>
                </>
              )}

              <div style={{ borderTop: '1px dashed #B5AEA0', margin: '14px 0 12px' }} />

              {/* Decorative Barcode */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: '2px', height: '28px', alignItems: 'stretch' }}>
                {Array.from({ length: 34 }).map((_, i) => {
                  const w = ((i * 7 + run.durationSec) % 3 === 0 ? 3 : 1.5)
                  const op = (i * 13 + run.durationSec) % 5 === 0 ? 0.25 : 0.85
                  return (
                    <div
                      key={i}
                      style={{
                        width: `${w}px`,
                        background: '#1E1D1A',
                        opacity: op,
                      }}
                    />
                  )
                })}
              </div>

              <div style={{ textAlign: 'center', fontSize: '9.5px', color: '#6E6960', marginTop: '8px', letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>
                THANK YOU FOR RUNNING
              </div>
            </div>
          )}
        </div>

        {/* Export Actions */}
        <div className="field-grid-2">
          <button
            type="button"
            className="btn-secondary"
            disabled={exporting}
            onClick={() => handleExport('share')}
          >
            <Share2 size={14} />
            系统分享
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={exporting}
            onClick={() => handleExport('download')}
          >
            <Download size={14} />
            {exporting ? '生成中…' : '保存 PNG'}
          </button>
        </div>
      </div>
    </div>
  )
}
