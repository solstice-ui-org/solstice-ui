# Solstice UI

Open-source, framework-agnostic frontend motion engines, Tailwind-first React adapters, and sandboxed visual experiments — distributed from a single source of truth via both **npm** and **shadcn Registry JSON**.

## Architecture

| Workspace / Directory | Responsibility |
| --- | --- |
| `packages/core` | `@solstice-ui/core` — zero-dependency TypeScript engines (`winter-snow`, etc.) |
| `packages/react` | `@solstice-ui/react` — thin Tailwind-first React adapters + optional `styles.css` |
| `packages/registry-schema` | Shared Zod schemas & zero-config asset discovery utilities |
| `registry/ui/<slug>` | Framework-neutral canonical `meta.json`, `docs.mdx`, and interactive previews |
| `apps/web` | Astro 5 public website (`/`, `/ui/*`, `/lab/*`, `/works/*`) + static `/r/*.json` registry |
| `scripts/` | `validate-assets.ts` CI gate and `build-registry.ts` shadcn JSON generator |

## Dual-Channel Usage

### Option 1: Own the source via shadcn CLI

```bash
npx shadcn@latest add https://solstice-ui.dev/r/winter-snow.json
```

Installs self-contained TypeScript engine + React adapter source files directly into your project with zero runtime dependency on `@solstice-ui/*`.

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

Run the full verification gate locally before opening a pull request:

```bash
pnpm validate
pnpm build
```

## Contributing

Anyone is welcome to open an issue, propose a new primitive, or submit a pull request. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the zero-conflict contribution workflow.

## License

[MIT](./LICENSE)
