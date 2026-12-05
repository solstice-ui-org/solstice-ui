# Solstice UI V2 — 可扩展多资产前端平台架构设计

> **状态**：待最终审批（Ready for Approval — 已通过独立工程评审）  
> **日期**：2026-12-06  
> **基于基线**：`docs/specs/2026-12-05-solstice-ui-design.md`（Phase 1 基座，Astro 5 + React 19 + Tailwind CSS v4 + pnpm Workspace）  
> **语言策略**：中文优先（默认无前缀路径 `zh-CN`），在 Schema、文档目录与路由结构上预留多语言扩展位。

---

## 1. 意图与长期定位

Solstice UI 正在从「包含 4 个四季氛围动效的初版展示站」演进为一个**长期可扩展的开源前端资产与网页设计平台**，面向未来 **50–200+ 异构资产**和持续的社区贡献，覆盖四大资产域与一套完整文档体系：

1. **组件与原语（`ui` → `/ui/*`）**：氛围动效引擎、微交互、基础/业务 UI 组件、布局原语、零依赖纯 TypeScript 工具（`npm` + `shadcn CLI` 双通道分发）。
2. **页面区块与网页设计（`blocks` → `/designs/*`）**：Hero 首屏、导航栏、Bento 特性区、定价页、后台界面片段乃至完整着陆页网页设计（`shadcn CLI` 整块/含依赖安装 + 独立无壳响应式视口预览）。
3. **创意实验室（`labs` → `/lab/*`）**：社区独立离线 HTML / Canvas / WebGL 实验（保留现有三层安全沙盒，统一纳入全站卡片视觉与搜索发现）。
4. **作品与案例（`works` → `/works/*`）**：基于 Solstice 资产组合构建的真实界面与设计实践（升级为带封面视觉与正文内嵌交互 Demo 的可读案例）。
5. **文档中心（`docs` → `/docs/*`）**：快速开始、双通道安装（`shadcn` / `npm` / 非 React `@solstice-ui/core` / `styles.css`）、无障碍与性能契约、资产贡献规范。

### 现有 V1 基座在规模化下的核心痛点（代码实证）
- **无卡片预览契约**：`registry/ui/<slug>/` 仅有详情页用的全尺寸 `preview.react.tsx`，导致 `/ui` 与首页卡片退化为纯文字卡片，且 `scripts/validate-assets.ts` 无任何预览质量门禁。
- **全量打包隐患**：`apps/web/src/components/PlaygroundFrame.tsx` 使用 `import.meta.glob(..., { eager: true })` 将所有组件预览打入同一 Bundle，资产规模增长后会线性拖慢所有详情页。
- **硬编码与逻辑重复**：`apps/web/src/lib/catalog.ts` 已出现按 `slug` 写死的 `switch` 来生成快速使用代码；同时，共享依赖递归收集与 `@solstice-ui/*` import 重写逻辑在 `catalog.ts` 与 `scripts/build-registry.ts` 中各拷贝了一份。
- **Playground 缺少声明式契约**：4 个现有 `preview.react.tsx` 各自手写了 4 套不同的 `preset` 覆盖同步逻辑，右侧滑块数值仍与当前 `preset` 脱节，且无法从当前参数生成可复制的 JSX / Core 代码。
- **无网页设计隔离视口与多资产导航**：缺乏支持真实 Tailwind 断点与 `fixed` / `100vh` 布局的独立预览视口，也缺乏跨资产筛选、全站搜索、排序权重、API Props 表、自动体积统计与独立 `/docs` 入口。

---

## 2. 目标、非目标与红线（Anti-Goals）

### 目标（V2 平台架构）
- **单一真相源与深模块底座**：将 Schema、多资产目录发现、源码收集、共享依赖追踪、import 重写、静态封面同步与构建期 gzip 体积测算统一收敛进 `@solstice-ui/registry-schema`（拆分浏览器安全入口 `.` 与构建/SSR 专用 `./node`）。
- **强制预览契约（彻底消灭纯文字卡片）**：所有 `ui`、`blocks`、`labs` 资产均受 Zod Schema + CI 校验约束，必须声明并交付合规的卡片预览能力；`works` 升级支持封面图与内嵌交互 Demo。
- **双轨渲染架构**：
  - **轨道 A（`ui` 组件）**：按需动态懒加载直挂 React（零 `eager: true`），卡片端通过 `IntersectionObserver` + 视口/Hover 激活控制开销，详情页实现 Preset ↔ 控件双向联动、实时代码生成、全页试运行与结构化 API 参数表。
  - **轨道 B（`blocks` 网页设计/区块）**：通过无壳 `/preview/blocks/[slug]` 独立路由嵌入可调宽度 `<iframe>`（桌面 / 平板 / 手机真实断点 + 全屏 + 明暗主题联动），同时复用同一套 `registry/` 元数据、`shadcn CLI` 打包、源码预览和目录搜索体系。
- **零配置目录扩展**：新增第 50 个组件或第 20 套网页设计，仅需在其自身目录添加文件，无需修改全局路由、侧边栏、搜索索引或任何 `switch (slug)` 逻辑。
- **真实验证而非空架子**：将现有 4 个四季 `ui` 组件和 1 篇 `works` 案例完整迁移至 V2 协议，并新增 **1 个标杆网页设计区块资产**（`seasonal-product-hero`），端到端跑通轨道 B。

