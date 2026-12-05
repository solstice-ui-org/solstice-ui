import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import {
  discoverUiAssets,
  type ShadcnRegistryIndex,
  type ShadcnRegistryItem,
  shadcnRegistryIndexSchema,
  shadcnRegistryItemSchema,
} from '../packages/registry-schema/src/index.ts';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const OUTPUT_DIR = join(REPO_ROOT, 'apps/web/public/r');
const HOMEPAGE = (
  process.env.PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'https://solstice-ui.dev')
).replace(/\/$/, '');

function collectSourceFiles(rootDir: string): string[] {
  if (!existsSync(rootDir)) return [];
  const results: string[] = [];

  for (const entry of readdirSync(rootDir, { withFileTypes: true })) {
    const full = join(rootDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (
      (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.test.tsx') &&
      !entry.name.endsWith('.spec.ts')
    ) {
      results.push(full);
    }
  }

  return results.sort();
}

function rewriteReactImports(source: string, slug: string): string {
  return source
    .replaceAll(`'@solstice-ui/core/${slug}'`, `'@/lib/solstice-ui/${slug}'`)
    .replaceAll(`"@solstice-ui/core/${slug}"`, `"@/lib/solstice-ui/${slug}"`);
}

function main() {
  rmSync(OUTPUT_DIR, { recursive: true, force: true });
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const uiAssets = discoverUiAssets(REPO_ROOT);
  const indexItems: ShadcnRegistryIndex['items'] = [];

  for (const asset of uiAssets) {
    const files: ShadcnRegistryItem['files'] = [];

    // 1. Bundle pure TypeScript core files into user's lib/solstice-ui/<slug>/
    if (asset.meta.adapters.core) {
      const coreSlug = asset.meta.adapters.core;
      const coreDir = join(REPO_ROOT, 'packages/core/src', coreSlug);
      const coreFiles = collectSourceFiles(coreDir);

      for (const absPath of coreFiles) {
        const rel = relative(coreDir, absPath).replaceAll('\\', '/');
        files.push({
          path: `packages/core/src/${coreSlug}/${rel}`,
          target: `lib/solstice-ui/${asset.slug}/${rel}`,
          type: 'registry:lib',
          content: readFileSync(absPath, 'utf8'),
        });
      }
    }

    // 2. Bundle React adapter files with rewritten imports into user's components/solstice-ui/
    if (asset.meta.adapters.react) {
      const reactSlug = asset.meta.adapters.react;
      const reactDir = join(REPO_ROOT, 'packages/react/src', reactSlug);
      const reactFiles = collectSourceFiles(reactDir);
      const isSingleIndex = reactFiles.length === 1 && reactFiles[0]?.endsWith('index.tsx');

      for (const absPath of reactFiles) {
        const rel = relative(reactDir, absPath).replaceAll('\\', '/');
        const raw = readFileSync(absPath, 'utf8');
        const rewritten = rewriteReactImports(raw, asset.meta.adapters.core ?? asset.slug);
        const target = isSingleIndex
          ? `components/solstice-ui/${asset.slug}.tsx`
          : `components/solstice-ui/${asset.slug}/${rel}`;

        files.push({
          path: `packages/react/src/${reactSlug}/${rel}`,
          target,
          type: 'registry:ui',
          content: rewritten,
        });
      }
    }

    const itemType = asset.meta.adapters.react ? 'registry:ui' : 'registry:lib';
    const authorLabel = asset.meta.authors
      .map((author) => `${author.name} (https://github.com/${author.github})`)
      .join(', ');

    const item: ShadcnRegistryItem = shadcnRegistryItemSchema.parse({
      $schema: 'https://ui.shadcn.com/schema/registry-item.json',
      name: asset.slug,
      type: itemType,
      title: asset.meta.title,
      description: asset.meta.description,
      author: authorLabel,
      dependencies: asset.meta.dependencies,
      registryDependencies: asset.meta.registryDependencies,
      files,
    });

    writeFileSync(join(OUTPUT_DIR, `${asset.slug}.json`), `${JSON.stringify(item, null, 2)}\n`);

    indexItems.push({
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      dependencies: item.dependencies,
      registryDependencies: item.registryDependencies,
    });
  }

  const registryIndex: ShadcnRegistryIndex = shadcnRegistryIndexSchema.parse({
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 'solstice-ui',
    homepage: HOMEPAGE,
    items: indexItems,
  });

  writeFileSync(join(OUTPUT_DIR, 'registry.json'), `${JSON.stringify(registryIndex, null, 2)}\n`);
  console.log(
    `✅ Built shadcn registry in apps/web/public/r/ (${indexItems.length} item${indexItems.length === 1 ? '' : 's'}).`,
  );
}

main();
