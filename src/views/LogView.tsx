import { useMemo, useState } from 'react'
import { Camera, Check, FileUp, Trash2 } from 'lucide-react'
import type { RunRecord, RunSource, RunType } from '../types'
import { estimateStepsFromDistance, formatPace, toDateKey } from '../utils/format'
import { parseGpxFile } from '../utils/gpx'
import { compressPhoto } from '../utils/image'

interface LogViewProps {
  onAddRun: (run: RunRecord) => void
  onToast: (msg: string) => void
}

export function LogView({ onAddRun, onToast }: LogViewProps) {
  const [runType, setRunType] = useState<RunType>('treadmill')
  const [runDate, setRunDate] = useState<string>(toDateKey(new Date()))
  const [distance, setDistance] = useState<string>('')
  const [minutes, setMinutes] = useState<string>('')
  const [seconds, setSeconds] = useState<string>('')
  const [steps, setSteps] = useState<string>('')
  const [calories, setCalories] = useState<string>('')
  const [note, setNote] = useState<string>('')

  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>()
  const [photoSizeLabel, setPhotoSizeLabel] = useState<string | undefined>()
  const [photoBusy, setPhotoBusy] = useState(false)

  const [gpxTrack, setGpxTrack] = useState<[number, number][] | undefined>()
  const [gpxName, setGpxName] = useState<string | undefined>()

  const distNum = Number(distance)
  const totalSec = (Number(minutes) || 0) * 60 + (Number(seconds) || 0)

  const paceSecPerKm = useMemo(() => {
    if (!Number.isFinite(distNum) || distNum <= 0 || totalSec <= 0) return 0
    return totalSec / distNum
  }, [distNum, totalSec])

  const sanityWarning = useMemo(() => {
    if (distNum > 60) return '单次距离超过 60 km，确认一下是否少打了小数点？'
    if (paceSecPerKm > 0 && paceSecPerKm < 150) return '配速快于 2\'30"/km，确认一下距离或时长是否填反了？'
    if (paceSecPerKm > 1200) return '配速慢于 20\'00"/km，可能是一个很轻松的散步，或检查一下时长。'
    return null
  }, [distNum, paceSecPerKm])

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoBusy(true)
    try {
      const result = await compressPhoto(file)
      setPhotoDataUrl(result.dataUrl)
      setPhotoSizeLabel(`${result.originalKb}KB → ${result.compressedKb}KB`)
      onToast('已压缩照片凭证')
    } catch (err) {
      onToast(err instanceof Error ? err.message : '照片处理失败')
    } finally {
      setPhotoBusy(false)
      e.target.value = ''
    }
  }

  const handleGpxChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = await parseGpxFile(file)
      if (parsed.points.length < 2) {
        onToast('未在文件中找到有效 GPS 轨迹点')
        return
      }
      setGpxTrack(parsed.points)
      setGpxName(file.name)
      setRunType('outdoor')
      if (parsed.distanceKm > 0) setDistance(String(parsed.distanceKm))
      if (parsed.durationSec > 0) {
        setMinutes(String(Math.floor(parsed.durationSec / 60)))
        setSeconds(String(parsed.durationSec % 60))
      }
      if (parsed.runDate) setRunDate(parsed.runDate)
      onToast(`已解析 GPX 轨迹（${parsed.points.length} 点）`)
    } catch {
      onToast('GPX 文件解析失败，请确认格式正确')
    } finally {
      e.target.value = ''
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!Number.isFinite(distNum) || distNum <= 0) {
      onToast('请输入有效的跑步公里数')
      return
    }
    if (totalSec <= 0) {
      onToast('请输入有效的跑步时长')
      return
    }

    let source: RunSource = 'manual'
    if (gpxTrack && gpxTrack.length >= 2) source = 'gpx'
    else if (photoDataUrl) source = 'photo_manual'

    const parsedSteps = Number(steps)
    const finalSteps =
      Number.isFinite(parsedSteps) && parsedSteps > 0 ? Math.round(parsedSteps) : undefined
    const parsedCal = Number(calories)
    const finalCal =
      Number.isFinite(parsedCal) && parsedCal > 0 ? Math.round(parsedCal) : undefined

    const newRun: RunRecord = {
      id: `run-${Date.now()}`,
      runDate,
      runType,
      distanceKm: Number(distNum.toFixed(2)),
      durationSec: totalSec,
      paceSecPerKm: totalSec / distNum,
      steps: finalSteps,
      calories: finalCal,
      note: note.trim() || undefined,
      source,
      photoDataUrl,
      photoSizeLabel,
      gpxTrack,
      createdAt: new Date().toISOString(),
    }

    onAddRun(newRun)
    // Reset form
    setDistance('')
    setMinutes('')
    setSeconds('')
    setSteps('')
    setCalories('')
    setNote('')
    setPhotoDataUrl(undefined)
    setPhotoSizeLabel(undefined)
    setGpxTrack(undefined)
    setGpxName(undefined)
  }

  return (
    <div className="view-enter">
      <div style={{ marginBottom: '20px' }}>
        <h1 className="month-title" style={{ marginBottom: '4px' }}>
          记一笔跑步
        </h1>
        <div className="field-hint">
          {runType === 'treadmill'
            ? '拍下跑步机仪表盘留档，核对数字即可轻松记录。'
            : '户外跑可附带 .gpx 文件，详情页会自动绘制素雅轨迹图。'}
        </div>
      </div>

      <form className="form-stack" onSubmit={handleSubmit}>
        {/* Type Switch */}
        <div className="segmented full">
          <button
            type="button"
            className={`segmented-btn ${runType === 'treadmill' ? 'active' : ''}`}
            onClick={() => setRunType('treadmill')}
          >
            跑步机
          </button>
          <button
            type="button"
            className={`segmented-btn ${runType === 'outdoor' ? 'active' : ''}`}
            onClick={() => setRunType('outdoor')}
          >
            户外跑
          </button>
        </div>

        {/* Treadmill Photo Upload */}
        {!photoDataUrl ? (
          <label className="upload-box">
            <input type="file" accept="image/*" onChange={handlePhotoChange} />
            <Camera size={20} strokeWidth={1.6} />
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--ink-primary)' }}>
              {photoBusy
                ? '正在本地压缩图片…'
                : runType === 'treadmill'
                  ? '上传跑步机仪表盘照片（可选）'
                  : '上传户外风景或手表截图（可选）'}
            </span>
            <span className="field-hint">自动压缩至约 100–200KB，节省免费云端空间</span>
          </label>
        ) : (
          <div className="photo-preview-wrap">
            <img src={photoDataUrl} alt="已选择的跑步机照片" />
            <div className="photo-preview-bar">
              <span className="tabular">已压缩：{photoSizeLabel}</span>
              <button
                type="button"
                className="link-btn"
                style={{ color: 'var(--danger)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => {
                  setPhotoDataUrl(undefined)
                  setPhotoSizeLabel(undefined)
                }}
              >
                <Trash2 size={12} /> 移除
              </button>
            </div>
          </div>
        )}

        {/* Optional GPX File Import */}
        {runType === 'outdoor' && (
          <label
            className="paper-panel-inset"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              gap: '10px',
            }}
          >
            <input
              type="file"
              accept=".gpx,application/gpx+xml"
              onChange={handleGpxChange}
              style={{ display: 'none' }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <FileUp size={16} color="#A46148" />
              <span
                style={{
                  fontSize: '12.5px',
                  color: gpxName ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {gpxName ? `已导入：${gpxName}` : '导入 .gpx 轨迹文件（可选）'}
              </span>
            </div>
            {gpxTrack ? (
              <span className="source-tag outdoor-gpx tabular">{gpxTrack.length} 点</span>
            ) : null}
          </label>
        )}

        {/* Date & Distance */}
        <div className="field-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="run-date">
              日期
            </label>
            <input
              id="run-date"
              type="date"
              className="input tabular"
              value={runDate}
              onChange={(e) => setRunDate(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="run-distance">
              距离（km）
            </label>
            <input
              id="run-distance"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.1"
              placeholder="例如 5.00"
              className="input tabular"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Duration */}
        <div className="field-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="run-minutes">
              时长 · 分钟
            </label>
            <input
              id="run-minutes"
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="32"
              className="input tabular"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="run-seconds">
              时长 · 秒
            </label>
            <input
              id="run-seconds"
              type="number"
              inputMode="numeric"
              min="0"
              max="59"
              placeholder="40"
              className="input tabular"
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
            />
          </div>
        </div>

        {/* Auto Pace Preview */}
        <div className="pace-preview">
          <span style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>自动计算平均配速</span>
          <span className="pace-preview-value tabular">
            {paceSecPerKm > 0 ? `${formatPace(paceSecPerKm)} /km` : '—'}
          </span>
        </div>

        {sanityWarning && <div className="warning-note">小提示：{sanityWarning}</div>}

        {/* Steps & Calories */}
        <div className="field-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="run-steps">
              <span>步数（可选）</span>
              {distNum > 0 && !steps && (
                <button
                  type="button"
                  className="link-btn"
                  style={{ fontSize: '11px' }}
                  onClick={() => setSteps(String(estimateStepsFromDistance(distNum)))}
                >
                  估算填入
                </button>
              )}
            </label>
            <input
              id="run-steps"
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="例如 6420"
              className="input tabular"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="run-calories">
              热量 kcal（可选）
            </label>
            <input
              id="run-calories"
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="例如 310"
              className="input tabular"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
            />
          </div>
        </div>

        {/* Note */}
        <div className="field">
          <label className="field-label" htmlFor="run-note">
            简短随笔（可选）
          </label>
          <textarea
            id="run-note"
            className="textarea"
            placeholder="记下今天跑感、天气、或听到的歌…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <button type="submit" className="btn-primary">
          <Check size={16} />
          保存到本地预览
        </button>
      </form>
    </div>
  )
}