### 非目标（明确延后）
- **无后端 / 数据库 / 登录态**：继续保持 100% 纯静态 Astro 5 构建输出（适配 Cloudflare Pages / Vercel）。
- **暂不引入构建期 Playwright 自动截图流水线**：避免 CI 依赖无头浏览器拖慢 PR 校验；`blocks` 与静态模式 `ui` 资产采用显式高质封面图（`cover.svg` / `cover.webp` / `cover.png`），待区块规模超过 50+ 时再按需评估自动化截图工具。
- **暂不上线英文版站点页面**：保持中文优先；仅在 Schema 与目录规范中预留多语言扩展位，英文 `README.en.md` 继续维护。
- **暂不新增 Vue / Svelte 封装包**：Schema 保留 `adapters.vue` 插槽，并通过 `/docs/installation` 清晰说明非 React 项目直接使用 `@solstice-ui/core`。

### 红线（Anti-Goals）
- **禁止按 `slug` 写分支补丁**：`apps/web` 与 `scripts/` 中严禁再出现针对单个资产 `slug` 的 `switch` / `if` 特殊处理。
- **禁止 `eager: true` 全局预览打包**：列表页与详情页必须按资产粒度代码分割、按需加载。
- **禁止列表页多 Canvas 无节制空转**：所有实时卡片预览必须接入视口可见性暂停（`IntersectionObserver`）与 `prefers-reduced-motion: reduce` 降级保护。
- **禁止代码漂移**：`blocks` 的 `preview.react.tsx` 必须直接导入其 `./files/` 中的真实组件源码，保证预览效果与 `shadcn add` 安装的代码完全一致。
- **禁止放宽 `/labs/*` 安全边界**：社区离线实验继续维持 `sandbox="allow-scripts"`、无 `allow-same-origin`、离线 CSP 与 5 MB 体积上限三层隔离；`/preview/blocks/*` 仅渲染经代码审查并在构建期编译的一方/注册表 React 区块，不承载未审查的原始社区 HTML。

---

## 3. 备选架构对比与选型

| 方案 | 核心机制 | 权衡与局限 | 结论 |
| --- | --- | --- | --- |
| **方案一：主站直挂式多资产平台** | 所有组件与网页设计均在主站 DOM 内懒加载直挂，靠容器宽模拟响应式。 | 架构最简，但未来整页网页设计的 Tailwind 断点、`fixed`/`sticky` 导航与 `100vh` 布局会与主站冲突失真。 | 否决（无法支撑网页设计长期演进） |
| **方案二：全量 Iframe + CI 自动截图** | 所有资产全部走 `/preview/*` iframe；列表页靠 CI 无头浏览器自动截图。 | 隔离彻底，但实时滑块调参需 `postMessage` 桥接、CI 构建重，且动效卡片失去轻量实时互动感。 | 否决（过度工程化且削弱组件预览体验） |
| **方案三：统一资产协议 + 双轨渲染平台（已选）** | 统一 `registry-schema` + 共享构建/校验引擎；`ui` 走懒加载直挂轨，`blocks`（网页设计）走无壳 `/preview/blocks/*` iframe 视口轨，`labs` 保持安全沙盒轨。 | 兼顾动效/交互组件的零延迟调参与网页设计的真实视口断点保真度；前期需一次性建立双轨壳层，后续新增任何资产零补丁。 | **已选定** |

---

## 4. 平台整体目录与模块边界

### 4.1 仓库目录蓝图

