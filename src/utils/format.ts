import type { MonthlySummary, RunRecord, RunSource } from '../types'

const WEEKDAYS_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export function formatPace(secPerKm: number): string {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0) return '—'
  const rounded = Math.round(secPerKm)
  const min = Math.floor(rounded / 60)
  const sec = rounded % 60
  return `${min}'${sec.toString().padStart(2, '0')}"`
}

export function formatDuration(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '0m'
  const rounded = Math.round(totalSec)
  const h = Math.floor(rounded / 3600)
  const m = Math.floor((rounded % 3600) / 60)
  const s = rounded % 60
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`
  if (m === 0) return `${s}s`
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function formatDurationShort(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '0h'
  const h = totalSec / 3600
  if (h >= 1) return `${h.toFixed(1)}h`
  return `${Math.round(totalSec / 60)}m`
}

export function formatSteps(steps: number): string {
  if (!steps || steps <= 0) return '0'
  if (steps >= 10000) return `${(steps / 10000).toFixed(2)}万`
  return steps.toLocaleString('zh-CN')
}

export function getMonthTitle(year: number, month: number): string {
  return `${year}年 ${month + 1}月`
}

export function getMonthEn(month: number): string {
  return MONTHS_EN[month] ?? ''
}

export function getDayParts(dateStr: string): { day: string; weekday: string; full: string } {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  return {
    day: String(d || 1).padStart(2, '0'),
    weekday: WEEKDAYS_CN[dt.getDay()],
    full: `${y}年${m}月${d}日 · ${WEEKDAYS_CN[dt.getDay()]}`,
  }
}

export function getSourceLabel(source: RunSource): string {
  switch (source) {
    case 'ios_shortcut':
      return 'Apple 健康'
    case 'photo_manual':
      return '跑步机照片'
    case 'gpx':
      return 'GPX 轨迹'
    case 'manual':
      return '手动记录'
  }
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function summarizeMonth(runs: RunRecord[], year: number, month: number): MonthlySummary {
  const totalDays = daysInMonth(year, month)
  const dailyAdds = new Array<number>(totalDays).fill(0)

  const monthRuns = runs.filter((r) => {
    const [y, m] = r.runDate.split('-').map(Number)
    return y === year && m - 1 === month
  })

  let totalDistanceKm = 0
  let totalDurationSec = 0
  let totalSteps = 0
  let treadmillCount = 0
  let outdoorCount = 0

  for (const r of monthRuns) {
    totalDistanceKm += r.distanceKm
    totalDurationSec += r.durationSec
    totalSteps += r.steps ?? 0
    if (r.runType === 'treadmill') treadmillCount += 1
    else outdoorCount += 1

    const dayIdx = Number(r.runDate.split('-')[2]) - 1
    if (dayIdx >= 0 && dayIdx < totalDays) {
      dailyAdds[dayIdx] += r.distanceKm
    }
  }

  const dailyCumulative: number[] = []
  let runningTotal = 0
  for (let i = 0; i < totalDays; i++) {
    runningTotal += dailyAdds[i]
    dailyCumulative.push(Number(runningTotal.toFixed(2)))
  }

  const avgPaceSecPerKm = totalDistanceKm > 0 ? totalDurationSec / totalDistanceKm : 0

  return {
    year,
    month,
    totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
    totalDurationSec,
    totalSteps,
    runCount: monthRuns.length,
    avgPaceSecPerKm,
    treadmillCount,
    outdoorCount,
    dailyCumulative,
  }
}

export function estimateStepsFromDistance(distanceKm: number): number {
  return Math.round(distanceKm * 1280)
}

export interface RunningMilestones {
  longestRunKm: number
  activeDays: number
  totalDistanceAllKm: number
  bestStreakDays: number
}

export function computeMilestones(runs: RunRecord[]): RunningMilestones {
  const activeSet = new Set<string>()
  let longestRunKm = 0
  let totalDistanceAllKm = 0

  for (const r of runs) {
    activeSet.add(r.runDate)
    if (r.distanceKm > longestRunKm) longestRunKm = r.distanceKm
    totalDistanceAllKm += r.distanceKm
  }

  const sortedDates = [...activeSet].sort()
  let bestStreakDays = 0
  let currentStreak = 0
  let prevMs: number | null = null

  for (const key of sortedDates) {
    const [y, m, d] = key.split('-').map(Number)
    const ms = new Date(y, m - 1, d).getTime()
    if (prevMs !== null && Math.round((ms - prevMs) / 86400000) === 1) {
      currentStreak += 1
    } else {
      currentStreak = 1
    }
    if (currentStreak > bestStreakDays) bestStreakDays = currentStreak
    prevMs = ms
  }

  return {
    longestRunKm: Number(longestRunKm.toFixed(2)),
    activeDays: activeSet.size,
    totalDistanceAllKm: Number(totalDistanceAllKm.toFixed(1)),
    bestStreakDays,
  }
}
