# Public Open-Source Frontend Asset Library & Showcase Platform — Architecture Design

> **Status**: Ready for Approval  
> **Target Path**: `~/Desktop/Projects/<project-name>` (working placeholder `solstice-ui`, npm scope `@solstice-ui/*` — centralized for one-step rename once finalized)  
> **Open-Source Model**: Traditional Public Open Source (GitHub Public + npmjs.org + Static Hosting; open to global community Issues & PRs)  
> **Primary Language (Phase 1)**: English (global open-source standard; URL structure ready for Phase 3 i18n)  
> **Created**: 2026-12-05

---

## 1. Intent & Vision

Teams and open-source contributors frequently build high-craft interactive effects, motion components, zero-dependency Canvas/WebGL engines, and creative HTML/JS experiments (starting with our flagship asset **Winter Snow**: falling snow particles + multi-target 1D heightfield snow accumulation + procedural edge frost). Without a unified home, these assets remain trapped in one-off demos and cannot be safely reused or evolved by the community.

This project establishes a **traditional, community-open, long-term maintainable open-source platform** from day one, built around three pillars:

1. **Dual-Channel Distribution (`npm` + `shadcn`) from a Single Source of Truth**: Serve both developers who prefer versioned packages (`npm i @<scope>/react`) and developers who prefer owning editable source code (`npx shadcn@latest add https://<domain>/r/<slug>.json`) without duplicating code.
2. **Low-Friction, Conflict-Free Community Collaboration**: Any contributor worldwide can open an Issue or submit a PR for a new UI asset or `/lab` experiment without touching global routing or sidebar files, guarded by automated schema, security, and build checks.
3. **Tri-Mode Public Website**: A fast, editorial-grade Astro 5 website serving as the project's public home (`/`), team/community showcase (`/works`), interactive component library with live prop controls (`/ui/*`), and strictly sandboxed creative lab (`/lab/*`).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals (Phase 1)
- **Strict Core-vs-Adapter Decoupling**: Zero-dependency TypeScript algorithms live in `packages/core`; framework wrappers live in `packages/react` (with clean extension slots for future `packages/vue`, Web Components, etc.), ensuring assets outlive any single UI framework.
- **Framework-Neutral Asset Discovery**: Canonical asset metadata (`meta.json`), English docs (`docs.mdx`), and previews live outside `packages/react` (in `registry/ui/<slug>/`), supporting core-only assets, React assets, and future multi-framework adapters from day one with zero migration later.
- **Single Source of Truth**: Live `/ui/*` previews, copyable code tabs, `public/r/*.json` shadcn registry artifacts, and published npm packages all derive from the exact same `packages/*` source files.
- **Tri-Mode Website**:
  - `/` — Public open-source landing page (dogfooding `winter-snow` directly on hero & cards with a `Hide snow ×` toggle).
  - `/works` — Curated showcase of full projects/case studies built with the library (data-driven via Astro Content Collections).
  - `/ui/*` — Interactive documentation with live canvas, declarative prop controls, light/dark toggle, Shiki syntax-highlighted source tabs, and `shadcn` / `npm` / `pnpm` install commands.
  - `/lab/*` — Community standalone HTML/JS experiments running inside hardened sandboxes with fullscreen support.
- **Automated Public Open-Source Governance**: pnpm Workspace + Turborepo + Changesets + GitHub Actions CI/Release + `CODEOWNERS` + community templates.
- **Flagship Asset (`winter-snow`)**: Port and modularize the already-validated prototype at `/Users/rotic/.gemini/antigravity/scratch/snow-effect-demo/index.html` into production-grade `@<scope>/core/winter-snow`, `@<scope>/react/winter-snow`, `/ui/winter-snow`, and `/r/winter-snow.json`.

### Non-Goals (Deferred Beyond Phase 1)
- **No Backend / Auth / Database**: Fully static build output for zero operational overhead.
- **No Custom CLI Yet (`packages/cli`)**: Rely on standard `npx shadcn@latest add <url>` initially; reconsider in Phase 3 once the catalog exceeds ~20 assets or needs custom scaffolding.
- **No Additional Framework Adapters in Phase 1**: Ship `core` + `react` end-to-end first; keep structure ready for Phase 2 adapters.
- **No Headless CMS**: All content and assets live in Git (MDX + JSON) for transparent PR-based open-source review.
- **No Multi-Language UI in Phase 1**: Ship clean English first; reserve Astro's `prefixDefaultLocale: false` URL structure so `/zh/*` can be added in Phase 3 without breaking existing URLs.

