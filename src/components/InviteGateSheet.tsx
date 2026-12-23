import { useState } from 'react'
import { redeemInviteCode } from '../services/runsService'

interface InviteGateSheetProps {
  userEmail?: string
  defaultNickname?: string
  initialError?: string | null
  onVerified: () => void
  onSignOut: () => void
  onToast: (msg: string) => void
}

export function InviteGateSheet({
  userEmail,
  defaultNickname = '',
  initialError = null,
  onVerified,
  onSignOut,
  onToast,
}: InviteGateSheetProps) {
  const [inviteCode, setInviteCode] = useState('')
  const [nickname, setNickname] = useState(defaultNickname)
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = inviteCode.trim().toUpperCase()
    if (!trimmed) {
      setErrorMsg('请输入邀请码。')
      return
    }

    setErrorMsg(null)
    setBusy(true)
    try {
      const ok = await redeemInviteCode(trimmed, nickname)
      if (!ok) {
        setErrorMsg('邀请码无效或已被用完，请向圈子管理员获取。')
        setBusy(false)
        return
      }
      onToast('验证成功，欢迎加入晚风慢跑小队')
      onVerified()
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
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div className="brand-cn" style={{ fontSize: '24px' }}>
            我们跑过的日子
          </div>
          <div className="brand-en" style={{ fontSize: '15px', marginTop: '4px' }}>
            days we ran · 晚风慢跑小队
          </div>
        </div>

        <div className="paper-panel" style={{ padding: '22px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '6px' }}>
            首次使用，请先验证邀请码
          </h2>
          <p
            style={{
              fontSize: '12.5px',
              color: 'var(--ink-secondary)',
              lineHeight: 1.55,
              marginBottom: '16px',
            }}
          >
            {userEmail ? `当前账号：${userEmail}` : '你已登录 Google 账号'}
            <br />
            新用户只需验证一次，之后即可直接用 Google 登录。
          </p>

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field">
              <label className="field-label" htmlFor="gate-invite">
                邀请码
              </label>
              <input
                id="gate-invite"
                className="input tabular"
                placeholder="例如 RUN-2026-KL"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="gate-nick">
                昵称（选填）
              </label>
              <input
                id="gate-nick"
                className="input"
                placeholder="怎么称呼你"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
            </div>

            {errorMsg && <div className="warning-note">{errorMsg}</div>}

            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? '验证中…' : '验证邀请码并进入'}
            </button>
          </form>
        </div>

        <div style={{ textAlign: 'center', marginTop: '14px' }}>
          <button
            type="button"
            className="link-btn"
            style={{ fontSize: '12.5px', color: 'var(--ink-secondary)' }}
            onClick={onSignOut}
          >
            切换其他账号 / 退出登录
          </button>
        </div>
      </div>
    </div>
  )
}
