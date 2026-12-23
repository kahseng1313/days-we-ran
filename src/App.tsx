import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, Compass, PlusCircle, User } from 'lucide-react'
import { AuthSheet, PENDING_INVITE_CODE_KEY, PENDING_NICKNAME_KEY } from './components/AuthSheet'
import { InviteGateSheet } from './components/InviteGateSheet'
import { MonthlyPosterSheet } from './components/MonthlyPosterSheet'
import { RunDetailSheet } from './components/RunDetailSheet'
import { SplashScreen } from './components/SplashScreen'
import { DEFAULT_PROFILE, SEED_RUNS } from './data/seedRuns'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import {
  createRunInCloud,
  deleteRunInCloud,
  fetchProfileWithStatus,
  fetchRuns,
  redeemInviteCode,
  saveProfile,
} from './services/runsService'
import type { ProfileSettings, RunRecord, TabKey } from './types'
import { summarizeMonth } from './utils/format'
import { ArchiveView } from './views/ArchiveView'
import { LogView } from './views/LogView'
import { OverviewView } from './views/OverviewView'
import { ProfileView } from './views/ProfileView'

const RUNS_KEY = 'days-we-ran:runs:v1'
const PROFILE_KEY = 'days-we-ran:profile:v1'

function loadLocalRuns(): RunRecord[] {
  try {
    const raw = localStorage.getItem(RUNS_KEY)
    if (!raw) return SEED_RUNS
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_RUNS
  } catch {
    return SEED_RUNS
  }
}

function loadLocalProfile(): ProfileSettings {
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    if (!raw) return DEFAULT_PROFILE
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_PROFILE
  }
}