### Anti-Goals (Unacceptable Even If Technically Working)
- **Code Drift**: Previewed/copied code diverging from what `shadcn add` installs or what `packages/*` compiles.
- **Merge-Conflict Hotspots**: Requiring contributors to edit centralized `routes.ts`, `sidebar.ts`, or monolithic registry lists to add an asset or lab.
- **Same-Origin Untrusted Execution**: Allowing community `/lab/*` HTML/JS scripts to execute on the main site's origin (either via `allow-same-origin` or direct un-sandboxed top-level navigation).
- **Hostile Animations**: Shipping continuous animation assets that ignore `prefers-reduced-motion` or fail to pause on `document.visibilitychange`.

---

## 3. Constraints & Runtime Baseline

- **Repository Location**: Fresh standalone repository at `~/Desktop/Projects/<project-name>`, completely isolated from any other local projects.
- **Toolchain Baseline**:
  - Node.js >= 20.19 / 22 LTS, `pnpm` >= 9, `Turborepo`, `Changesets`
  - `TypeScript` (strict mode), `Zod`
  - `Astro 5` + `@astrojs/react` (React 19) + `@astrojs/mdx` + `Tailwind CSS v4` + `Shiki` (build-time highlighting)
- **Styling & Dependency Contract** *(User-confirmed + Builder-resolved)*:
  - **`packages/core`**: Zero runtime dependencies, zero CSS framework dependencies.
  - **`packages/react`**: Tailwind CSS utility classes (aligning with the `shadcn/ui` ecosystem) plus an optional compiled stylesheet export (`@<scope>/react/styles.css`) for non-Tailwind `npm` consumers.
  - **Per-Asset Third-Party Dependencies** *(Builder call)*: Umbrella `@<scope>/react` declares asset-specific third-party libraries (e.g., `three`, `motion`, `lucide-react`) as **optional `peerDependencies`** (`peerDependenciesMeta: { optional: true }`). This keeps zero-dependency assets like `winter-snow` genuinely zero-dep for `npm` users while `build-registry.ts` reads `meta.json` `dependencies` to auto-install them for `shadcn add` users.
- **Static Hosting & Headers**:
  - Pure static output (`apps/web/dist/`), compatible with **Cloudflare Pages** or **Vercel**.
  - `/r/*` serves `Access-Control-Allow-Origin: *` and short edge caching (`Cache-Control: public, max-age=300, s-maxage=3600`) for reliable `shadcn` CLI fetches.
- **Open-Source Compliance & Supply Chain**:
  - **MIT License** (default), `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/CODEOWNERS`, GitHub Issue & PR templates (all in English).
  - npm publishing via **npm Provenance (OIDC Trusted Publishing)**.

---

## 4. Approaches Considered & Selected

| Approach | Summary | Trade-offs | Decision |
| --- | --- | --- | --- |
| **A. Single-Repo Astro + Script** | Single Astro project with `src/registry/` and a local script generating `public/r/*.json`. | Lowest initial ceremony, great for solo creators; poor isolation for multi-contributor PRs and awkward for semver npm publishing. | Adopted its **Single Source of Truth** and **Zero-Config Discovery** patterns. |
| **B. Astro + Starlight Hybrid** | Starlight powers `/ui/*` docs; custom Astro pages power `/` and `/lab/*`. | Built-in sidebar/TOC/search; harder to unify Starlight's opinionated theme with a bespoke open-source showcase brand. | Rejected (visual rigidity). |
| **C. pnpm Workspace Monorepo (Selected)** | `packages/*` for versioned npm publishing + `registry/` for framework-neutral manifests + `apps/web` (Astro 5) for docs/lab/shadcn Registry, governed by Turborepo & Changesets. | Strong PR isolation, native `npm` + `shadcn` dual distribution, mature automated CI/release; slightly higher one-time setup cost. | **Selected as foundation, fused with Approach A's Single Source of Truth.** |

---

## 5. System Architecture & Repository Blueprint

### 5.1 Directory Structure

