# Contributing to Solstice UI

Thank you for contributing to Solstice UI! Every pull request is validated automatically by CI so adding a new UI primitive or creative lab experiment requires **zero edits to global routes or sidebars**.

## 3 Core Rules

1. **Core vs. Adapter Separation**: Put rendering math, physics, and browser APIs in `packages/core/src/<slug>/` with zero runtime dependencies and zero CSS framework assumptions. Keep `packages/react/src/<slug>/` thin and Tailwind-first.
2. **Zero-Config Discovery**: Never hardcode routes, navigation items, or sidebar entries. Add a valid `meta.json` in `registry/ui/<slug>/` or `apps/web/public/labs/<slug>/` and let the site discover it automatically.
3. **Accessibility & Safety**:
   - Every continuous animation asset must honor `prefers-reduced-motion: reduce` and pause on `document.visibilitychange`.
   - Every `/lab` submission must be strictly self-contained offline (no external CDN `<script>` or `<link>` URLs, ≤ 5 MB total, static cover image required).

## Adding a UI Asset

1. **Create your engine** in `packages/core/src/<slug>/index.ts` (plus unit tests) and add `"./<slug>"` to `packages/core/package.json` `exports` and `packages/core/tsup.config.ts`.
2. **Create your React adapter** in `packages/react/src/<slug>/index.tsx` importing from `@solstice-ui/core/<slug>`, and register `"./<slug>"` in `packages/react/package.json` and `packages/react/tsup.config.ts`.
3. **Add canonical metadata & docs** in `registry/ui/<slug>/`:
   - `meta.json` (validated by `@solstice-ui/registry-schema`)
   - `docs.mdx` (English architecture and usage notes)
   - `preview.react.tsx` (interactive demo wired to `meta.json` controls)
4. **Verify & record changeset**:
   ```bash
   pnpm validate
   pnpm build
   pnpm changeset
   ```
5. Open a pull request!

## Adding a Creative Lab Experiment

1. Create `apps/web/public/labs/<slug>/` containing:
   - `meta.json`
   - `index.html` (self-contained, no external CDN URLs)
   - `cover.svg` or `cover.webp`
2. Run `pnpm validate:assets && pnpm build`.
3. Open a pull request!
