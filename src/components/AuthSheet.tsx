import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { verifyInviteCode } from '../services/runsService'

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
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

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

          <form className="form-stack" onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <>
                <div className="field">
                  <label className="field-label" htmlFor="auth-invite">
                    邀请码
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
                    placeholder="怎么称呼你"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    required
                  />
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

            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? '处理中…' : mode === 'login' ? '登录' : '验证邀请码并注册'}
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