```text
<project-name>/
├── apps/
│   └── web/                              # Astro 5 public website + /ui + /lab + /works + /r
│       ├── public/
│       │   ├── _headers                  # Cloudflare Pages headers (/r/* CORS, /labs/* sandbox CSP)
│       │   ├── labs/                     # Community standalone HTML/JS experiments
│       │   │   └── <slug>/
│       │   │       ├── meta.json         # Validated by Zod schema
│       │   │       ├── index.html        # Self-contained offline entry
│       │   │       └── cover.svg|webp    # Static preview image (list never boots iframe)
│       │   └── r/                        # [Generated build artifact, gitignored]
│       │       ├── registry.json         # Master shadcn registry index
│       │       └── <slug>.json           # Per-asset shadcn registry item
│       ├── vercel.json                   # Equivalent CORS & sandbox CSP headers for Vercel
│       └── src/
│           ├── content/
│           │   └── works/                # Full showcase projects (Astro Content Collections)
│           ├── components/
│           │   ├── PlaygroundFrame.tsx   # Live preview + prop controls + theme/reset + install tabs
│           │   ├── CodeBlock.astro       # Build-time Shiki highlight + client copy button
│           │   └── SiteSnowOverlay.tsx   # Landing page dogfooding wrapper
│           └── pages/
│               ├── index.astro           # Public landing page (English)
│               ├── works/                # /works and /works/[slug]
│               ├── ui/                   # /ui index and /ui/[slug] (auto-discovered)
│               └── lab/                  # /lab index and /lab/[slug] (sandboxed shell + fullscreen)
├── registry/                             # Framework-neutral canonical manifests & docs
│   └── ui/
│       └── winter-snow/
│           ├── meta.json                 # Single canonical metadata (adapters, controls, deps, a11y)
│           ├── docs.mdx                  # English usage notes & architecture overview
│           └── preview.react.tsx         # Interactive preview bound to meta.json controls
├── packages/
│   ├── registry-schema/                  # Internal private package: Zod schemas & discovery helpers
│   ├── core/                             # Public npm: @<scope>/core (zero-dep pure TS engines)
│   │   ├── package.json                  # Subpath exports: "./winter-snow", sideEffects: false
│   │   └── src/
│   │       └── winter-snow/
│   │           ├── index.ts              # createWinterSnow() public API
│   │           ├── pile.ts               # 1D heightfield accumulation, smoothing & corner taper
│   │           ├── frost.ts              # Deterministic procedural crystal frost renderer
│   │           └── winter-snow.test.ts   # Unit tests
│   └── react/                            # Public npm: @<scope>/react (Tailwind-first thin wrappers)
│       ├── package.json                  # Subpath exports: "./winter-snow", "./styles.css"
│       └── src/
│           └── winter-snow/
│               └── index.tsx             # <WinterSnow /> + useWinterSnow()
├── scripts/
│   ├── validate-assets.ts                # CI gate: Zod schemas, slug uniqueness, exports, lab safety
│   └── build-registry.ts                 # Compiles packages/core + packages/react -> public/r/*.json
├── .changeset/                           # Semver changelog & release automation
├── .github/
│   ├── CODEOWNERS
│   ├── ISSUE_TEMPLATE/                   # Feature request, new asset proposal, bug report
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/
│       ├── ci.yml                        # PR verification gate
│       └── release.yml                   # Changesets Version PR & npm OIDC publish
├── turbo.json
├── pnpm-workspace.yaml
├── README.md
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
└── LICENSE
```

### 5.2 Core Mechanisms

#### A. Dual-Channel Distribution & Import Rewriting (`npm` vs `shadcn`)
1. **npm Channel**: `packages/core` and `packages/react` build ESM + `.d.ts` via `tsup` with explicit subpath exports (`@<scope>/core/winter-snow`, `@<scope>/react/winter-snow`) and `"sideEffects": false` for clean tree-shaking. `@<scope>/react` also emits an optional `@<scope>/react/styles.css` compiled CSS sheet for non-Tailwind consumers.
2. **shadcn Registry Channel**: `scripts/build-registry.ts` reads `registry/ui/<slug>/meta.json` and bundles raw source files from `packages/core/src/<slug>/` and `packages/react/src/<slug>/` into `apps/web/public/r/<slug>.json` conforming to `https://ui.shadcn.com/schema/registry-item.json`:
   - `core` files map to `lib/<scope>/<slug>/*.ts`; `react` files map to `components/<scope>/<slug>.tsx`.
   - Import paths in the emitted React source are deterministically rewritten from `@<scope>/core/<slug>` to `@/lib/<scope>/<slug>`.
   - Third-party runtime packages listed in `meta.json` are emitted into `dependencies` (empty array for `winter-snow`).
   - Result: `npx shadcn@latest add https://<domain>/r/winter-snow.json` installs **100% self-contained, editable source files** with zero black-box runtime dependency on our npm scope.

