# @solstice-ui/core

Solstice UI 零依赖纯 TypeScript 动效与交互原语核心引擎（Zero-dependency TypeScript engines for Solstice UI）。

- **在线文档与演示**：https://solstice-ui.pages.dev/ui/winter-snow/
- **GitHub 仓库**：https://github.com/solstice-ui-org/solstice-ui

## 安装

```bash
pnpm add @solstice-ui/core
```

## 快速上手

```ts
import { createWinterSnow } from '@solstice-ui/core/winter-snow';

const snow = createWinterSnow({
  density: 85,
  maxPileHeight: 9.5,
  frostIntensity: 'medium',
});

snow.start();
```

给任意 HTML 元素加上 `data-snow-pile` 即可在顶边自动积雪；给带有 `position: relative; overflow: hidden` 的容器加上 `data-snow-frost="medium"` 即可自动生成边缘冰晶霜花。
