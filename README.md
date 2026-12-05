# Solstice UI

<p align="left">
  <strong>简体中文</strong> | <a href="./README.en.md">English</a>
</p>

<p align="left">
  <a href="https://solstice-ui.pages.dev"><img src="https://img.shields.io/badge/在线官网-solstice--ui.pages.dev-2463A6?style=flat-square" alt="Website" /></a>
  <a href="https://github.com/solstice-ui-org/solstice-ui/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/solstice-ui-org/solstice-ui/ci.yml?branch=main&style=flat-square&label=CI" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/@solstice-ui/react"><img src="https://img.shields.io/npm/v/@solstice-ui/react?style=flat-square&label=%40solstice-ui%2Freact" alt="npm @solstice-ui/react" /></a>
  <a href="https://www.npmjs.com/package/@solstice-ui/core"><img src="https://img.shields.io/npm/v/@solstice-ui/core?style=flat-square&label=%40solstice-ui%2Fcore" alt="npm @solstice-ui/core" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT License" /></a>
</p>

一个面向社区开放的前端交互动效引擎、Tailwind-first React 组件库与创意沙盒实验平台。同一份源码同时支持 **`shadcn CLI` 一键复制源码** 与 **`npm` 语义化版本依赖安装** 双通道分发。

### 线上入口

- **官网首页（四季实时切换演示）**：https://solstice-ui.pages.dev/
- **组件资产库（四季全系列）**：https://solstice-ui.pages.dev/ui/
- **创意实验沙盒（Lab）**：https://solstice-ui.pages.dev/lab/
- **团队案例（Works）**：https://solstice-ui.pages.dev/works/
- **shadcn Registry 索引**：https://solstice-ui.pages.dev/r/registry.json

---

## 四季氛围资产（Four Seasons）

所有季节引擎均采用零依赖纯 TypeScript Canvas 核心 + Tailwind-first React 薄封装，默认遵循 `prefers-reduced-motion`、页签失焦自动暂停，并统一支持 **`preset` 强度预设**（`subtle` / `balanced` / `festive`）、**`activeWindow` 季节日期窗口自动启停**（支持跨年区间）以及同页/跨标签页 **`storageKey` 偏好同步**。

| 资产 | 季节氛围 | 表面交互标记 | 推荐日期窗口 | 文档与调参 |
| --- | --- | --- | --- | --- |
| **Winter Snow（冬日飘雪）** | 贴合圆角顶边的雪丘堆积与边缘结霜 | `data-snow-pile`、`data-snow-frost`、`data-season-surface` | `12-01` ~ `01-01` | [在线体验](https://solstice-ui.pages.dev/ui/winter-snow/) |
| **Spring Petals（春日落樱）** | 3D 翻飞花瓣沿圆角短暂停驻与角部微光 | `data-petal-rest`、`data-petal-glow`、`data-season-surface` | `03-15` ~ `04-20` | [在线体验](https://solstice-ui.pages.dev/ui/spring-petals/) |
| **Summer Fireflies（夏夜萤火）** | 呼吸式生物微光环绕卡片边角与指针轻避 | `data-firefly-attract`、`data-season-surface` | `06-15` ~ `08-31` | [在线体验](https://solstice-ui.pages.dev/ui/summer-fireflies/) |
| **Autumn Leaves（秋风落叶）** | 银杏与秋叶沿圆角切线贴合停驻与微风滑落 | `data-leaf-pile`、`data-season-surface` | `09-22` ~ `11-25` | [在线体验](https://solstice-ui.pages.dev/ui/autumn-leaves/) |

---

## 双通道使用方式

### 方式一：通过 shadcn CLI 直接拥有源码（推荐自定义）

按需安装任意季节资产（自动打包零依赖核心引擎、共享季节工具与 React 组件源码，无任何 `@solstice-ui/*` 运行时依赖）：

```bash
npx shadcn@latest add https://solstice-ui.pages.dev/r/winter-snow.json
npx shadcn@latest add https://solstice-ui.pages.dev/r/spring-petals.json
npx shadcn@latest add https://solstice-ui.pages.dev/r/summer-fireflies.json
npx shadcn@latest add https://solstice-ui.pages.dev/r/autumn-leaves.json
```

### 方式二：通过 npm / pnpm 安装锁版本依赖

```bash
pnpm add @solstice-ui/react
```

```tsx
import { WinterSnow } from '@solstice-ui/react/winter-snow';
// 如果你的项目未使用 Tailwind CSS，可按需引入内置轻量样式：
// import '@solstice-ui/react/styles.css';

export function App() {
  return (
    <main>
      <WinterSnow
        preset="subtle"
        activeWindow={{ from: '12-01', to: '01-01' }}
        storageKey="solstice-winter-snow"
      />
      <div data-snow-pile data-season-surface className="rounded-2xl border p-4">
        <div data-snow-frost="medium" className="relative overflow-hidden rounded-xl p-4">
          任意元素加上表面交互属性即可自然贴合圆角，原有内容保持完全可交互
        </div>
      </div>
    </main>
  );
}
```

同样支持按需导入其余季节组件：`@solstice-ui/react/spring-petals`、`@solstice-ui/react/summer-fireflies`、`@solstice-ui/react/autumn-leaves`。

如果是非 React 项目（Vue / Svelte / 原生 HTML），可直接安装零依赖核心引擎：

```bash
pnpm add @solstice-ui/core
```

```ts
import { createSpringPetals } from '@solstice-ui/core/spring-petals';

const petals = createSpringPetals({
  preset: 'balanced',
  activeWindow: { from: '03-15', to: '04-20' },
});
petals.start();
```

---

## 仓库架构

| 目录 | 职责 |
| --- | --- |
| `packages/core` | `@solstice-ui/core` — 零依赖纯 TypeScript 引擎集合（四季引擎与 `shared/seasonal`） |
| `packages/react` | `@solstice-ui/react` — 面向 React 生态的薄封装组件与可选 `styles.css` |
| `packages/registry-schema` | 共享 Zod Schema 与零配置资产自动发现工具 |
| `registry/ui/<slug>` | 框架无关的资产元数据 `meta.json`、文档 `docs.mdx` 与交互预览 |
| `apps/web` | Astro 5 官网（`/`、`/ui/*`、`/lab/*`、`/works/*`）及静态 `/r/*.json` Registry |
| `scripts/` | `validate-assets.ts` CI 门禁校验脚本与 `build-registry.ts` Registry 构建脚本 |

---

## 本地开发

环境要求：Node.js >= 22、pnpm >= 9。

```bash
pnpm install
pnpm dev
```

提交 PR 前请在本地执行完整校验与构建：

```bash
pnpm validate
pnpm build
```

---

## 参与贡献

欢迎任何人提交 Issue 提出需求，或 Fork 仓库通过 PR 贡献新的 UI 动效资产与创意实验。每个资产和实验均采用**目录隔离 + 元数据自动发现**机制，无需手动修改全局路由或侧边栏，详情请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 开源协议

基于 [MIT License](./LICENSE) 开源。