export function App() {
  const [tab, setTab] = useState<TabKey>('overview')
  const [runs, setRuns] = useState<RunRecord[]>(() => (isSupabaseConfigured ? [] : loadLocalRuns()))
  const [profile, setProfile] = useState<ProfileSettings>(() =>
    isSupabaseConfigured ? DEFAULT_PROFILE : loadLocalProfile()
  )

  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [userId, setUserId] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string | undefined>()
  const [inviteVerified, setInviteVerified] = useState<boolean | null>(
    isSupabaseConfigured ? null : true
  )
  const [inviteGateError, setInviteGateError] = useState<string | null>(null)
  const [previewMode, setPreviewMode] = useState(false)
  const saveTimerRef = useRef<number | null>(null)

  const [cursor, setCursor] = useState<{ year: number; month: number }>(() => {
    if (isSupabaseConfigured) {
      const now = new Date()
      return { year: now.getFullYear(), month: now.getMonth() }
    }
    return { year: 2026, month: 11 }
  })
  const [selectedRun, setSelectedRun] = useState<RunRecord | null>(null)
  const [posterOpen, setPosterOpen] = useState(false)
  const [showSplash, setShowSplash] = useState(true)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev))
    }, 2600)
  }, [])

  const loadCloudData = useCallback(
    async (uid: string) => {
      try {
        const result = await fetchProfileWithStatus(uid)
        if (result?.profile) {
          setProfile(result.profile)
        }

        let verified = result?.inviteVerified ?? false

        if (!verified) {
          const pendingCode = sessionStorage.getItem(PENDING_INVITE_CODE_KEY)?.trim()
          const pendingNick = sessionStorage.getItem(PENDING_NICKNAME_KEY)?.trim()
          if (pendingCode) {
            const redeemed = await redeemInviteCode(pendingCode, pendingNick || undefined)
            sessionStorage.removeItem(PENDING_INVITE_CODE_KEY)
            sessionStorage.removeItem(PENDING_NICKNAME_KEY)
            if (redeemed) {
              verified = true
              setInviteGateError(null)
              const refreshed = await fetchProfileWithStatus(uid)
              if (refreshed?.profile) setProfile(refreshed.profile)
              showToast('邀请码验证成功，欢迎加入晚风慢跑小队')
            } else {
              setInviteGateError('刚才填写的邀请码无效或已被用完，请重新输入。')
            }
          } else {
            setInviteGateError(null)
          }
        }

        setInviteVerified(verified)

        if (!verified) {
          setRuns([])
          return
        }

        const cloudRuns = await fetchRuns()
        setRuns(cloudRuns)
      } catch {
        showToast('读取云端数据失败，请检查网络或 SQL 配置')
      }
    },
    [showToast]
  )

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    let active = true
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return
      const uid = session?.user?.id ?? null
      setUserId(uid)
      setUserEmail(session?.user?.email)
      if (uid) {
        loadCloudData(uid).finally(() => {
          if (active) setAuthReady(true)
        })
      } else {
        setInviteVerified(null)
        setAuthReady(true)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null
      setUserId(uid)
      setUserEmail(session?.user?.email)
      if (uid) {
        loadCloudData(uid)
      } else {
        setInviteVerified(null)
        setInviteGateError(null)
        setRuns([])
        setProfile(DEFAULT_PROFILE)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadCloudData])

  // Persist local preview mode in localStorage
  useEffect(() => {
    if (isSupabaseConfigured) return
    try {
      localStorage.setItem(RUNS_KEY, JSON.stringify(runs))
    } catch {
      // Ignore quota exceeded
    }
  }, [runs])

  useEffect(() => {
    if (isSupabaseConfigured) return
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
    } catch {
      // Ignore
    }
  }, [profile])

  const changeMonth = (delta: number) => {
    setCursor((prev) => {
      const dt = new Date(prev.year, prev.month + delta, 1)
      return { year: dt.getFullYear(), month: dt.getMonth() }
    })
  }

  const prevDate = useMemo(
    () => new Date(cursor.year, cursor.month - 1, 1),
    [cursor.year, cursor.month]
  )

  const currentSummary = useMemo(
    () => summarizeMonth(runs, cursor.year, cursor.month),
    [runs, cursor.year, cursor.month]
  )
  const previousSummary = useMemo(
    () => summarizeMonth(runs, prevDate.getFullYear(), prevDate.getMonth()),
    [runs, prevDate]
  )

  const monthRuns = useMemo(
    () =>
      runs.filter((r) => {
        const [y, m] = r.runDate.split('-').map(Number)
        return y === cursor.year && m - 1 === cursor.month
      }),
    [runs, cursor.year, cursor.month]
  )

  const handleAddRun = async (run: RunRecord) => {
    if (isSupabaseConfigured && userId) {
      try {
        const saved = await createRunInCloud(userId, run)
        setRuns((prev) => [saved, ...prev])
        const [y, m] = saved.runDate.split('-').map(Number)
        if (y && m) setCursor({ year: y, month: m - 1 })
        setTab('overview')
        showToast(`已同步到云端：${saved.distanceKm.toFixed(1)} km`)
      } catch {
        showToast('保存到云端失败，请稍后重试')
      }
      return
    }

    setRuns((prev) => [run, ...prev])
    const [y, m] = run.runDate.split('-').map(Number)
    if (y && m) setCursor({ year: y, month: m - 1 })
    setTab('overview')
    showToast(`已记录 ${run.distanceKm.toFixed(1)} km`)
  }

  const handleDeleteRun = async (id: string) => {
    if (isSupabaseConfigured && userId) {
      try {
        await deleteRunInCloud(id)
        setRuns((prev) => prev.filter((r) => r.id !== id))
        showToast('已从云端删除')
      } catch {
        showToast('删除失败，请稍后重试')
      }
      return
    }

    setRuns((prev) => prev.filter((r) => r.id !== id))
    showToast('已删除该条记录')
  }

  const handleUpdateProfile = (next: ProfileSettings) => {
    setProfile(next)
    if (isSupabaseConfigured && userId) {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = window.setTimeout(() => {
        saveProfile(userId, next).catch(() => {
          showToast('保存设置失败，请稍后重试')
        })
      }, 500)
    }
  }

  const handleSignOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    showToast('已退出登录')
  }

  const handleResetDemo = () => {
    if (window.confirm('确定恢复到默认示例数据吗？本地新增的记录将被替换。')) {
      setRuns(SEED_RUNS)
      setProfile(DEFAULT_PROFILE)
      setCursor({ year: 2026, month: 11 })
      showToast('已恢复示例数据')
    }
  }

  if (!authReady) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--ink-tertiary)',
          fontSize: '13px',
        }}
      >
        正在连接云端…
      </div>
    )
  }

  const handleSkipAuth = () => {
    setPreviewMode(true)
    setRuns(loadLocalRuns())
    setProfile(loadLocalProfile())
    setCursor({ year: 2026, month: 11 })
    setShowSplash(true)
    showToast('已进入预览模式，可自由体验全部功能')
  }

  if (isSupabaseConfigured && !userId && !previewMode) {
    return (
      <>
        <AuthSheet
          onSuccess={() => {
            setPreviewMode(false)
            if (supabase) {
              supabase.auth.getSession().then(({ data: { session } }) => {
                if (session?.user?.id) loadCloudData(session.user.id)
              })
            }
          }}
          onSkip={handleSkipAuth}
          onToast={showToast}
        />
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </>
    )
  }

  if (isSupabaseConfigured && userId && inviteVerified === null && !previewMode) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--ink-tertiary)',
          fontSize: '13px',
        }}
      >
        正在验证账号状态…
      </div>
    )
  }

  if (isSupabaseConfigured && userId && inviteVerified === false && !previewMode) {
    return (
      <>
        <InviteGateSheet
          userEmail={userEmail}
          defaultNickname={profile.nickname !== '跑者' ? profile.nickname : ''}
          initialError={inviteGateError}
          onVerified={() => {
            setInviteGateError(null)
            loadCloudData(userId)
          }}
          onSignOut={handleSignOut}
          onToast={showToast}
        />
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </>
    )
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-mark">
          <span className="brand-cn">我们跑过的日子</span>
          <span className="brand-en">days we ran</span>
        </div>
        <span className="header-tag">{profile.groupName}</span>
      </header>

      <main className="app-main">
        {tab === 'overview' && (
          <OverviewView
            year={cursor.year}
            month={cursor.month}
            onChangeMonth={changeMonth}
            current={currentSummary}
            previous={previousSummary}
            goalKm={profile.monthlyGoalKm}
            monthRuns={monthRuns}
            onSelectRun={setSelectedRun}
            onOpenPoster={() => setPosterOpen(true)}
            onGoToArchive={() => setTab('archive')}
            onGoToLog={() => setTab('log')}
          />
        )}

        {tab === 'archive' && (
          <ArchiveView
            year={cursor.year}
            month={cursor.month}
            onChangeMonth={changeMonth}
            onJumpMonth={(y, m) => setCursor({ year: y, month: m })}
            allRuns={runs}
            monthRuns={monthRuns}
            onSelectRun={setSelectedRun}
          />
        )}

        {tab === 'log' && <LogView onAddRun={handleAddRun} onToast={showToast} />}

        {tab === 'profile' && (
          <ProfileView
            profile={profile}
            runs={runs}
            isCloudUser={Boolean(isSupabaseConfigured && userId)}
            userEmail={userEmail}
            onUpdateProfile={handleUpdateProfile}
            onSimulateSync={handleAddRun}
            onResetDemo={handleResetDemo}
            onReplaySplash={() => setShowSplash(true)}
            onOpenAuth={() => setPreviewMode(false)}
            onSignOut={handleSignOut}
            onToast={showToast}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="主导航">
        <div className="bottom-nav-inner">
          <button
            type="button"
            className={`nav-item ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <Compass size={19} strokeWidth={tab === 'overview' ? 2 : 1.6} />
            <span>总览</span>
          </button>

          <button
            type="button"
            className={`nav-item ${tab === 'archive' ? 'active' : ''}`}
            onClick={() => setTab('archive')}
          >
            <CalendarDays size={19} strokeWidth={tab === 'archive' ? 2 : 1.6} />
            <span>存档</span>
          </button>

          <button
            type="button"
            className={`nav-item ${tab === 'log' ? 'active' : ''}`}
            onClick={() => setTab('log')}
          >
            <PlusCircle size={19} strokeWidth={tab === 'log' ? 2 : 1.6} />
            <span>记录</span>
          </button>

          <button
            type="button"
            className={`nav-item ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            <User size={19} strokeWidth={tab === 'profile' ? 2 : 1.6} />
            <span>我的</span>
          </button>
        </div>
      </nav>

      <RunDetailSheet
        run={selectedRun}
        nickname={profile.nickname}
        groupName={profile.groupName}
        onClose={() => setSelectedRun(null)}
        onDelete={handleDeleteRun}
        onToast={showToast}
      />

      <MonthlyPosterSheet
        open={posterOpen}
        onClose={() => setPosterOpen(false)}
        summary={currentSummary}
        previous={previousSummary}
        monthRuns={monthRuns}
        nickname={profile.nickname}
        groupName={profile.groupName}
        onToast={showToast}
      />

      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
