<div align="center">

<img src="./public/favicon.svg" width="72" height="72" alt="EmotionNotes Logo" />

# EmotionNotes

**情绪日记与自我关怀 · 记录情绪，找到适合自己的调节方式**

[![官网](https://img.shields.io/badge/官网-在线访问-3653C9?style=flat-square)](https://emotionnotes.vercel.app/)
[![应用](https://img.shields.io/badge/应用-开始使用-2D2219?style=flat-square)](https://emotionnotes.vercel.app/app)
[![PRD](https://img.shields.io/badge/PRD-查看文档-F4A340?style=flat-square)](./docs/PRD.md)

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20DB-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Deploy-000000?style=flat-square&logo=vercel&logoColor=white)
![DeepSeek](https://img.shields.io/badge/DeepSeek-AI-4D6BFE?style=flat-square)

</div>

---

## 项目介绍

EmotionNotes 是一个面向学生和职场新人的情绪日记与自我关怀 Web 应用。它把“记录 → 回应 → 练习 → 回顾”放在同一个日常流程里，帮助用户低门槛地记录情绪、理解触发因素，并找到当下可以完成的调节练习。

产品主要包含：

- **情绪记录**：四象限情绪选择、多情绪、强度、触发标签和一句话日记
- **共情回应**：基于本地规则生成回应与练习建议
- **自我关怀练习**：呼吸、着陆、CBT、书写、运动和冥想
- **AI 情绪分析师**：结合情绪记录、练习、日记和长期记忆进行对话
- **AI 周报**：根据近期记录生成简短回顾
- **日记与洞察**：自动保存、搜索筛选、7/30 天统计、情绪日历和练习效果
- **环境声音**：雨声、海浪、溪流，使用 CC0 公共领域音频
- **账号与数据管理**：Supabase 账号、JSON 导出、清空记录、记忆管理和账号注销

> EmotionNotes 是自助工具，不提供医学或心理诊断、治疗或急诊服务。AI 回答可能出错。

## 在线地址

- 官网首页：<https://emotionnotes.vercel.app/>
- 应用入口：<https://emotionnotes.vercel.app/app>
- 产品文档：[PRD](./docs/PRD.md)
- 音源许可：[CC0 素材说明](./public/sounds/credits.html)

## 功能截图

<div align="center">

<img src="./public/showcase/desktop/today.webp" width="48%" alt="EmotionNotes 桌面端今日页" />
<img src="./public/showcase/mobile/analyst.webp" width="18%" alt="EmotionNotes 手机端 AI 分析师" />

</div>

## 技术栈

| 层级 | 技术 |
| --- | --- |
| 前端 | React 19、TypeScript、Vite 8、Tailwind CSS 4 |
| 路由 | Hash 路由，官网 `/`，应用 `/app` |
| 账号与数据库 | Supabase Auth、Postgres、Row Level Security |
| AI | DeepSeek Chat Completions，默认模型 `deepseek-flash` |
| 后端 | Vercel Serverless Functions |
| 流式响应 | NDJSON |
| 音频 | 本地 MP3，CC0 公共领域素材 |
| 部署 | Vercel |

## 项目结构

```text
EmotionNotes/
├── api/                  # Vercel Serverless API
│   ├── _lib.ts           # 鉴权、数据快照、DeepSeek、NDJSON
│   ├── ai.ts             # AI 周报
│   └── chat.ts           # AI 情绪分析师
├── docs/
│   └── PRD.md            # 产品需求文档
├── public/
│   ├── favicon.svg
│   ├── showcase/         # 官网截图与 OG 图
│   └── sounds/           # CC0 环境声音与许可说明
├── src/
│   ├── components/       # 记录、练习、设置、通用 UI
│   ├── lib/              # 内容库、统计、Supabase、示例数据
│   ├── pages/            # 官网、今天、分析师、洞察、日记、调节、我的
│   ├── App.tsx           # 应用入口与全局状态
│   ├── index.css         # 全局样式与官网设计系统
│   └── main.tsx          # / 与 /app 入口分流
├── index.html
├── package.json
├── vercel.json
└── vite.config.ts
```

## 本地开发

### 环境要求

- Node.js 20+
- npm 或 pnpm
- Supabase 项目
- DeepSeek API Key

### 安装依赖

```bash
npm install
```

### 配置环境变量

在项目根目录创建 `.env.local`：

```env
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
DEEPSEEK_API_KEY=your-deepseek-api-key
# 可选，默认 deepseek-flash
DEEPSEEK_MODEL=deepseek-flash
```

### 启动开发服务

```bash
npm run dev
```

- 官网：<http://localhost:5173/>
- 应用：<http://localhost:5173/app>

本地 Vite 插件会把 `/api` 请求转发到 `api/*.ts`，因此 AI 接口可以在本地直接调试。

### 构建与预览

```bash
npm run build
npm run preview
```

`npm run preview` 仅预览静态前端，不提供 Serverless API；完整体验请使用 `npm run dev` 或 Vercel 环境。

## 数据库

应用使用以下 Supabase 表：

- `profiles`
- `mood_entries`
- `practice_logs`
- `journal_notes`
- `ai_outputs`
- `credit_ledger`
- `chat_messages`
- `chat_state`
- `memories`

涉及的 RPC：

- `start_ai`
- `finish_ai`
- `fail_ai`
- `delete_account`

详细字段和规则见 [PRD 数据模型](./docs/PRD.md#9-数据模型)。

> 当前仓库未包含 SQL Schema 或 RLS 迁移文件。部署时需要确保 Supabase 项目已创建对应表、行级权限和 RPC，并核验用户数据隔离。

## 部署

### Vercel

1. 将仓库导入 Vercel。
2. Framework Preset 选择 `Vite`。
3. 配置环境变量。
4. 部署完成后，官网位于 `/`，应用位于 `/app`。

`vercel.json` 已包含 `/app` 和 `/app/:path*` 的 rewrite，保证直接访问应用路径时能正确返回 SPA 入口。

### Supabase Auth

在 Supabase Auth 中配置：

- Site URL：`https://your-domain.com`
- Redirect URLs：
  - `https://your-domain.com/app`
  - `http://localhost:5173/app`
  - Vercel Preview 域名对应的 `/app` 路径

注册验证邮件会跳转到 `/app`，由应用处理登录回调。

## 隐私与数据

- 记录保存在用户账号下，由 Supabase 提供账号和数据库服务。
- 只有用户主动使用 AI 分析师或生成 AI 周报时，相关记录、练习、日记或对话内容才会发送给 DeepSeek。
- 用户可以查看和删除 AI 长期记忆。
- 支持导出心情、练习和日记 JSON。
- 支持清空记录和注销账号。
- 环境声音来自 CC0 公共领域素材，详情见 [音源与许可](./public/sounds/credits.html)。

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动本地开发服务 |
| `npm run build` | TypeScript 检查并构建生产版本 |
| `npm run preview` | 预览静态构建结果 |

## 路线图

- 补充自动化测试与 lint 工作流
- 将 Supabase Schema、RLS 和 RPC 迁移纳入仓库
- 完善 AI 请求取消、限流和幂等处理
- 增加 CSV 导出、忘记密码和自定义情绪标签
- 根据练习效果优化推荐排序
- 持续完善官网展示页与产品引导

## 致谢

- [React](https://react.dev/)
- [Vite](https://vite.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Supabase](https://supabase.com/)
- [DeepSeek](https://www.deepseek.com/)
- [Vercel](https://vercel.com/)
- [BigSoundBank](https://bigsoundbank.com/)
- [Freesound](https://freesound.org/)

## 许可

项目代码暂未添加开源许可证。环境声音素材为 CC0 1.0 Universal，详见 [音源与许可](./public/sounds/credits.html)。
