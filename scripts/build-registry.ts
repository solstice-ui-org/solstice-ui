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
  process.env.CF_PAGES_URL ||
  'https://solstice-ui.pages.dev'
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

const SHARED_CORE_DIR = join(REPO_ROOT, 'packages/core/src/shared');

const RELATIVE_SHARED_IMPORT_RE = /(?:from|import)\s+['"](?:\.\.\/)+shared\/([^'"]+)['"]/g;
const PACKAGE_SHARED_IMPORT_RE = /(?:from|import)\s+['"]@solstice-ui\/core\/shared\/([^'"]+)['"]/g;
const RELATIVE_LOCAL_IMPORT_RE = /(?:from|import)\s+['"]\.\/([^'"]+)['"]/g;
const LEAKED_PACKAGE_IMPORT_RE = /(?:from|import)\s*(?:\(\s*)?['"]@solstice-ui\/[^'"]+['"]/;

function resolveSharedCoreFile(specifier: string, baseDir = SHARED_CORE_DIR): string | null {
  const cleaned = specifier.replace(/\.(?:[cm]?ts|tsx|[cm]?js|jsx)$/, '');
  const candidates = [
    join(baseDir, `${cleaned}.ts`),
    join(baseDir, `${cleaned}.tsx`),
    join(baseDir, cleaned, 'index.ts'),
    join(baseDir, specifier),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return relative(SHARED_CORE_DIR, candidate).replaceAll('\\', '/');
    }
  }
  return null;
}

function collectReferencedSharedFiles(sources: string[]): string[] {
  const found = new Set<string>();
  const queue: string[] = [];

  const enqueueSpecifiers = (source: string, pattern: RegExp, baseDir = SHARED_CORE_DIR) => {
    pattern.lastIndex = 0;
    for (const match of source.matchAll(pattern)) {
      const spec = match[1];
      if (!spec) continue;
      const rel = resolveSharedCoreFile(spec, baseDir);
      if (rel && !found.has(rel)) {
        found.add(rel);
        queue.push(rel);
      }
    }
  };

  for (const source of sources) {
    enqueueSpecifiers(source, RELATIVE_SHARED_IMPORT_RE);
    enqueueSpecifiers(source, PACKAGE_SHARED_IMPORT_RE);
  }

  while (queue.length > 0) {
    const rel = queue.shift();
    if (!rel) continue;
    const absPath = join(SHARED_CORE_DIR, rel);
    const content = readFileSync(absPath, 'utf8');
    const parentDir = resolve(absPath, '..');
    enqueueSpecifiers(content, RELATIVE_LOCAL_IMPORT_RE, parentDir);
    enqueueSpecifiers(content, RELATIVE_SHARED_IMPORT_RE);
    enqueueSpecifiers(content, PACKAGE_SHARED_IMPORT_RE);
  }

  return Array.from(found).sort();
}

function rewriteSolsticeImports(source: string, coreSlug: string, assetSlug: string): string {
  return source
    .replace(
      /(['"])@solstice-ui\/core\/shared\/([^'"]+)\1/g,
      (_match, quote: string, subPath: string) =>
        `${quote}@/lib/solstice-ui/shared/${subPath}${quote}`,
    )
    .replace(
      new RegExp(`(['"])@solstice-ui/core/${coreSlug}/([^'"]+)\\1`, 'g'),
      (_match, quote: string, subPath: string) =>
        `${quote}@/lib/solstice-ui/${assetSlug}/${subPath}${quote}`,
    )
    .replaceAll(`'@solstice-ui/core/${coreSlug}'`, `'@/lib/solstice-ui/${assetSlug}'`)
    .replaceAll(`"@solstice-ui/core/${coreSlug}"`, `"@/lib/solstice-ui/${assetSlug}"`)
    .replaceAll("'@solstice-ui/core'", `'@/lib/solstice-ui/${assetSlug}'`)
    .replaceAll('"@solstice-ui/core"', `"@/lib/solstice-ui/${assetSlug}"`);
}

function main() {
  rmSync(OUTPUT_DIR, { recursive: true, force: true });
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const uiAssets = discoverUiAssets(REPO_ROOT);
  const indexItems: ShadcnRegistryIndex['items'] = [];

  for (const asset of uiAssets) {
    const files: ShadcnRegistryItem['files'] = [];
    const scannedSources: string[] = [];
    const coreSlug = asset.meta.adapters.core ?? asset.slug;

    // 1. Bundle pure TypeScript core files into user's lib/solstice-ui/<slug>/
    if (asset.meta.adapters.core) {
      const coreDir = join(REPO_ROOT, 'packages/core/src', coreSlug);
      const coreFiles = collectSourceFiles(coreDir);

      for (const absPath of coreFiles) {
        const rel = relative(coreDir, absPath).replaceAll('\\', '/');
        const raw = readFileSync(absPath, 'utf8');
        scannedSources.push(raw);
        files.push({
          path: `packages/core/src/${coreSlug}/${rel}`,
          target: `lib/solstice-ui/${asset.slug}/${rel}`,
          type: 'registry:lib',
          content: rewriteSolsticeImports(raw, coreSlug, asset.slug),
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
        scannedSources.push(raw);
        const rewritten = rewriteSolsticeImports(raw, coreSlug, asset.slug);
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

    // 3. Automatically bundle referenced packages/core/src/shared/* helpers into lib/solstice-ui/shared/
    const referencedShared = collectReferencedSharedFiles(scannedSources);
    for (const sharedRel of referencedShared) {
      const sharedAbsPath = join(SHARED_CORE_DIR, sharedRel);
      files.push({
        path: `packages/core/src/shared/${sharedRel}`,
        target: `lib/solstice-ui/shared/${sharedRel}`,
        type: 'registry:lib',
        content: readFileSync(sharedAbsPath, 'utf8'),
      });
    }

    // 4. Guardrail: ensure zero leaked @solstice-ui/* imports remain in emitted registry files
    for (const file of files) {
      if (LEAKED_PACKAGE_IMPORT_RE.test(file.content)) {
        throw new Error(
          `Registry item "${asset.slug}" has a leaked @solstice-ui/* import in "${file.target}"`,
        );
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