```text
solstice-ui/
├── packages/
│   ├── registry-schema/                  # 平台深模块底座（拆分为浏览器安全入口 + Node 入口）
│   │   ├── package.json                  # exports: "." (schemas/labels/types), "./node" (fs/bundler/metrics)
│   │   └── src/
│   │       ├── index.ts                  # 浏览器安全：Zod Schemas、类型、统一分类/状态字典、代码生成辅助
│   │       ├── node.ts                   # Node 专用导出入口
│   │       ├── discover.ts               # 零配置发现 ui / blocks / labs（确定性排序）
│   │       ├── bundler.ts                # 单一真相源：源码收集、shared 依赖追踪、import 重写、泄漏门禁
│   │       └── metrics.ts                # 构建期基于 dist/ 计算 core/react 精确 gzip 字节数
│   ├── core/                             # @solstice-ui/core（零依赖纯 TS 引擎）
│   └── react/                            # @solstice-ui/react（Tailwind-first React 封装）
├── registry/
│   ├── ui/                               # 轨道 A：组件、动效、交互原语、布局、工具
│   │   └── <slug>/
│   │       ├── meta.json                 # 权威契约（preview / controls / presets / codeGen / props / a11y）
│   │       ├── docs.mdx                  # 概念与实践文档（预留 docs.<locale>.mdx）
│   │       ├── preview.react.tsx         # 单一预览源：同时服务列表卡片（surface="card"）与 Playground（surface="stage"）
│   │       ├── usage.tsx                 # 快速使用静态示例代码（取代 catalog.ts 的 switch(slug)）
│   │       └── cover.svg|webp|png        # 静态封面（mode="media" 必填；mode="live" 可作降级/OG 图）
│   └── blocks/                           # 轨道 B：页面区块与整页网页设计
│       └── <slug>/
│           ├── meta.json                 # 权威契约（blockAssetMetaSchema）
│           ├── files/                    # 可通过 shadcn CLI 安装的真实源码文件
│           │   └── <slug>.tsx            # （或多文件模块化结构）
│           ├── preview.react.tsx         # 直接导入 ./files/* 的完整视口预览入口（单一真相源，卡片端等比微缩展示）
│           ├── docs.mdx                  # 可选设计结构与自定义说明
│           └── cover.svg|webp|png        # 可选：社交分享 OG 图与降级兜底
├── scripts/
│   ├── validate-assets.ts                # CI 门禁：Schema、全局 slug 唯一、exports 同步、预览契约、lab 安全
│   └── build-registry.ts                 # 产出 public/r/*.json（ui + blocks）并同步静态封面到 public/registry-media/
└── apps/web/
    ├── public/
    │   ├── _headers                      # /r/* CORS、/labs/* 离线沙盒 CSP、/preview/* frame-ancestors 'self'
    │   ├── og-default.svg                # 站点默认社交分享图（或 PNG，见构建说明）
    │   ├── labs/<slug>/                  # 社区离线单文件实验
    │   ├── r/                            # [构建产物，gitignored] shadcn Registry JSON
    │   └── registry-media/               # [构建产物，gitignored] 从 registry/* 同步的封面图
    └── src/
        ├── content/
        │   ├── docs/                     # /docs/* 入门、安装、贡献、无障碍文档（Astro Content Collection）
        │   └── works/                    # /works/* 案例研究（升级支持 cover + 内嵌交互 Demo）
        ├── layouts/
        │   ├── BaseLayout.astro          # 5 项顶导 + Cmd+K 搜索入口 + OG 完整标签 + 主题切换
        │   └── PreviewLayout.astro       # 无壳隔离视口布局（专供 /preview/blocks/* 使用）
        ├── styles/
        │   ├── global.css                # 主站编辑风 Token 与基础样式
        │   └── shadcn-preview.css        # 专供 PreviewLayout 使用的标准 shadcn Tailwind v4 @theme inline 语义变量
        ├── lib/
        │   ├── catalog.ts                # 站点资产查询薄封装（调用 @solstice-ui/registry-schema/node）
        │   └── utils.ts                  # 标准 shadcn `cn()` 工具（通过 `@/lib/utils` 别名暴露给 blocks 预览）
        ├── components/
        │   ├── ui/                       # 按需沉淀的标准 shadcn 基础原语镜像（供 blocks 预览解析 `@/components/ui/*`）
        │   ├── AssetCard.astro           # 统一视觉卡片壳（供首页、/ui、/designs、/lab、/works 复用）
        │   ├── LiveCardPreview.tsx       # 懒加载 + IntersectionObserver + Hover/ReducedMotion 护栏
        │   ├── CatalogBrowser.tsx        # 通用多维筛选器（分类 Tab、标签、关键词、状态）
        │   ├── PlaygroundFrame.tsx       # 轨道 A 引擎：懒加载、Preset↔滑块同步、实时 JSX/Core、全页试运行
        │   ├── BlockViewportFrame.tsx    # 轨道 B 引擎：桌面/平板/手机 iframe 视口、主题 postMessage、源码与安装
        │   ├── InstallBar.tsx            # 全局同步包管理器偏好（pnpm/npm/yarn/bun）+ shadcn/npm 双通道
        │   ├── ApiPropsTable.astro       # 基于 meta.json props[] 渲染的标准 API 参数表
        │   ├── CommandSearch.tsx         # 零首屏开销 Cmd+K 全站命令搜索面板
        │   └── CodeTabs.astro            # 构建期 Shiki 双主题高亮 + 一键复制
        └── pages/
            ├── index.astro               # 首页：精选四季实时舞台 + 基于 featured 驱动的四大内容区
            ├── ui/index.astro            # 组件目录（CatalogBrowser + 2 列大预览卡片）
            ├── ui/[slug].astro           # 组件详情（侧边栏 + PlaygroundFrame + CodeTabs + ApiPropsTable + Docs + 上下篇）
            ├── designs/index.astro       # 网页设计与区块目录（CatalogBrowser + 2 列大预览卡片）
            ├── designs/[slug].astro      # 网页设计详情（BlockViewportFrame + CodeTabs + Docs + 依赖组件链接）
            ├── preview/blocks/[slug].astro # 无壳隔离预览路由（被 BlockViewportFrame 的 iframe 加载）
            ├── docs/index.astro          # 文档首页（重定向或渲染快速开始）
            ├── docs/[...slug].astro      # 文档详情页（带侧边目录）
            ├── lab/                      # 创意实验室（保留沙盒并统一卡片视觉）
            ├── works/                    # 作品案例（封面 + 内嵌交互 Demo）
            ├── search-index.json.ts      # 构建期静态全站搜索索引端点
            └── sitemap.xml.ts            # 构建期静态站点地图端点
```

### 4.2 深模块接缝（Seam）设计
1. **浏览器 vs Node 接缝**：`@solstice-ui/registry-schema` 主入口绝对不引入 `node:fs` / `node:path` / `node:zlib`，保证 React 客户端组件（`PlaygroundFrame`、`CatalogBrowser`、`InstallBar`）可以安全导入所有 Schema 类型、分类标签字典与实时代码生成函数；所有文件系统发现、依赖重写、体积计算统一放在 `@solstice-ui/registry-schema/node`。
2. **源码打包单一真相源**：`collectAssetBundleFiles()` 定义在 `packages/registry-schema/src/bundler.ts`，统一负责：
   - 收集 `ui` 的 `core` / `react` 源码，或 `blocks` 的 `files/` 源码；
   - 递归解析 `packages/core/src/shared/*` 共享依赖；
   - 重写 `@solstice-ui/core/*` → `@/lib/solstice-ui/*` 以及 `blocks` 中引用的 `@solstice-ui/react/<ui-slug>` → `@/components/solstice-ui/<ui-slug>`；
   - 校验零残留 `@solstice-ui/*` 导入泄漏。
   `scripts/build-registry.ts` 与 `apps/web/src/lib/catalog.ts` **同时调用这一函数**，彻底消除源码预览与 `shadcn add` 产物漂移的可能。
3. **预览组件零 `eager` 接缝**：
   - `LiveCardPreview.tsx` 使用 `import.meta.glob('../../../../registry/ui/*/thumbnail.react.tsx')`（默认 `eager: false`）按需加载对应单个 `slug` 的缩略模块；
   - `PlaygroundFrame.tsx` 使用 `import.meta.glob('../../../../registry/ui/*/preview.react.tsx')`（默认 `eager: false`）按需加载单个详情页舞台；
   - `/preview/blocks/[slug].astro` 与其 React 挂载器使用 `import.meta.glob('../../../../registry/blocks/*/preview.react.tsx')`（默认 `eager: false`）按需加载单个区块。

