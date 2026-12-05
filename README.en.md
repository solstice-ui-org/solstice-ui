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

- **Website**: https://solstice-ui.pages.dev/
- **UI Assets**: https://solstice-ui.pages.dev/ui/winter-snow/
- **Creative Lab**: https://solstice-ui.pages.dev/lab/
- **Registry Index**: https://solstice-ui.pages.dev/r/registry.json

## Dual-Channel Usage

### Option 1: Copy source via shadcn CLI

```bash
npx shadcn@latest add https://solstice-ui.pages.dev/r/winter-snow.json
```

### Option 2: Install versioned npm packages

```bash
pnpm add @solstice-ui/react
```

```tsx
import { WinterSnow } from '@solstice-ui/react/winter-snow';
// Optional if your project does not use Tailwind CSS:
// import '@solstice-ui/react/styles.css';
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
