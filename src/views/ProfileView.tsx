import { useState } from 'react'
import { Copy, Download, LogOut, Play, RefreshCw, RotateCcw, Send } from 'lucide-react'
import { isSupabaseConfigured, syncEndpointUrl } from '../lib/supabase'
import type { ProfileSettings, RunRecord } from '../types'
import { toDateKey } from '../utils/format'

interface ProfileViewProps {
  profile: ProfileSettings
  runs: RunRecord[]
  isCloudUser: boolean
  userEmail?: string
  onUpdateProfile: (next: ProfileSettings) => void
  onSimulateSync: (run: RunRecord) => void
  onResetDemo: () => void
  onReplaySplash: () => void
  onOpenAuth?: () => void
  onSignOut?: () => void
  onToast: (msg: string) => void
}

export function ProfileView({
  profile,
  runs,
  isCloudUser,
  userEmail,
  onUpdateProfile,
  onSimulateSync,
  onResetDemo,
  onReplaySplash,
  onOpenAuth,
  onSignOut,
  onToast,
}: ProfileViewProps) {
  const [guideTab, setGuideTab] = useState<'ios' | 'android'>('ios')

  const displayEndpoint = syncEndpointUrl || 'https://<你的项目>.supabase.co/functions/v1/sync-run'

  const samplePayload = JSON.stringify(
    {
      run_date: toDateKey(new Date()),
      run_type: 'treadmill',
      distance_km: 5.2,
      duration_sec: 2040,
      steps: 6680,
      note: '来自快捷同步',
    },
    null,
    2
  )

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      onToast(`已复制${label}`)
    } catch {
      onToast(`请手动复制${label}`)
    }
  }

  const regenerateToken = () => {
    const rand = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6)
    onUpdateProfile({ ...profile, syncToken: `dwr_${rand}` })
    onToast('已生成新的同步密钥')
  }

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(runs, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `days-we-ran-${toDateKey(new Date())}.json`
    a.click()
    URL.revokeObjectURL(url)
    onToast('已导出 JSON 备份')
  }

  const handleSimulateSync = () => {
    const today = toDateKey(new Date())
    const dist = 5.2
    const dur = 2040
    onSimulateSync({
      id: `sync-${Date.now()}`,
      runDate: today,
      runType: 'treadmill',
      distanceKm: dist,
      durationSec: dur,
      paceSecPerKm: dur / dist,
      steps: 6680,
      calories: 322,
      note: guideTab === 'ios' ? '模拟 Apple 健康快捷指令同步。' : '模拟 Android Webhook 自动同步。',
      source: 'ios_shortcut',
      createdAt: new Date().toISOString(),
    })
  }

  return (
    <div className="view-enter">
      <div style={{ marginBottom: '20px' }}>
        <h1 className="month-title" style={{ marginBottom: '4px' }}>
          我的与圈子
        </h1>
        <div className="field-hint">
          {isCloudUser
            ? `已连接 Supabase 云端${userEmail ? ` · ${userEmail}` : ''}`
            : '当前为本地预览模式；填入 GitHub Secrets（Supabase URL / Anon Key）后自动切换为多人云端版。'}
        </div>
      </div>

      {/* Personal & Group Settings */}
      <section className="section-block" style={{ paddingTop: 0 }}>
        <div className="section-head">
          <h2 className="section-title">个人与月目标</h2>
          <span className={`source-tag ${isCloudUser ? 'treadmill-photo' : ''}`}>
            {isCloudUser ? '云端同步' : '本地预览'}
          </span>
        </div>

        <div className="paper-panel form-stack">
          <div className="field-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="profile-nick">
                昵称
              </label>
              <input
                id="profile-nick"
                className="input"
                value={profile.nickname}
                onChange={(e) => onUpdateProfile({ ...profile, nickname: e.target.value })}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="profile-goal">
                月跑量目标（km）
              </label>
              <input
                id="profile-goal"
                type="number"
                min="1"
                className="input tabular"
                value={profile.monthlyGoalKm}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    monthlyGoalKm: Math.max(1, Number(e.target.value) || 0),
                  })
                }
              />
            </div>
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="profile-group">
                好友圈名称
              </label>
              <input
                id="profile-group"
                className="input"
                value={profile.groupName}
                onChange={(e) => onUpdateProfile({ ...profile, groupName: e.target.value })}
              />
            </div>

            <div className="field">
              <label className="field-label">邀请码（示例）</label>
              <button
                type="button"
                className="btn-secondary tabular"
                style={{ width: '100%', justifyContent: 'space-between' }}
                onClick={() => copyText(profile.inviteCode, '邀请码')}
              >
                <span>{profile.inviteCode}</span>
                <Copy size={13} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Dual-Platform Auto Sync Guide */}
      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">双端自动同步接口</h2>
          <div className="segmented">
            <button
              type="button"
              className={`segmented-btn ${guideTab === 'ios' ? 'active' : ''}`}
              onClick={() => setGuideTab('ios')}
            >
              iPhone
            </button>
            <button
              type="button"
              className={`segmented-btn ${guideTab === 'android' ? 'active' : ''}`}
              onClick={() => setGuideTab('android')}
            >
              Android
            </button>
          </div>
        </div>

        <div className="paper-panel form-stack">
          <div className="field">
            <label className="field-label">同步接口地址（POST）</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                className="input tabular"
                readOnly
                value={displayEndpoint}
                style={{ fontSize: '11.5px' }}
              />
              <button
                type="button"
                className="icon-btn"
                style={{ flexShrink: 0 }}
                onClick={() => copyText(displayEndpoint, '接口地址')}
                aria-label="复制接口地址"
              >
                <Copy size={14} />
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field-label">个人同步密钥（x-sync-token）</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                className="input tabular"
                readOnly
                value={profile.syncToken}
                style={{ fontSize: '12.5px' }}
              />
              <button
                type="button"
                className="icon-btn"
                style={{ flexShrink: 0 }}
                onClick={() => copyText(profile.syncToken, '同步密钥')}
                aria-label="复制同步密钥"
              >
                <Copy size={14} />
              </button>
              <button
                type="button"
                className="icon-btn"
                style={{ flexShrink: 0 }}
                onClick={regenerateToken}
                aria-label="重置密钥"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          {guideTab === 'ios' ? (
            <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
              <strong style={{ color: 'var(--ink-primary)' }}>iOS 快捷指令（Apple 健康）</strong>
              <ol style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
                <li>打开「快捷指令」App，新建指令读取最近一次「跑步」体能训练。</li>
                <li>提取距离（km）、持续时间（秒）、步数与日期。</li>
                <li>添加「获取 URL 内容」，方法选 POST，Header 填入上面的 <code>x-sync-token</code>。</li>
              </ol>
            </div>
          ) : (
            <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
              <strong style={{ color: 'var(--ink-primary)' }}>Android 友好方案</strong>
              <ol style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
                <li>最省事：跑完直接用「记录」页拍仪表盘照片 + 核对数字。</li>
                <li>户外跑：从 Garmin / 小米 / Strava / Keep 导出 <code>.gpx</code> 导入。</li>
                <li>进阶自动同步：用 MacroDroid / Tasker 发送下方同款 JSON POST 即可共用后端接口。</li>
              </ol>
            </div>
          )}

          <div className="code-box">{samplePayload}</div>

          <button type="button" className="btn-secondary" onClick={handleSimulateSync}>
            <Send size={14} />
            模拟收到一条同步记录（无需 iPhone 也能测）
          </button>
        </div>
      </section>

      {/* Data Tools */}
      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">数据与备份</h2>
          <span className="section-meta tabular">共 {runs.length} 条记录</span>
        </div>

        <div className={isSupabaseConfigured && isCloudUser ? 'form-stack' : 'field-grid-2'}>
          <div className="field-grid-2">
            <button type="button" className="btn-secondary" onClick={handleExportJson}>
              <Download size={14} />
              导出 JSON
            </button>
            {!isCloudUser && (
              <button type="button" className="btn-secondary" onClick={onResetDemo}>
                <RotateCcw size={14} />
                恢复示例数据
              </button>
            )}
            {isCloudUser && onSignOut && (
              <button type="button" className="btn-ghost-danger" style={{ justifyContent: 'center' }} onClick={onSignOut}>
                <LogOut size={14} />
                退出登录
              </button>
            )}
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', marginTop: '10px' }}
            onClick={onReplaySplash}
          >
            <Play size={14} />
            重播启动品牌动画
          </button>

          {!isCloudUser && isSupabaseConfigured && onOpenAuth && (
            <button
              type="button"
              className="btn-primary"
              style={{ marginTop: '10px' }}
              onClick={onOpenAuth}
            >
              前往登录 / 邀请码注册
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