---

## 5. 核心数据契约设计（`@solstice-ui/registry-schema`）

### 5.1 统一排序、分类与多语言预留字段
所有 `ui` 与 `blocks` 资产共享以下目录元数据字段：
- `order: number`（整数，默认 `100`）：确定性排序主权重，同权重按 `slug` 字典序排列（例如四季可设为 春 `10` → 夏 `20` → 秋 `30` → 冬 `40`，新资产无需改代码即可插队或归组）。
- `featured: boolean`（默认 `false`）：决定是否出现在首页精选位，消除首页硬编码筛选。
- `addedAt?: string`（`YYYY-MM-DD`）：支持后续「最新上线」标识与排序。
- `locales?: Record<string, { title?: string; description?: string }>`：预留可选多语言覆盖字段（V2 中文默认直接写顶层 `title` / `description`，未来开启英文站时只需补充 `locales.en` 与 `docs.en.mdx`，零破坏性迁移）。

分类枚举统一收口在 `@solstice-ui/registry-schema` 并导出中文标签映射：
- `ui.category`：`effect`（视觉动效）| `interaction`（交互原语）| `component`（界面组件）| `layout`（布局结构）| `utility`（基础工具）
- `blocks.category`：`landing`（着陆页设计）| `section`（页面区块）| `navigation`（导航与页眉）| `dashboard`（应用界面）| `content`（内容与展示）| `auth`（登录与表单）

### 5.2 UI 资产增强契约（`uiAssetMetaSchema`）

在保留现有字段完全语义清晰的基础上，新增四个一等契约字段：

#### (1) `preview`（必填 — 卡片与舞台预览契约）
```ts
preview: z.object({
  mode: z.enum(['live', 'media']),
  activation: z.enum(['visible', 'hover']).default('visible'),
  stageTheme: z.enum(['auto', 'light', 'dark']).default('auto'),
  backdrop: z.object({
    light: z.string().min(1),
    dark: z.string().min(1),
  }).optional(),
  cover: z.string().min(1).optional(),
  fullPageTrial: z.boolean().default(false),
})
```
- `preview.react.tsx` 统一支持 `UiPreviewComponentProps`（`theme` / `active` / `surface: 'card' | 'stage'` / `resetSignal`），卡片端与详情页共用**同一份真实预览组件、同一套背景氛围与默认 `stageTheme`**，彻底做到内外 100% 所见即所得。
- **视觉保真规范**：像 `summer-fireflies` 这种暗底荧光类资产，可通过 `stageTheme: 'dark'` 或定制 `backdrop` 让缩略图在浅色站点下依然清晰迷人，而无需任何针对 `slug` 的特判代码。

