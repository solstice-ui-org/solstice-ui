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

- **官网首页**：https://solstice-ui.pages.dev/
- **组件文档（Winter Snow）**：https://solstice-ui.pages.dev/ui/winter-snow/
- **创意实验沙盒（Lab）**：https://solstice-ui.pages.dev/lab/
- **团队案例（Works）**：https://solstice-ui.pages.dev/works/
- **shadcn Registry 索引**：https://solstice-ui.pages.dev/r/registry.json

---

## 双通道使用方式

### 方式一：通过 shadcn CLI 直接拥有源码（推荐自定义）

```bash
npx shadcn@latest add https://solstice-ui.pages.dev/r/winter-snow.json
```

会自动将自包含的零依赖 TypeScript 引擎与 React 组件源码安装到你的项目中，无需额外安装 `@solstice-ui/*` 运行时依赖，可自由修改。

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
      <WinterSnow storageKey="solstice-winter-snow" />
      <div data-snow-pile className="rounded-2xl border p-4">
        <div data-snow-frost="medium" className="relative overflow-hidden rounded-xl p-4">
          任意元素加上 data-snow-pile 即可顶部积雪，data-snow-frost 即可边缘结霜
        </div>
      </div>
    </main>
  );
}
```

如果是非 React 项目（Vue / Svelte / 原生 HTML），可直接安装零依赖核心引擎：

```bash
pnpm add @solstice-ui/core
```

---

## 仓库架构

| 目录 | 职责 |
| --- | --- |
| `packages/core` | `@solstice-ui/core` — 零依赖纯 TypeScript 引擎集合（如 `winter-snow`） |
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
