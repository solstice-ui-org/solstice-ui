# Solstice UI

<p align="left">
  <a href="./README.md">简体中文</a> | <strong>English</strong>
</p>

<p align="left">
  <a href="https://solstice-ui.pages.dev"><img src="https://img.shields.io/badge/Website-solstice--ui.pages.dev-2463A6?style=flat-square" alt="Website" /></a>
  <a href="https://github.com/solstice-ui-org/solstice-ui/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/solstice-ui-org/solstice-ui/ci.yml?branch=main&style=flat-square&label=CI" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/@solstice-ui/react"><img src="https://img.shields.io/npm/v/@solstice-ui/react?style=flat-square&label=%40solstice-ui%2Freact" alt="npm @solstice-ui/react" /></a>
  <a href="https://www.npmjs.com/package/@solstice-ui/core"><img src="https://img.shields.io/npm/v/@solstice-ui/core?style=flat-square&label=%40solstice-ui%2Fcore" alt="npm @solstice-ui/core" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT License" /></a>
</p>

Open-source, framework-agnostic frontend motion engines, Tailwind-first React adapters, and sandboxed visual experiments — distributed from a single source of truth via both **shadcn Registry JSON** and **npm**.

- **Website (Live Four Seasons Demo)**: https://solstice-ui.pages.dev/
- **UI Assets**: https://solstice-ui.pages.dev/ui/
- **Creative Lab**: https://solstice-ui.pages.dev/lab/
- **Registry Index**: https://solstice-ui.pages.dev/r/registry.json

## Four Seasons Collection

Every seasonal engine ships as a zero-dependency pure TypeScript Canvas core with a thin Tailwind-first React adapter, respecting `prefers-reduced-motion`, pausing when tabs are hidden, and supporting **`preset`** (`subtle` / `balanced` / `festive`), **`activeWindow`** calendar auto-activation (including cross-year ranges), and cross-component / cross-tab **`storageKey`** preference sync.

| Asset | Atmosphere | Surface Attributes | Suggested Window | Live Playground |
| --- | --- | --- | --- | --- |
| **Winter Snow** | Rounded-corner snowdrifts & procedural edge frost | `data-snow-pile`, `data-snow-frost`, `data-season-surface` | `12-01` – `01-01` | [Playground](https://solstice-ui.pages.dev/ui/winter-snow/) |
| **Spring Petals** | Drifting sakura petals resting along curved borders & soft corner glow | `data-petal-rest`, `data-petal-glow`, `data-season-surface` | `03-15` – `04-20` | [Playground](https://solstice-ui.pages.dev/ui/spring-petals/) |
| **Summer Fireflies** | Breathing bioluminescent glow hovering near cards with gentle cursor parting | `data-firefly-attract`, `data-season-surface` | `06-15` – `08-31` | [Playground](https://solstice-ui.pages.dev/ui/summer-fireflies/) |
| **Autumn Leaves** | Ginkgo & autumn leaves aligning flush to rounded shoulders before slipping off | `data-leaf-pile`, `data-season-surface` | `09-22` – `11-25` | [Playground](https://solstice-ui.pages.dev/ui/autumn-leaves/) |

## Dual-Channel Usage

### Option 1: Copy self-contained source via shadcn CLI

```bash
npx shadcn@latest add https://solstice-ui.pages.dev/r/winter-snow.json
npx shadcn@latest add https://solstice-ui.pages.dev/r/spring-petals.json
npx shadcn@latest add https://solstice-ui.pages.dev/r/summer-fireflies.json
npx shadcn@latest add https://solstice-ui.pages.dev/r/autumn-leaves.json
```

### Option 2: Install versioned npm packages

```bash
pnpm add @solstice-ui/react
```

```tsx
import { WinterSnow } from '@solstice-ui/react/winter-snow';
// Optional if your project does not use Tailwind CSS:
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
          Content remains fully interactive while seasonal effects hug rounded borders.
        </div>
      </div>
    </main>
  );
}
```

For non-React projects (Vue, Svelte, or vanilla HTML/TS), install `@solstice-ui/core` directly:

```bash
pnpm add @solstice-ui/core
```

```ts
import { createAutumnLeaves } from '@solstice-ui/core/autumn-leaves';

const leaves = createAutumnLeaves({
  preset: 'balanced',
  activeWindow: { from: '09-22', to: '11-25' },
});
leaves.start();
```

## Local Development

Requires Node.js >= 22 and pnpm >= 9.

```bash
pnpm install
pnpm dev
```

Run the full check suite before opening a PR:

```bash
pnpm validate
pnpm build
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the zero-conflict contribution guide.

## License

[MIT](./LICENSE)