#### B. Canonical `meta.json` Contract (`packages/registry-schema`)
- **UI Asset (`registry/ui/<slug>/meta.json`)**:
  - `slug` (kebab-case, matches directory name, globally unique)
  - `title`, `description`, `category` (`effect` | `interaction` | `layout` | `utility`), `tags`
  - `status` (`experimental` | `beta` | `stable` | `deprecated`)
  - `authors` (`[{ name, github }]`)
  - `adapters`: `{ core?: string, react?: string }` (supports core-only assets with no React wrapper, React-only assets, and future adapters without changing schema)
  - `dependencies` / `registryDependencies`
  - `controls`: declarative control specs (`boolean | range | select | color`, default, label, min/max/step) powering `<PlaygroundFrame>`
  - `accessibility`: required declaration of `reducedMotion` behavior and keyboard/focus notes (enforced by CI)
- **Lab Experiment (`apps/web/public/labs/<slug>/meta.json`)**:
  - `slug`, `title`, `description`, `tags`, `authors`, `createdAt`, `entry` (`./index.html`), `cover`, optional `aspectRatio`.

#### C. Hardened `/lab/*` Sandbox Architecture *(Builder-resolved security contract)*
Because any public community contributor can submit a `/lab` PR, defense-in-depth is enforced at **three layers**:
1. **Iframe Sandbox**: `/lab/[slug]` embeds `<iframe src="/labs/<slug>/index.html" sandbox="allow-scripts" referrerpolicy="no-referrer" loading="lazy">` — **never** `allow-same-origin`.
2. **Safe "Open in New Tab / Fullscreen"**: Opening an experiment in a new tab links to `/lab/<slug>?fullscreen=1` (a minimal full-viewport shell that **still wraps the experiment in `<iframe sandbox="allow-scripts">`**), never linking directly to raw `/labs/<slug>/index.html`.
3. **HTTP Sandbox & CORS Headers**: Static hosting headers (`public/_headers` and `vercel.json`) attach to `/labs/*`:
   - `Content-Security-Policy: sandbox allow-scripts; default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'self';` — forces an opaque sandbox origin even if someone manually navigates directly to `/labs/<slug>/index.html` in the address bar, while still allowing local relative asset fetches (`./shader.glsl`).
   - `Access-Control-Allow-Origin: *` — ensures `<script type="module" src="./...">` and local relative fetches continue to work from inside the opaque sandbox origin.
4. **Offline Self-Contained Policy (Phase 1)**: `scripts/validate-assets.ts` rejects external `http://` / `https://` `<script>` or `<link>` tags inside `/labs/*` and enforces a per-lab bundle cap (default ≤ 5 MB) plus mandatory static cover image, keeping community PR security review fast and deterministic.

#### D. Flagship Asset: `winter-snow` Port & Refactoring Spec
- **Validated Reference Prototype**: Port and modularize the existing prototype at `/Users/rotic/.gemini/antigravity/scratch/snow-effect-demo/index.html` (preserving its tuned particle distribution, 1D heightfield Gaussian deposition, neighbor-relaxation smoothing, smoothstep corner-tapering, and deterministic recursive frost crystal geometry).
- **`@<scope>/core/winter-snow`**:
  - `createWinterSnow(options)` returning `{ start, stop, toggle, reset, updateOptions, destroy }`.
  - Declarative multi-target discovery via `[data-snow-pile]` (arbitrary number of cards/inputs/navbars) and `[data-snow-frost="light|medium|heavy"]`.
  - Live layout sync via `ResizeObserver`, `MutationObserver`, and passive `scroll` throttling so snow stays locked to targets during scrolling and dynamic DOM updates.
  - Theme adaptation (`auto | light | dark`: icy blue on light surfaces, crisp translucent white on dark surfaces).
  - Polite defaults: respects `prefers-reduced-motion: reduce`, auto-pauses on `document.visibilitychange`, cleans up all listeners/canvases on `destroy()`.
