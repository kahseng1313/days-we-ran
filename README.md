# 我们跑过的日子 · days we ran

一个零成本、文艺克制的跑步记录与月度进步展示 **PWA** 网页应用。  
以**跑步机为主**，兼顾**户外 GPX 轨迹**与**步数统计**，支持 Android 与 iOS 同时使用。

## 当前进度：阶段 1（本地预览版）
- **总览**：月度累计公里、步数、时长、平均配速、跑步次数、与上月对比及累计进度曲线
- **存档**：本月 / 年度活跃热力图、跑步机无 GPS 定制 SVG 图形（里程韵律条 + 配速分布带）、类型筛选
- **记录**：跑步机仪表盘照片前端压缩上传（约 100–200KB）、户外 `.gpx` 轨迹本地解析、实时配速与温和防输错提示
- **详情弹窗**：支持照片留档、免 API Key 的 **OpenStreetMap** 暖灰素雅轨迹地图、无 GPS 节奏印记
- **我的**：个人月目标、好友圈邀请码占位、**iOS 快捷指令 / Android MacroDroid 双端通用同步指引**及模拟同步测试、JSON 备份导出

## 本地开发
```bash
npm install
npm run dev
```

## 免费部署到 Cloudflare Pages（约 1 分钟）
1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
2. 选择仓库 `kahseng1313/days-we-ran`，分支 `main`
3. 填写构建配置：
   - **Framework preset**：`Vite`
   - **Build command**：`npm run build`
   - **Build output directory**：`dist`
4. 点击 **Save and Deploy**，完成后即可得到一个免费的 `https://*.pages.dev` 网址，用手机打开并「添加到主屏幕」即可作为 App 使用。

## 后续计划
- **阶段 2**：接入 Supabase 免费版（邀请码注册登录、云端数据库、私有照片存储、`sync-run` 双端通用同步接口）
- **阶段 3**：PNG 月度报告分享卡片、好友动态与更多视觉模板
