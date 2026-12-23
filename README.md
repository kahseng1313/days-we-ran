# 我们跑过的日子 · days we ran

一个零成本、文艺克制的跑步记录与月度进步展示 **PWA** 网页应用。  
以**跑步机为主**，兼顾**户外 GPX 轨迹**与**步数统计**，支持 Android 与 iOS 同时使用。

## 在线预览（GitHub Pages 永久免费）
https://kahseng1313.github.io/days-we-ran/

> 未配置 Supabase 时会自动以「本地预览模式」运行（含示例数据，`localStorage` 持久化）；配置下方 Supabase 免费版后自动切换为「邀请码多用户云端同步版」。

## 已完成功能
- **总览**：月度累计公里、步数、时长、平均配速、跑步次数、与上月对比及累计进度曲线
- **存档**：本月 / 年度活跃热力图、跑步机无 GPS 定制 SVG 图形（里程韵律条 + 配速分布带）、类型筛选
- **记录**：跑步机仪表盘照片前端压缩上传（约 100–200KB）、户外 `.gpx` 轨迹本地解析、实时配速与温和防输错提示
- **详情弹窗**：照片留档、免 API Key 的 **OpenStreetMap** 暖灰素雅轨迹地图、无 GPS 节奏印记
- **邀请码登录 & 云端存储**：Supabase Auth + RLS 行级安全隔离 + 私有 `run-photos` 图片桶
- **双端自动同步接口**：`sync-run` Edge Function，支持 **iOS 快捷指令（Apple 健康）** 与 **Android MacroDroid / Tasker**

## 3 步开启 Supabase 免费云端版（0 元）
1. **新建免费项目**：打开 [supabase.com](https://supabase.com/) 创建免费项目（区域选 `Singapore` 最快）。
2. **运行初始化 SQL**：进入左侧 **SQL Editor** → 粘贴仓库中的 [`supabase/schema.sql`](supabase/schema.sql) 并点 **Run**（会自动建好 `profiles`、`invite_codes`、`runs` 表、RLS 策略、`run-photos` 私有桶，并预置创始邀请码 `RUN-2026-KL`）。
3. **填入 GitHub Secrets**：进入本仓库 **Settings → Secrets and variables → Actions**，新增两个 Secret（值在 Supabase **Project Settings → API** 里复制）：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   
   然后到 **Actions** 重新运行一次 `Deploy to GitHub Pages` 工作流即可上线云端多用户版！

### 可选：部署双端自动同步接口 `sync-run`
```bash
npx supabase functions deploy sync-run --no-verify-jwt
```
部署后即可用手机从「我的 → 双端自动同步接口」复制接口地址与个人 `x-sync-token`。
