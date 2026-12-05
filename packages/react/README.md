# @solstice-ui/react

Tailwind-first React adapters for Solstice UI open-source motion engines and interactive primitives.

## Installation

```bash
pnpm add @solstice-ui/react
```

If your application does not use Tailwind CSS, import the optional standalone stylesheet:

```ts
import '@solstice-ui/react/styles.css';
```

## Usage

```tsx
import { WinterSnow } from '@solstice-ui/react/winter-snow';

export function App() {
  return (
    <>
      <WinterSnow storageKey="solstice-winter-snow" />
      <section data-snow-pile>
        <div data-snow-frost="medium" className="relative overflow-hidden rounded-2xl">
          Interactive content
        </div>
      </section>
    </>
  );
}
```