#### (2) `presets`（可选 — 声明式预设与控件双向同步）
```ts
presetControlKey: z.string().min(1).default('preset'),
presets: z.record(
  z.string(),
  z.record(z.union([z.boolean(), z.number(), z.string()])),
).optional(),
```
- **交互规则**（由 `<PlaygroundFrame>` 统一实现）：
  1. 当用户改变 `presetControlKey` 对应控件（如从 `balanced` 切换到 `festive`）时，`<PlaygroundFrame>` 自动把 `presets[nextPreset]` 里的字段批量同步到所有右侧滑块 / 下拉框 / 开关状态中；
  2. 当用户随后手动拖动任一滑块时，只更新该滑块对应值，面板可轻提示「已微调自定义参数」；
  3. 点击「重置」恢复所有控件默认值并递增 `resetSignal`。
- **收益**：`preview.react.tsx` 彻底退化为**纯展示函数组件**，4 个组件里重复手写的 4 套 `overrides` / `manualKeys` / `prevPropsRef` 逻辑全部删除！

#### (3) `codeGen`（可选 — 实时调参代码生成契约）
```ts
codeGen: z.object({
  componentName: z.string().min(1),             // e.g. "WinterSnow"
  coreFactory: z.string().min(1).optional(),    // e.g. "createWinterSnow"
  omitDefaultProps: z.boolean().default(true),  // 等于默认值的 prop 自动省略，保持代码简洁
  staticProps: z.record(z.unknown()).optional(),// 固定附带的推荐属性（如 activeWindow、storageKey）
  demoMarkup: z.string().optional(),            // 简短的配合挂载 JSX（如 data-snow-pile 容器示例）
}).optional(),
```
- 浏览器安全辅助函数 `generateLiveUsageCode(meta, currentValues, channel: 'react' | 'core')` 放在 `@solstice-ui/registry-schema` 中并配单元测试：用户在 Playground 调节任意参数后，点击「复制当前配置」或切换下方「实时配置代码」即可拿到干净、准确、开箱即用的 TSX / TS 片段。
- 静态文档区的「快速使用」Tab 优先读取资产目录自带的 `registry/ui/<slug>/usage.tsx`；若未提供且声明了 `codeGen`，自动用默认值生成；彻底删除 `catalog.ts` 中的 `switch (slug)`。

#### (4) `props`（API 参数表契约）
```ts
props: z.array(
  z.object({
    name: z.string().min(1),
    type: z.string().min(1),
    default: z.string().optional(),
    required: z.boolean().default(false),
    description: z.string().min(1),
    scope: z.enum(['both', 'react', 'core']).default('both'),
  }),
).default([]),
```
- 详情页自动通过 `<ApiPropsTable />` 渲染清晰的参数表格（支持按属性名、类型、默认值、适用层 `Core/React` 展示）。

### 5.3 Blocks / 网页设计资产契约（`blockAssetMetaSchema`）

```ts
export const blockAssetMetaSchema = z.object({
  slug: z.string().regex(SLUG_REGEX),
  title: z.string().min(1),
  description: z.string().min(10),
  category: z.enum(['landing', 'section', 'navigation', 'dashboard', 'content', 'auth']),
  tags: z.array(z.string().min(1)).min(1),
  status: z.enum(['experimental', 'beta', 'stable', 'deprecated']),
  order: z.number().int().default(100),
  featured: z.boolean().default(false),
  addedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  authors: z.array(authorSchema).min(1),
  dependencies: z.array(z.string().min(1)).default([]),
  registryDependencies: z.array(z.string().min(1)).default([]), // 支持 "solstice:<ui-slug>" 简写
  preview: z.object({
    cover: z.string().min(1),                                     // 必填，如 "./cover.svg"
    defaultViewport: z.enum(['desktop', 'tablet', 'mobile']).default('desktop'),
    minHeight: z.number().int().min(280).max(1600).default(620),
    fullPage: z.boolean().default(false),
    stageTheme: z.enum(['auto', 'light', 'dark']).default('auto'),
  }),
  accessibility: z.object({
    reducedMotion: z.string().min(5),
    notes: z.string().optional(),
  }),
  locales: localesOverlaySchema.optional(),
});
```

#### Blocks 样式 Token、原语依赖与 `shadcn CLI` 落盘契约（用户确认）
1. **样式与基础原语契约（原生对齐 shadcn 生态）**：
   - `registry/blocks/<slug>/files/` 源码使用**标准 shadcn/ui 语义 Token**（`bg-background`、`text-foreground`、`bg-card`、`text-muted-foreground`、`border-border`、`bg-primary`、`text-primary-foreground` 等，局部创意视觉可按需辅以标准 Tailwind 色阶），**禁止**使用 Solstice 站点私有 CSS 变量（`var(--bg)`、`var(--surface)`、`var(--ink)`、`var(--accent)` 等）。
   - 允许按需导入 `@/lib/utils`（`cn`）以及标准 shadcn 基础原语 `@/components/ui/<primitive>`；所有用到的上游 shadcn 原语名称（如 `"button"`、`"badge"`）必须声明在 `meta.json` 的 `registryDependencies` 中，以便 `npx shadcn@latest add` 自动拉取。
   - `apps/web` 一次性配置好 `@/` 路径别名（`apps/web/tsconfig.json` 与 `apps/web/astro.config.mjs` 的 Vite alias 指向 `apps/web/src/`）、`apps/web/src/lib/utils.ts`（`cn`，引入 `clsx` + `tailwind-merge`）、`apps/web/src/styles/shadcn-preview.css`（标准 shadcn 浅/深色 CSS 变量 + Tailwind v4 `@theme inline` 映射，由 `PreviewLayout.astro` 加载）以及区块实际用到的本地 shadcn 原语镜像（`apps/web/src/components/ui/*`）。
