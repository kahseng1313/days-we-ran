import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { verifyInviteCode } from '../services/runsService'

export const PENDING_INVITE_CODE_KEY = 'dwr:pending_invite_code'
export const PENDING_NICKNAME_KEY = 'dwr:pending_nickname'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  )
}

interface AuthSheetProps {
  onSuccess: () => void
  onSkip?: () => void
  onToast: (msg: string) => void
}

export function AuthSheet({ onSuccess, onSkip, onToast }: AuthSheetProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleGoogleAuth = async () => {
    if (!supabase) return
    setErrorMsg(null)

    const trimmedCode = inviteCode.trim().toUpperCase()
    const trimmedNick = nickname.trim()

    if (mode === 'signup') {
      if (!trimmedCode) {
        setErrorMsg('新用户请先填写邀请码，再使用 Google 登录注册。')
        return
      }
      setGoogleBusy(true)
      try {
        const valid = await verifyInviteCode(trimmedCode)
        if (!valid) {
          setErrorMsg('邀请码无效或已被用完，请向圈子管理员获取。')
          setGoogleBusy(false)
          return
        }
        sessionStorage.setItem(PENDING_INVITE_CODE_KEY, trimmedCode)
        if (trimmedNick) {
          sessionStorage.setItem(PENDING_NICKNAME_KEY, trimmedNick)
        } else {
          sessionStorage.removeItem(PENDING_NICKNAME_KEY)
        }
      } catch {
        setErrorMsg('校验邀请码失败，请稍后重试。')
        setGoogleBusy(false)
        return
      }
    } else {
      setGoogleBusy(true)
      sessionStorage.removeItem(PENDING_INVITE_CODE_KEY)
      sessionStorage.removeItem(PENDING_NICKNAME_KEY)
    }

    try {
      const redirectTo = `${window.location.origin}${window.location.pathname}`
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      })
      if (error) {
        setErrorMsg(`Google 登录暂时不可用：${error.message}`)
        setGoogleBusy(false)
      }
    } catch {
      setErrorMsg('无法跳转 Google 登录，请稍后重试。')
      setGoogleBusy(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setErrorMsg(null)
    setBusy(true)

    try {
      if (mode === 'signup') {
        const valid = await verifyInviteCode(inviteCode)
        if (!valid) {
          setErrorMsg('邀请码无效或已被用完，请向圈子管理员获取。')
          setBusy(false)
          return
        }

        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              nickname: nickname.trim() || '跑者',
              invite_code: inviteCode.trim().toUpperCase(),
            },
          },
        })
        if (error) {
          setErrorMsg(error.message)
          setBusy(false)
          return
        }
        onToast('注册成功！如已开启邮箱验证，请先查收邮件。')
        onSuccess()
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (error) {
          setErrorMsg('邮箱或密码不正确，请重试。')
          setBusy(false)
          return
        }
        onToast('欢迎回来')
        onSuccess()
      }
    } catch {
      setErrorMsg('网络请求失败，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 22px',
        background: 'var(--bg-paper)',
      }}
    >
      <div style={{ width: '100%', maxWidth: '380px' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div className="brand-cn" style={{ fontSize: '24px' }}>
            我们跑过的日子
          </div>
          <div className="brand-en" style={{ fontSize: '15px', marginTop: '4px' }}>
            days we ran · 晚风慢跑小队
          </div>
        </div>

        <div className="paper-panel" style={{ padding: '22px' }}>
          <div className="segmented full" style={{ marginBottom: '18px' }}>
            <button
              type="button"
              className={`segmented-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login')
                setErrorMsg(null)
              }}
            >
              登录
            </button>
            <button
              type="button"
              className={`segmented-btn ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => {
                setMode('signup')
                setErrorMsg(null)
              }}
            >
              邀请码注册
            </button>
          </div>

          {mode === 'login' && (
            <>
              <button
                type="button"
                className="btn-google"
                onClick={handleGoogleAuth}
                disabled={googleBusy || busy}
              >
                <GoogleIcon />
                <span>{googleBusy ? '正在跳转 Google…' : '使用 Google 账号直接登录'}</span>
              </button>
              <div className="auth-divider">或使用邮箱密码登录</div>
            </>
          )}

          <form className="form-stack" onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <>
                <div className="field">
                  <label className="field-label" htmlFor="auth-invite">
                    邀请码（必填）
                  </label>
                  <input
                    id="auth-invite"
                    className="input tabular"
                    placeholder="例如 RUN-2026-KL"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="auth-nick">
                    昵称
                  </label>
                  <input
                    id="auth-nick"
                    className="input"
                    placeholder="怎么称呼你（Google 注册可留空）"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="button"
                  className="btn-google"
                  onClick={handleGoogleAuth}
                  disabled={googleBusy || busy}
                >
                  <GoogleIcon />
                  <span>
                    {googleBusy ? '正在验证并跳转…' : '验证邀请码并使用 Google 注册'}
                  </span>
                </button>

                <div className="auth-divider" style={{ margin: '6px 0' }}>
                  或继续用邮箱密码注册
                </div>
              </>
            )}

            <div className="field">
              <label className="field-label" htmlFor="auth-email">
                邮箱
              </label>
              <input
                id="auth-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="auth-password">
                密码
              </label>
              <input
                id="auth-password"
                type="password"
                className="input"
                placeholder="至少 6 位"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {errorMsg && <div className="warning-note">{errorMsg}</div>}

            <button type="submit" className="btn-primary" disabled={busy || googleBusy}>
              {busy ? '处理中…' : mode === 'login' ? '登录' : '验证邀请码并邮箱注册'}
            </button>
          </form>
        </div>

        <p
          style={{
            marginTop: '16px',
            textAlign: 'center',
            fontSize: '11.5px',
            color: 'var(--ink-tertiary)',
          }}
        >
          仅限受邀跑友使用 · 数据存储于 Supabase 私有隔离空间
        </p>

        {onSkip && (
          <div style={{ textAlign: 'center', marginTop: '14px' }}>
            <button
              type="button"
              className="link-btn"
              style={{ fontSize: '12.5px', color: 'var(--ink-secondary)' }}
              onClick={onSkip}
            >
              先跳过注册，进入预览模式体验 →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