- **`@<scope>/react/winter-snow`**:
  - `<WinterSnow />` component (with optional Tailwind-styled `Hide snow ×` pill toggle and `localStorage` persistence) + `useWinterSnow()` hook.
  - Dogfooded live on the Astro landing page (`/`) with `data-snow-pile` on featured cards.

---

## 6. Community Open-Source Governance & CI/CD

### 6.1 Contribution Workflow
- `main` branch protection: CI required + ≥ 1 Maintainer approval.
- `.github/CODEOWNERS`: Core maintainers own `packages/registry-schema/`, `scripts/`, `.github/`, `turbo.json`, and `apps/web/src/`; individual asset/lab folders can list their community authors as co-owners.
- Adding an asset touches **only** its own `<slug>` directories (`packages/core/src/<slug>/`, `packages/react/src/<slug>/`, `registry/ui/<slug>/`), plus subpath export entries validated by CI — virtually eliminating cross-PR merge conflicts.
- `CONTRIBUTING.md` documents the 4-step contributor loop (`create folders` → `pnpm validate` → `pnpm changeset` → `open PR`).

### 6.2 CI/CD & Deploy Cadence *(Builder-resolved)*
1. **`ci.yml` (Every PR & Push to `main`)**:
   - `pnpm install --frozen-lockfile`
   - `pnpm turbo run lint typecheck test build`
   - `pnpm validate:assets` (Zod validation, slug uniqueness, `package.json` subpath exports sync check, `/lab` offline & size-cap scan)
   - `pnpm build:registry` + JSON schema validation of every emitted `public/r/*.json`
2. **Website & `/r/*.json` Deploy Cadence**:
   - **Auto-deploy on every push to `main`** via Cloudflare Pages / Vercel Git integration (plus automatic Preview URLs on every PR so reviewers can test live animations before merging).
   - This lets `/lab` PRs, docs fixes, and `/works` updates ship immediately without waiting for an npm release.
   - To prevent user confusion between channels, `/ui/[slug]` explicitly shows the `shadcn CLI` tab tracking `main` and displays the current published npm semver badge (from `packages/react/package.json`) on the `npm` tab.
3. **`release.yml` (Push to `main`)**:
   - Runs `changesets/action` to maintain an automated "Version Packages" PR aggregating semver bumps and changelogs.
   - Merging that PR publishes updated packages to npmjs.org with `--provenance` and creates GitHub Releases.

### 6.3 Asset Lifecycle
`experimental` → `beta` → `stable` → `deprecated` (retained for at least one major version with migration notes in `docs.mdx`).

---

## 7. Phased Roadmap

| Phase | Objective | Deliverables |
| --- | --- | --- |
| **Phase 1: Core Infrastructure + Flagship Asset** | End-to-end public open-source loop | Monorepo (`pnpm` + `Turborepo` + `Changesets`), `packages/registry-schema`, `validate-assets` & `build-registry` scripts, Astro 5 English site (`/`, `/works`, `/ui/*`, `/lab/*`), `winter-snow` ported from validated prototype (Core + React + Registry + landing dogfooding), 1 sandboxed `/lab` starter example, CI/Release workflows, full community governance docs. |
| **Phase 2: Scale & Quality** | Support 10–30+ community assets reliably | Pagefind zero-backend static search, Playwright smoke & a11y tests, automated bundle-size badges per asset, richer `/works` showcases, second framework adapter (e.g., `packages/vue` or Web Components). |
| **Phase 3: Ecosystem** | Mature into a broader open-source ecosystem | Optional `packages/cli` (`npx <cli> add <slug>`), i18n (`/zh/*` via Astro i18n without breaking existing English URLs), one-click StackBlitz/CodeSandbox playground export. |

---

## 8. Left to the Builder

The following implementation details are intentionally left to the implementation plan and build phase:
- Visual design system specifics (color tokens, typography pairing, spacing rhythm, card aesthetics — keeping an editorial, low-noise frame so interactive previews shine).
- Linter/formatter choice (Biome vs ESLint + Prettier).
- Unit test runner configuration (Vitest + happy-dom/jsdom) and bundler config (`tsup`).
- Exact Playwright smoke test setup deferred to Phase 2 (Phase 1 ships Vitest unit tests + `validate-assets` + full Astro/tsup build verification).