2. **`shadcn CLI` 落盘路径契约（框架无关统一命名空间）**：
   - `shadcnRegistryItemSchema` 与 `shadcnRegistryIndexSchema` 的 item `type` 扩展支持 `'registry:block'`（与官方 shadcn Registry 规范一致）。
   - 不强绑定 Next.js App Router 的 `app/` 路由；无论单区块还是 `fullPage: true` 整页设计，统一作为可导入 React 组件安装至用户的 `components/solstice-ui/blocks/` 目录，兼容 Next.js / Vite / Astro / Remix：
     - `files/` 仅含单个入口文件时：`target` 为 `components/solstice-ui/blocks/<slug>.tsx`（`type: 'registry:component'`）；
     - `files/` 含多个文件时：按相对路径映射为 `components/solstice-ui/blocks/<slug>/<rel>`（`type` 默认 `'registry:component'`，位于 `lib/` 或 `hooks/` 子目录的辅助文件对应 `'registry:lib'` / `'registry:hook'`）。
3. **跨资产依赖自动展开与重写**：
   - `registryDependencies` 中以 `solstice:` 开头的条目（如 `"solstice:winter-snow"`），由 `build-registry.ts` 自动展开为 `${HOMEPAGE}/r/winter-snow.json`，同时校验目标 `ui` 资产真实存在；非 `solstice:` 条目（如 `"button"`）原样保留交由 shadcn CLI 解析。
   - `blocks/<slug>/files/**/*` 中的源码若导入 `@solstice-ui/react/<ui-slug>`，由统一 `bundler.ts` 自动重写为 `@/components/solstice-ui/<ui-slug>`（不破坏 `@/components/ui/*` 与 `@/lib/utils`），确保产出零 `@solstice-ui/*` 导入泄漏。
   - 统一输出至 `apps/web/public/r/<slug>.json` 并纳入 `apps/web/public/r/registry.json` 总索引，与 `ui` 共享全局唯一 `slug` 命名空间。

---

## 6. 双轨交互与站点核心能力设计

### 6.1 卡片缩略预览与性能护栏（`<AssetCard>` + `<LiveCardPreview>`）
- **统一卡片形态**：`/ui`、`/designs`、`/lab`、`/works` 与首页全部采用「顶部 16:10 预览舞台 + 底部高信息密度元信息区」的统一视觉语言，彻底消除纯文字卡片。
- **网格比例**：`/ui` 与 `/designs` 采用 `grid-cols-1 md:grid-cols-2` 宽展示卡（在 `max-w-6xl` 版心下每卡约 `540px` 宽），无论当前是 4 个、10 个还是 60 个资产，都能清晰看清粒子圆角交互与网页设计排版，消除 3 列下 4 卡片的孤卡片失衡。
- **`<LiveCardPreview>` 四重性能与无障碍护栏**：
  1. **动态懒加载**：进入视口附近（`IntersectionObserver`, `rootMargin: '120px'`）才动态 `import()` 对应 `thumbnail.react.tsx`；
  2. **离屏自动暂停**：离开视口立即将 `active` 置为 `false`，停止 RAF；
  3. **Hover 模式支持**：声明 `activation: 'hover'` 时默认仅渲染静态底图/首帧，悬停或键盘聚焦时激活；
  4. **减少动态自动降级**：检测 `prefers-reduced-motion: reduce` 时默认保持 `active={false}`（若有 `cover` 直接展示封面图），不强制动画。

### 6.2 轨道 A：Playground V2（`/ui/[slug]`）
- **工具栏**：
  - 浅色 / 深色画布独立切换（默认跟随站点主题，手动切换后锁定，重置恢复跟随）；
  - **全页试运行开关**（当 `preview.fullPageTrial === true` 时显示）：一键将当前资产以当前调好的参数挂载到整个浏览器视口，顶部显示半透明退出胶囊，无需跳回首页即可沉浸式体验全页氛围；
  - 重置按钮。
- **参数面板**：由 `meta.controls` + `meta.presets` 驱动，切换 Preset 自动同步控件数值，并展示「复制当前配置 JSX / Core」按钮。
- **双通道安装栏（`<InstallBar>`）**：
  - `shadcn CLI` 与 `npm 包` 切换；
  - 内置 `pnpm` / `npm` / `yarn` / `bun` 切换器，持久化到 `localStorage('solstice-pm')` 并在同页所有安装栏间通过自定义事件实时同步；
  - 展示构建期自动测算的 gzip 体积徽章（如 `Core 2.9 kB · React 3.5 kB gzip`）。
- **页面底部信息架构**：源码预览（Shiki 多 Tab：`快速使用` + 自包含 React/Core/Shared 源码） → 自动生成 `<ApiPropsTable />` → `docs.mdx` 深度说明 → 无障碍保障卡片 → 上一个 / 下一个组件导航。

