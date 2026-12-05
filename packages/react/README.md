# @solstice-ui/react

Solstice UI 面向 React 生态的 Tailwind-first 组件适配层（Tailwind-first React adapters for Solstice UI）。

- **在线文档与调参预览**：https://solstice-ui.pages.dev/ui/winter-snow/
- **GitHub 仓库**：https://github.com/solstice-ui-org/solstice-ui
- **shadcn CLI 一键复制源码**：`npx shadcn@latest add https://solstice-ui.pages.dev/r/winter-snow.json`

## 安装

```bash
pnpm add @solstice-ui/react
```

如果你的项目未使用 Tailwind CSS，可按需引入内置轻量样式表：

```ts
import '@solstice-ui/react/styles.css';
```

## 快速上手

```tsx
import { WinterSnow } from '@solstice-ui/react/winter-snow';

export function App() {
  return (
    <>
      <WinterSnow storageKey="solstice-winter-snow" />
      <section data-snow-pile>
        <div data-snow-frost="medium" className="relative overflow-hidden rounded-2xl">
          交互内容
        </div>
      </section>
    </>
  );
}
```
