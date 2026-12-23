import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Download, Share2, X } from 'lucide-react'
import type { MonthlySummary, RunRecord } from '../types'
import {
  daysInMonth,
  formatDurationShort,
  formatPace,
  formatSteps,
  getMonthEn,
  getMonthTitle,
  toDateKey,
} from '../utils/format'

interface MonthlyPosterSheetProps {
  open: boolean
  onClose: () => void
  summary: MonthlySummary
  previous: MonthlySummary
  monthRuns: RunRecord[]
  nickname: string
  groupName: string
  onToast: (msg: string) => void
}

type PosterTheme = 'paper' | 'moss'

export function MonthlyPosterSheet({
  open,
  onClose,
  summary,
  previous,
  monthRuns,
  nickname,
  groupName,
  onToast,
}: MonthlyPosterSheetProps) {
  const posterRef = useRef<HTMLDivElement | null>(null)
  const [theme, setTheme] = useState<PosterTheme>('paper')
  const [caption, setCaption] = useState('一步一步，把普通的日子跑出回响。')
  const [exporting, setExporting] = useState(false)

  if (!open) return null

  const isMoss = theme === 'moss'
  const bg = isMoss ? '#2F4034' : '#F6F3ED'
  const cardInk = isMoss ? '#F4F1EA' : '#1E1C19'
  const mutedInk = isMoss ? 'rgba(244,241,234,0.68)' : '#6D685E'
  const rule = isMoss ? 'rgba(244,241,234,0.18)' : '#DDD7CA'
  const accent = isMoss ? '#E6C29F' : '#3D5242'
  const outdoorDot = isMoss ? '#E69F83' : '#A46148'
  const emptyDot = isMoss ? 'rgba(244,241,234,0.14)' : '#E5E0D5'

  const totalDays = daysInMonth(summary.year, summary.month)
  const byDate = new Map<string, { km: number; hasOutdoor: boolean }>()
  for (const r of monthRuns) {
    const prev = byDate.get(r.runDate) ?? { km: 0, hasOutdoor: false }
    byDate.set(r.runDate, {
      km: prev.km + r.distanceKm,
      hasOutdoor: prev.hasOutdoor || r.runType === 'outdoor',
    })
  }

  const diffKm = summary.totalDistanceKm - previous.totalDistanceKm
  const maxVal = Math.max(summary.totalDistanceKm, previous.totalDistanceKm, 20) * 1.12
  const chartW = 264
  const chartH = 56
  const pts = summary.dailyCumulative.map((v, i) => {
    const x = (i / Math.max(1, totalDays - 1)) * chartW
    const y = chartH - (v / maxVal) * (chartH - 6) - 3
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
  })
  const prevPts = previous.dailyCumulative.map((v, i) => {
    const x = (i / Math.max(1, Math.max(previous.dailyCumulative.length, totalDays) - 1)) * chartW
    const y = chartH - (v / maxVal) * (chartH - 6) - 3
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
  })

  const generatePngDataUrl = async (): Promise<string> => {
    if (!posterRef.current) throw new Error('海报未就绪')
    return await toPng(posterRef.current, {
      pixelRatio: 3,
      cacheBust: true,
      backgroundColor: bg,
    })
  }

  const handleDownload = async () => {
    setExporting(true)
    try {
      const dataUrl = await generatePngDataUrl()
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `days-we-ran-${summary.year}-${String(summary.month + 1).padStart(2, '0')}.png`
      a.click()
      onToast('已生成并保存月报海报')
    } catch {
      onToast('生成图片失败，请稍后重试')
    } finally {
      setExporting(false)
    }
  }

  const handleShare = async () => {
    setExporting(true)
    try {
      const dataUrl = await generatePngDataUrl()
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const file = new File(
        [blob],
        `days-we-ran-${summary.year}-${String(summary.month + 1).padStart(2, '0')}.png`,
        { type: 'image/png' }
      )
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `我们跑过的日子 · ${getMonthTitle(summary.year, summary.month)}`,
          files: [file],
        })
        onToast('已呼出系统分享')
      } else {
        const a = document.createElement('a')
        a.href = dataUrl
        a.download = file.name
        a.click()
        onToast('当前浏览器不支持直接分享，已为你保存图片')
      }
    } catch {
      onToast('分享已取消或暂不支持')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        <div className="section-head" style={{ marginBottom: '14px' }}>
          <h2 className="month-title" style={{ fontSize: '18px' }}>
            生成月度海报
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭海报">
            <X size={16} />
          </button>
        </div>

        {/* Theme Switch */}
        <div className="segmented full" style={{ marginBottom: '14px' }}>
          <button
            type="button"
            className={`segmented-btn ${theme === 'paper' ? 'active' : ''}`}
            onClick={() => setTheme('paper')}
          >
            暖纸白
          </button>
          <button
            type="button"
            className={`segmented-btn ${theme === 'moss' ? 'active' : ''}`}
            onClick={() => setTheme('moss')}
          >
            深苔绿
          </button>
        </div>

        {/* Printable Poster Preview */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            marginBottom: '14px',
          }}
        >
          <div
            ref={posterRef}
            style={{
              width: '100%',
              maxWidth: '320px',
              background: bg,
              color: cardInk,
              borderRadius: '14px',
              padding: '26px 24px 22px',
              border: `1px solid ${rule}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                borderBottom: `1px solid ${rule}`,
                paddingBottom: '12px',
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-serif-cn)',
                    fontSize: '15px',
                    fontWeight: 500,
                    letterSpacing: '0.06em',
                  }}
                >
                  {getMonthTitle(summary.year, summary.month)}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontStyle: 'italic',
                    fontSize: '12px',
                    color: mutedInk,
                  }}
                >
                  {getMonthEn(summary.month)} · Running Log
                </div>
              </div>
              <div style={{ fontSize: '10.5px', color: mutedInk, letterSpacing: '0.06em' }}>
                {nickname}
              </div>
            </div>

            {/* Big Number */}
            <div>
              <div style={{ fontSize: '10.5px', color: mutedInk, letterSpacing: '0.1em' }}>
                本月累计跑量
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '4px' }}>
                <span
                  className="tabular"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '52px',
                    lineHeight: 1,
                    letterSpacing: '-0.025em',
                  }}
                >
                  {summary.totalDistanceKm.toFixed(1)}
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontStyle: 'italic',
                    fontSize: '17px',
                    color: mutedInk,
                  }}
                >
                  km
                </span>
              </div>
              {previous.totalDistanceKm > 0 && (
                <div style={{ fontSize: '11px', color: accent, marginTop: '6px' }} className="tabular">
                  较上月 {diffKm >= 0 ? '+' : ''}
                  {diffKm.toFixed(1)} km
                </div>
              )}
            </div>

            {/* Mini Stats Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '8px',
                borderTop: `1px solid ${rule}`,
                borderBottom: `1px solid ${rule}`,
                padding: '12px 0',
              }}
              className="tabular"
            >
              <div>
                <div style={{ fontSize: '9.5px', color: mutedInk }}>步数</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '15px' }}>
                  {formatSteps(summary.totalSteps)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '9.5px', color: mutedInk }}>时长</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '15px' }}>
                  {formatDurationShort(summary.totalDurationSec)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '9.5px', color: mutedInk }}>配速</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '15px' }}>
                  {summary.avgPaceSecPerKm > 0 ? formatPace(summary.avgPaceSecPerKm) : '—'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '9.5px', color: mutedInk }}>次数</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '15px' }}>
                  {summary.runCount}
                </div>
              </div>
            </div>

            {/* Mini Cumulative Line */}
            <div>
              <svg viewBox={`0 0 ${chartW} ${chartH}`} width="100%" style={{ display: 'block' }}>
                <path
                  d={prevPts.join(' ')}
                  fill="none"
                  stroke={rule}
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <path
                  d={pts.join(' ')}
                  fill="none"
                  stroke={accent}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Mini Dot Matrix for Days of Month */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(11, 1fr)', gap: '5px' }}>
              {Array.from({ length: totalDays }).map((_, i) => {
                const key = toDateKey(new Date(summary.year, summary.month, i + 1))
                const entry = byDate.get(key)
                const active = Boolean(entry && entry.km > 0)
                return (
                  <div
                    key={key}
                    style={{
                      width: '100%',
                      aspectRatio: '1',
                      borderRadius: '50%',
                      background: !active ? emptyDot : entry?.hasOutdoor ? outdoorDot : accent,
                    }}
                  />
                )
              })}
            </div>

            {/* Poetic Caption & Footer */}
            <div
              style={{
                borderTop: `1px solid ${rule}`,
                paddingTop: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              {caption.trim() && (
                <div
                  style={{
                    fontFamily: 'var(--font-serif-cn)',
                    fontSize: '12.5px',
                    color: cardInk,
                    lineHeight: 1.65,
                  }}
                >
                  {caption}
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '10px',
                  color: mutedInk,
                  letterSpacing: '0.06em',
                }}
              >
                <span>我们跑过的日子</span>
                <span>{groupName}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Editable Caption */}
        <div className="field" style={{ marginBottom: '14px' }}>
          <label className="field-label" htmlFor="poster-caption">
            海报寄语（可修改）
          </label>
          <input
            id="poster-caption"
            className="input"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={40}
          />
        </div>

        {/* Export Actions */}
        <div className="field-grid-2">
          <button type="button" className="btn-secondary" disabled={exporting} onClick={handleShare}>
            <Share2 size={14} />
            系统分享
          </button>
          <button type="button" className="btn-primary" disabled={exporting} onClick={handleDownload}>
            <Download size={14} />
            {exporting ? '生成中…' : '保存 PNG'}
          </button>
        </div>
      </div>
    </div>
  )
}