### 6.3 轨道 B：网页设计与区块视口引擎（`/designs/[slug]` + `/preview/blocks/[slug]`）
- **无壳预览路由 `/preview/blocks/[slug]`**：
  - 使用 `PreviewLayout.astro`，注入 `global.css` + `shadcn-preview.css`（标准 shadcn 语义变量与 Tailwind v4 `@theme inline` 映射）及该区块的懒加载 React 孤岛组件，无主站导航/页脚干扰；
  - 启动脚本读取 `?theme=light|dark` 防止首帧闪烁，并监听来自父窗口同源的 `postMessage({ type: 'solstice-preview-theme', theme })` 实时切换 `dark` 类与 `data-theme`。
  - `apps/web/public/_headers` 为 `/preview/*` 附加 `Content-Security-Policy: frame-ancestors 'self'` 与 `X-Content-Type-Options: nosniff`。
- **`<BlockViewportFrame>` 工具栏**：
  - 视口切换：**桌面（100%）** / **平板（768px）** / **手机（390px）**，iframe 外框平滑缩放，触发内部真实 CSS 媒体查询；
  - 明暗主题切换、刷新按钮、**新标签页全屏打开**（`/preview/blocks/<slug>?theme=...`）；
  - 若区块声明了 `registryDependencies` 中的 Solstice 组件，在详情页顶部以可点击标签展示「关联使用的 Solstice 组件」，形成「网页设计 ↔ 基础组件」双向引流。

### 6.4 规模化目录发现、搜索与文档中心
- **通用多维筛选（`<CatalogBrowser>`）**：客户端即时过滤（分类 Tab + 数量角标、标签过滤、状态过滤、关键词输入），无需后端，200+ 资产零卡顿。
- **全站命令搜索（`<CommandSearch>` + `/search-index.json`）**：
  - 构建期由 `apps/web/src/pages/search-index.json.ts` 生成统一轻量索引（含 `ui`、`designs`、`labs`、`works`、`docs`）；
  - 顶部导航栏右侧增加紧凑搜索触发按钮（`⌘K`），仅在首次打开面板时按需 `fetch('/search-index.json')`，零首屏加载负担，支持上下方向键与回车跳转。
- **文档中心（`/docs/*`）**：
  - 首批落地 4 篇结构化文档（Astro Content Collection `apps/web/src/content/docs/`）：
    1. `getting-started.mdx`（平台概览与 3 分钟上手）
    2. `installation.mdx`（`shadcn CLI` 配置、`npm` 依赖、非 Tailwind 的 `styles.css`、非 React 使用 `@solstice-ui/core`）
    3. `authoring.mdx`（面向贡献者的 `ui` / `blocks` / `labs` 新增规范与预览契约说明）
    4. `accessibility.mdx`（`prefers-reduced-motion`、页签失焦暂停与键盘交互标准）
- **SEO 与社交分享**：
  - 新增静态 `apps/web/src/pages/sitemap.xml.ts`；
  - `BaseLayout.astro` 升级支持 `ogImage` Prop + `twitter:card="summary_large_image"`，默认回退至 `/og-default.svg`（或 PNG，见实施约定），带有封面的资产/区块/实验/案例自动使用对应封面图。

---

## 7. CI 校验门禁升级（`scripts/validate-assets.ts`）

在保留现有校验项基础上，新增以下自动化阻断门禁：
1. **全局 Slug 唯一性**：校验 `ui` 与 `blocks` 之间无重名 `slug`（确保 `/r/<slug>.json` 永不冲突）。
2. **UI 预览契约校验**：
   - `preview.mode === 'live'` 时，必须存在 `thumbnail.react.tsx` 或 `preview.react.tsx`；
   - `preview.mode === 'media'` 时，必须声明 `preview.cover` 且文件存在；
   - 若声明了 `presets`，校验每个 preset 的键都在 `controls` 中有对应定义（防止拼写错误导致联动失效）。
3. **Blocks 契约校验**：
   - 必须存在 `preview.react.tsx`、`files/` 目录（至少 1 个源码文件）及 `preview.cover` 封面文件；
   - `registryDependencies` 中所有 `solstice:<slug>` 引用必须指向真实存在的 `ui` 资产；
   - `files/` 中若导入 `@solstice-ui/react/<ui-slug>`，必须在 `registryDependencies` 声明对应 `"solstice:<ui-slug>"`；
   - `files/` 中若导入 `@/components/ui/<name>`，必须在 `registryDependencies` 声明 `<name>`，且 `apps/web/src/components/ui/<name>.tsx` 本地预览原语存在；
   - `files/` 中禁止使用 Solstice 站点私有变量（`var(--bg)`、`var(--surface)`、`var(--surface-subtle)`、`var(--ink)`、`var(--ink-secondary)`、`var(--ink-muted)`、`var(--accent-soft)`），防止离开官网后样式丢失；
   - `preview.react.tsx` 必须实际引用 `./files/`（静态检查防止源码与预览脱节）。
