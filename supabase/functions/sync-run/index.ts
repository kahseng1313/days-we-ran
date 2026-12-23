// Supabase Edge Function: sync-run
// 双端通用自动同步接口：支持 iOS 快捷指令 (Apple 健康) 与 Android MacroDroid / Tasker
// 部署方式：
//   supabase functions deploy sync-run --no-verify-jwt

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-sync-token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface SyncPayload {
  run_date?: string
  run_type?: 'treadmill' | 'outdoor'
  distance_km?: number
  duration_sec?: number
  steps?: number
  calories?: number
  note?: string
  source?: 'ios_shortcut' | 'manual'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: '仅支持 POST 请求' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: '服务端未配置 Supabase 环境变量' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // 支持 x-sync-token 或 Authorization: Bearer <token>
  const authHeader = req.headers.get('authorization') ?? ''
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : ''
  const syncToken = (req.headers.get('x-sync-token') ?? bearerToken).trim()

  if (!syncToken) {
    return new Response(JSON.stringify({ error: '缺少 x-sync-token 请求头' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let body: SyncPayload
  try {
    body = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: '请求体必须是合法 JSON' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const distanceKm = Number(body.distance_km)
  const durationSec = Math.round(Number(body.duration_sec))
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    return new Response(JSON.stringify({ error: 'distance_km 必须大于 0' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    return new Response(JSON.stringify({ error: 'duration_sec 必须大于 0' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const runDate =
    typeof body.run_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.run_date)
      ? body.run_date
      : new Date().toISOString().slice(0, 10)
  const runType = body.run_type === 'outdoor' ? 'outdoor' : 'treadmill'
  const paceSecPerKm = Math.round(durationSec / distanceKm)
  const steps = body.steps !== undefined && Number(body.steps) >= 0 ? Math.round(Number(body.steps)) : null
  const calories =
    body.calories !== undefined && Number(body.calories) >= 0 ? Math.round(Number(body.calories)) : null

  const supabase = createClient(supabaseUrl, serviceRoleKey)

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('id, nickname')
    .eq('sync_token', syncToken)
    .maybeSingle()

  if (profileErr || !profile) {
    return new Response(JSON.stringify({ error: '无效的同步密钥（sync_token）' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const { data: inserted, error: insertErr } = await supabase
    .from('runs')
    .insert({
      user_id: profile.id,
      run_date: runDate,
      run_type: runType,
      distance_km: Number(distanceKm.toFixed(2)),
      duration_sec: durationSec,
      pace_sec_per_km: paceSecPerKm,
      steps,
      calories,
      note: typeof body.note === 'string' ? body.note.trim() || null : null,
      source: 'ios_shortcut',
    })
    .select('id, run_date, distance_km, duration_sec, pace_sec_per_km, steps')
    .single()

  if (insertErr) {
    return new Response(JSON.stringify({ error: insertErr.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  return new Response(
    JSON.stringify({
      ok: true,
      message: `已为 ${profile.nickname} 同步 ${inserted.distance_km} km`,
      run: inserted,
    }),
    {
      status: 201,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  )
})
