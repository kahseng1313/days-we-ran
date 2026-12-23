import { supabase } from '../lib/supabase'
import type { ProfileSettings, RunRecord, RunSource, RunType } from '../types'

const PHOTO_BUCKET = 'run-photos'

interface DbRunRow {
  id: string
  user_id: string
  run_date: string
  run_type: RunType
  distance_km: number | string
  duration_sec: number
  pace_sec_per_km: number
  steps: number | null
  calories: number | null
  note: string | null
  source: RunSource
  photo_path: string | null
  photo_size_label: string | null
  gpx_track: [number, number][] | null
  created_at: string
}

interface DbProfileRow {
  id: string
  nickname: string
  group_name: string
  monthly_goal_km: number | string
  sync_token: string
  invite_verified?: boolean | null
  invite_code_used?: string | null
}

export interface ProfileFetchResult {
  profile: ProfileSettings
  inviteVerified: boolean
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',')
  const mimeMatch = header.match(/:(.*?);/)
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg'
  const binary = atob(base64)
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mime })
}

export async function verifyInviteCode(code: string): Promise<boolean> {
  if (!supabase) return false
  const { data, error } = await supabase.rpc('check_invite_code', {
    input_code: code.trim(),
  })
  if (error) return false
  return Boolean(data)
}

export async function redeemInviteCode(code: string, nickname?: string): Promise<boolean> {
  if (!supabase) return false
  const { data, error } = await supabase.rpc('redeem_invite_code', {
    input_code: code.trim(),
    input_nickname: nickname?.trim() || null,
  })
  if (error) return false
  return Boolean(data)
}

export async function fetchProfileWithStatus(userId: string): Promise<ProfileFetchResult | null> {
  if (!supabase) return null
  let { data, error } = await supabase
    .from('profiles')
    .select('id, nickname, group_name, monthly_goal_km, sync_token, invite_verified, invite_code_used')
    .eq('id', userId)
    .maybeSingle()

  let legacySchema = false
  if (error && error.message?.includes('invite_verified')) {
    legacySchema = true
    const fallback = await supabase
      .from('profiles')
      .select('id, nickname, group_name, monthly_goal_km, sync_token')
      .eq('id', userId)
      .maybeSingle()
    data = fallback.data as typeof data
    error = fallback.error
  }

  if (error || !data) return null
  const row = data as DbProfileRow
  return {
    profile: {
      nickname: row.nickname,
      groupName: row.group_name,
      inviteCode: row.invite_code_used || 'RUN-2026-KL',
      syncToken: row.sync_token,
      monthlyGoalKm: Number(row.monthly_goal_km) || 80,
    },
    inviteVerified: legacySchema ? true : Boolean(row.invite_verified),
  }
}

export async function fetchProfile(userId: string): Promise<ProfileSettings | null> {
  const result = await fetchProfileWithStatus(userId)
  return result?.profile ?? null
}

export async function saveProfile(userId: string, profile: ProfileSettings): Promise<void> {
  if (!supabase) return
  const { error } = await supabase
    .from('profiles')
    .update({
      nickname: profile.nickname,
      group_name: profile.groupName,
      monthly_goal_km: profile.monthlyGoalKm,
      sync_token: profile.syncToken,
    })
    .eq('id', userId)
  if (error) throw error
}

export async function fetchRuns(): Promise<RunRecord[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('runs')
    .select('*')
    .order('run_date', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) throw error
  const rows = (data ?? []) as DbRunRow[]

  // Batch create signed URLs for private photos (valid 1 hour)
  const photoPaths = rows.map((r) => r.photo_path).filter((p): p is string => Boolean(p))
  const signedMap = new Map<string, string>()

  if (photoPaths.length > 0) {
    const { data: signed } = await supabase.storage
      .from(PHOTO_BUCKET)
      .createSignedUrls(photoPaths, 3600)
    if (signed) {
      for (const item of signed) {
        if (item.path && item.signedUrl) signedMap.set(item.path, item.signedUrl)
      }
    }
  }

  return rows.map((r) => ({
    id: r.id,
    runDate: r.run_date,
    runType: r.run_type,
    distanceKm: Number(r.distance_km),
    durationSec: r.duration_sec,
    paceSecPerKm: r.pace_sec_per_km,
    steps: r.steps ?? undefined,
    calories: r.calories ?? undefined,
    note: r.note ?? undefined,
    source: r.source,
    photoDataUrl: r.photo_path ? signedMap.get(r.photo_path) : undefined,
    photoSizeLabel: r.photo_size_label ?? undefined,
    gpxTrack: Array.isArray(r.gpx_track) ? r.gpx_track : undefined,
    createdAt: r.created_at,
  }))
}

export async function createRunInCloud(userId: string, run: RunRecord): Promise<RunRecord> {
  if (!supabase) return run

  let photoPath: string | null = null
  if (run.photoDataUrl && run.photoDataUrl.startsWith('data:')) {
    const blob = dataUrlToBlob(run.photoDataUrl)
    const path = `${userId}/${Date.now()}.jpg`
    const { error: uploadErr } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, {
      contentType: 'image/jpeg',
      upsert: false,
    })
    if (uploadErr) throw uploadErr
    photoPath = path
  }

  const { data, error } = await supabase
    .from('runs')
    .insert({
      user_id: userId,
      run_date: run.runDate,
      run_type: run.runType,
      distance_km: run.distanceKm,
      duration_sec: run.durationSec,
      pace_sec_per_km: Math.round(run.paceSecPerKm),
      steps: run.steps ?? null,
      calories: run.calories ?? null,
      note: run.note ?? null,
      source: run.source,
      photo_path: photoPath,
      photo_size_label: run.photoSizeLabel ?? null,
      gpx_track: run.gpxTrack ?? null,
    })
    .select('*')
    .single()

  if (error) throw error
  const inserted = data as DbRunRow

  let signedUrl = run.photoDataUrl
  if (photoPath) {
    const { data: signed } = await supabase.storage
      .from(PHOTO_BUCKET)
      .createSignedUrl(photoPath, 3600)
    if (signed?.signedUrl) signedUrl = signed.signedUrl
  }

  return {
    ...run,
    id: inserted.id,
    photoDataUrl: signedUrl,
    createdAt: inserted.created_at,
  }
}

export async function deleteRunInCloud(runId: string): Promise<void> {
  if (!supabase) return
  const { data: existing } = await supabase
    .from('runs')
    .select('photo_path')
    .eq('id', runId)
    .maybeSingle()

  const { error } = await supabase.from('runs').delete().eq('id', runId)
  if (error) throw error

  const photoPath = (existing as { photo_path?: string | null } | null)?.photo_path
  if (photoPath) {
    await supabase.storage.from(PHOTO_BUCKET).remove([photoPath])
  }
}
