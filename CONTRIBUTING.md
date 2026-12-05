# 贡献指南（Contributing）

欢迎向 **Solstice UI** 提交 Issue 或 Pull Request！本项目从底层架构上设计了**零配置自动发现与 CI 自动门禁**，新增一个 UI 动效资产或创意实验时，**无需修改任何全局路由、导航或侧边栏文件**。

## 3 条核心规范

1. **核心逻辑与框架解耦（Core vs. Adapter）**：渲染算法、物理模拟、Canvas/WebGL 逻辑请以零运行时依赖、零 CSS 框架依赖的纯 TypeScript 写在 `packages/core/src/<slug>/`；`packages/react/src/<slug>/` 保持为轻量的 Tailwind-first 封装层。
2. **元数据驱动发现（Zero-Config Discovery）**：不要手改任何全局路由或侧边栏文件。只要在 `registry/ui/<slug>/` 或 `apps/web/public/labs/<slug>/` 放好符合 Schema 的 `meta.json`，网站与 shadcn Registry 就会在构建时自动发现并生成页面。
3. **无障碍与安全隔离**：
   - 所有持续运行动画的资产必须默认尊重 `prefers-reduced-motion: reduce`，并在标签页切后台（`document.visibilitychange`）时自动暂停释放资源。
   - 所有 `/lab` 纯 HTML/JS 实验必须保持完全离线自包含（禁止外链 CDN `<script>` / `<link>`、单实验总大小 ≤ 5 MB、必须提供静态封面图）。

---

## 新增一个 UI 资产

1. **编写核心引擎**：在 `packages/core/src/<slug>/index.ts` 实现引擎并补充单元测试，然后在 `packages/core/package.json` 的 `exports` 与 `packages/core/tsup.config.ts` 中登记 `"./<slug>"` 导出。
2. **编写 React 适配层**：在 `packages/react/src/<slug>/index.tsx` 从 `@solstice-ui/core/<slug>` 导入核心引擎，并在 `packages/react/package.json` 与 `packages/react/tsup.config.ts` 中登记 `"./<slug>"`。
3. **补充元数据与预览**：在 `registry/ui/<slug>/` 下创建：
   - `meta.json`（由 `@solstice-ui/registry-schema` 校验，定义分类、标签、参数面板 `controls`、无障碍说明 `accessibility`）
   - `docs.mdx`（设计原理与使用文档）
   - `preview.react.tsx`（绑定 `meta.json` 参数的实时预览组件）
4. **本地校验与登记版本变更**：
   ```bash
   pnpm validate
   pnpm build
   pnpm changeset
   ```
5. 提交 Pull Request 即可。

---

## 新增一个创意实验（Creative Lab）

1. 在 `apps/web/public/labs/<slug>/` 新建目录并放入：
   - `meta.json`
   - `index.html`（离线自包含，不可引用外部网络脚本）
   - `cover.svg` 或 `cover.webp`（列表页静态封面）
2. 本地执行验证：
   ```bash
   pnpm validate:assets
   pnpm build
   ```
3. 提交 Pull Request 即可。

---

## PR 标题规范与线性提交历史（Conventional Commits & Squash-Only）

为了保持清晰、可追溯的 `main` 分支历史并支持自动化发版，本仓库统一采用 **Squash and merge（仅压缩合并）** 策略，且 **PR 标题将直接作为 `main` 分支上的最终提交信息**，由 CI（`PR Title Lint`）自动校验：

- **格式**：`<type>(<scope>): <subject>`（`<scope>` 可选，支持 `!` 标记破坏性变更）
- **允许的 `<type>`**：`feat`、`fix`、`docs`、`style`、`refactor`、`perf`、`test`、`build`、`ci`、`chore`、`revert`
- **推荐的 `<scope>`**：
  - 仓库模块：`core`、`react`、`web`、`lab`、`registry`、`ci`、`docs`
  - 自动化流程：`release`（Changesets）、`deps` / `deps-dev`（Renovate）
  - 资产目录名：任意 kebab-case 的 `<slug>`（如 `winter-snow`、`spring-petals`、`summer-fireflies`、`autumn-leaves`）
- **示例**：
  - `feat(winter-snow): support custom accumulation surface selector`
  - `fix(web): align dark mode preview stage height`
  - `docs: add PR title and squash-only guidelines`
- **合并策略**：`main` 分支已启用 **Require linear history** 规则，仅允许通过 **Squash and merge** 合入，合并后自动删除源分支；开发分支内部提交无需刻意整理，只需保证最终 PR 标题符合上述规范即可。
