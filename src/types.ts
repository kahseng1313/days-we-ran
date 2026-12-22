export type RunType = 'treadmill' | 'outdoor'

export type RunSource = 'ios_shortcut' | 'photo_manual' | 'gpx' | 'manual'

export type TabKey = 'overview' | 'archive' | 'log' | 'profile'

export interface RunRecord {
  id: string
  runDate: string // YYYY-MM-DD
  runType: RunType
  distanceKm: number
  durationSec: number
  paceSecPerKm: number
  steps?: number
  calories?: number
  note?: string
  source: RunSource
  photoDataUrl?: string
  photoSizeLabel?: string
  gpxTrack?: [number, number][]
  createdAt: string
}

export interface MonthlySummary {
  year: number
  month: number // 0-indexed (0 = Jan)
  totalDistanceKm: number
  totalDurationSec: number
  totalSteps: number
  runCount: number
  avgPaceSecPerKm: number
  treadmillCount: number
  outdoorCount: number
  dailyCumulative: number[] // index 0 = day 1
}

export interface ProfileSettings {
  nickname: string
  groupName: string
  inviteCode: string
  syncToken: string
  monthlyGoalKm: number
}
