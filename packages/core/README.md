# @solstice-ui/core

Zero-dependency TypeScript engines for Solstice UI interactive effects and visual primitives.

## Installation

```bash
pnpm add @solstice-ui/core
```

## Usage

```ts
import { createWinterSnow } from '@solstice-ui/core/winter-snow';

const snow = createWinterSnow({
  density: 85,
  maxPileHeight: 9.5,
  frostIntensity: 'medium',
});

snow.start();
```

Mark any HTML element with `data-snow-pile` to accumulate snow along its top edge, or `data-snow-frost="medium"` (`position: relative; overflow: hidden`) to grow procedural edge frost crystals.