4. **静态封面同步（`scripts/build-registry.ts`）**：
   - 将所有声明的 `cover` 资源从 `registry/ui/<slug>/` 与 `registry/blocks/<slug>/` 同步输出至 `apps/web/public/registry-media/<kind>/<slug>/<file>`（构建产物，`.gitignore` 忽略），保证前端卡片、搜索索引与 `og:image` 均可直接通过稳定 URL 访问。

---

## 8. V2 首个完整验证闭环（迁移 + 标杆资产）

为保证新架构每一条轨道都经过真实端到端验证（而非停留在空接口）：
1. **迁移现有 4 个四季 `ui` 资产**：
   - 分配自然四季 `order`（春 `10` → 夏 `20` → 秋 `30` → 冬 `40`）与 `featured: true`；
   - 每个组件补齐轻量化 `thumbnail.react.tsx`（专为 16:10 卡片调优的迷你圆角交互舞台 + 对应季节微氛围底色 + `active` 启停控制）、`usage.tsx`、`presets`、`codeGen`、`props` 完整 API 表，并将 `preview.react.tsx` 简化为纯 props 驱动；
   - 为 `winter-snow` / `spring-petals` / `summer-fireflies` / `autumn-leaves` 开启 `fullPageTrial: true`。
2. **新增 1 个标杆 `blocks` 网页设计资产（`registry/blocks/seasonal-product-hero/`）**：
   - 「节气产品首屏 · Editorial Hero」：基于标准 shadcn 语义 Token 与 `@/components/ui/button`、`@/components/ui/badge`（在 `apps/web` 同步沉淀基础预览原语与 `cn`）构建的完整现代开发工具/创意产品落地页首屏 + 响应式导航条 + 特性 Bento 卡片 + 互动指令条，原生支持切换并叠加 Solstice 氛围表面（`registryDependencies: ["button", "badge", "solstice:winter-snow"]`），端到端验证双轨隔离视口（桌面/平板/手机切换）、shadcn 主题切换、跨资产依赖重写与 `shadcn CLI` 安装闭环。
3. **升级现有 `works` 案例（`seasonal-command-bar.mdx`）**：
   - 补充 `cover` 封面图并在正文中嵌入真实可交互的冬日指令输入框组件，使 `/works` 卡片与详情页摆脱纯文字单薄感。
4. **首页刷新**：
   - 首页组件区改由 `featured` 元数据自动驱动并复用统一带实时预览的 `<AssetCard>`，新增「网页设计与区块」精选展示区，完整呈现四大内容域（组件、设计、实验室、作品）。

---

## 9. 分阶段实施路线（供实施计划拆解）

| 阶段 | 范围 | 独立验收标准 |
| --- | --- | --- |
| **Phase 1：平台底座与 CI 契约** | 重构 `@solstice-ui/registry-schema`（`.` 与 `./node` 拆分、`blockAssetMetaSchema`、`preview`/`presets`/`codeGen`/`props`、统一 `bundler.ts` 与 `metrics.ts`），升级 `validate-assets.ts` 与 `build-registry.ts`。 | `pnpm validate` 通过，新增 Schema / Bundler / CodeGen 单元测试全绿。 |
| **Phase 2：资产迁移与标杆区块** | 4 个四季 `ui` 资产全面迁至 V2 契约（含 `thumbnail.react.tsx`、`usage.tsx`、`presets`、`props`）；新增 `seasonal-product-hero` 标杆区块；升级 `seasonal-command-bar` 案例。 | `pnpm validate:assets` 与 `pnpm build:registry` 产出合规 `/r/*.json`（含 `registry:block`）与 `/registry-media/*`，零 `@solstice-ui/*` 泄漏。 |
| **Phase 3：双轨站点与开发者体验** | 落地 `<AssetCard>` + `<LiveCardPreview>`、`<CatalogBrowser>`、Playground V2（懒加载/预设联动/实时代码/全页试运行/`<InstallBar>`/`<ApiPropsTable>`）、`/designs/*` + `/preview/blocks/*` + `<BlockViewportFrame>`、`<CommandSearch>` + `/search-index.json`、`/docs/*`、`sitemap.xml` 与 OG 图。 | `pnpm validate && pnpm build` 全绿；浏览器端实测所有页面、双主题、响应式 iframe 断点、离线/离屏暂停与无控制台错误。 |

---

## 10. 留给实施阶段的工程细节（Builder Calls）

以下细节在设计文档中明确由实施阶段按项目既有视觉体系决定，无需反复确认：
- 各页面具体视觉微调（间距、卡片圆角、边框色阶、筛选胶囊样式、Cmd+K 弹窗动画细节），延续 `apps/web/src/styles/global.css` 的低噪声编辑风设计 Token；
- 默认 OG 封面图格式与具体排版（建议提供高兼容 PNG/SVG 并在 `BaseLayout.astro` 中输出完整绝对 URL）；
- `fullPageTrial` 全页试运行在 Playground 中的实现方式（推荐使用 React Portal 将当前预览组件挂载到 `document.body`，并通过 Esc 键或顶部悬浮胶囊一键退出，不干扰原页面滚动）；
- 现有 `SiteSeasonOverlay.tsx` 首页互动舞台保留作为品牌特色体验，并确保其与首页下方卡片预览互不产生多余的重复全屏画布冲突。
