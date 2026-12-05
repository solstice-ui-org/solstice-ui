import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import {
  type DiscoveredLabExperiment,
  type DiscoveredUiAsset,
  discoverLabExperiments,
  discoverUiAssets,
} from '@solstice-ui/registry-schema';

export interface SourceTab {
  id: string;
  label: string;
  lang: 'tsx' | 'ts' | 'bash' | 'json';
  code: string;
}

export function findRepoRoot(startDir = process.cwd()): string {
  let current = resolve(startDir);
  for (let i = 0; i < 8; i++) {
    if (existsSync(join(current, 'pnpm-workspace.yaml'))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return resolve(process.cwd(), '../..');
}

export const REPO_ROOT = findRepoRoot();
export const SITE_URL = (
  process.env.PUBLIC_SITE_URL ||
  process.env.CF_PAGES_URL ||
  'https://solstice-ui.pages.dev'
).replace(/\/$/, '');

export function getUiAssets(): DiscoveredUiAsset[] {
  return discoverUiAssets(REPO_ROOT);
}

export function getLabExperiments(): DiscoveredLabExperiment[] {
  return discoverLabExperiments(REPO_ROOT);
}

export function getPackageVersions(): { core: string; react: string } {
  const corePkg = JSON.parse(
    readFileSync(join(REPO_ROOT, 'packages/core/package.json'), 'utf8'),
  ) as { version: string };
  const reactPkg = JSON.parse(
    readFileSync(join(REPO_ROOT, 'packages/react/package.json'), 'utf8'),
  ) as { version: string };
  return {
    core: corePkg.version,
    react: reactPkg.version,
  };
}

function collectFiles(rootDir: string): string[] {
  if (!existsSync(rootDir)) return [];
  const results: string[] = [];
  for (const entry of readdirSync(rootDir, { withFileTypes: true })) {
    const full = join(rootDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (
      (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.test.tsx')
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

function buildUsageSnippet(slug: string, pascal: string): string {
  switch (slug) {
    case 'winter-snow':
      return [
        `import { ${pascal} } from '@solstice-ui/react/${slug}';`,
        '',
        'export function App() {',
        '  return (',
        '    <main>',
        `      <${pascal}`,
        '        preset="balanced"',
        "        activeWindow={{ from: '12-01', to: '01-01' }}",
        `        storageKey="solstice-${slug}"`,
        '      />',
        '      <div data-snow-pile className="rounded-2xl border p-4">',
        '        <div data-snow-frost="medium" className="relative overflow-hidden rounded-xl p-4">',
        '          原有内容保持完全可交互，下雪与结霜层不拦截任何点击事件。',
        '        </div>',
        '      </div>',
        '    </main>',
        '  );',
        '}',
      ].join('\n');
    case 'spring-petals':
      return [
        `import { ${pascal} } from '@solstice-ui/react/${slug}';`,
        '',
        'export function App() {',
        '  return (',
        '    <main>',
        `      <${pascal}`,
        '        preset="balanced"',
        "        activeWindow={{ from: '03-15', to: '04-20' }}",
        `        storageKey="solstice-${slug}"`,
        '      />',
        '      <div data-petal-rest className="rounded-2xl border p-4">',
        '        <div data-petal-glow="light" className="relative overflow-hidden rounded-xl p-4">',
        '          花瓣会沿圆角顶边短暂栖落并随微风起飞，不拦截任何点击交互。',
        '        </div>',
        '      </div>',
        '    </main>',
        '  );',
        '}',
      ].join('\n');
    case 'summer-fireflies':
      return [
        `import { ${pascal} } from '@solstice-ui/react/${slug}';`,
        '',
        'export function App() {',
        '  return (',
        '    <main>',
        `      <${pascal}`,
        '        preset="balanced"',
        "        activeWindow={{ from: '06-15', to: '08-31' }}",
        `        storageKey="solstice-${slug}"`,
        '      />',
        '      <div data-firefly-attract className="rounded-2xl border p-5">',
        '        萤火会轻柔环绕标记容器的边角，并在指针靠近时自然避让。',
        '      </div>',
        '    </main>',
        '  );',
        '}',
      ].join('\n');
    case 'autumn-leaves':
      return [
        `import { ${pascal} } from '@solstice-ui/react/${slug}';`,
        '',
        'export function App() {',
        '  return (',
        '    <main>',
        `      <${pascal}`,
        '        preset="balanced"',
        "        activeWindow={{ from: '09-22', to: '11-25' }}",
        `        storageKey="solstice-${slug}"`,
        '      />',
        '      <div data-leaf-pile className="rounded-2xl border p-5">',
        '        银杏与秋叶会沿圆角肩部切线方向自然贴合停驻，不遮挡内部内容。',
        '      </div>',
        '    </main>',
        '  );',
        '}',
      ].join('\n');
    default:
      return [
        `import { ${pascal} } from '@solstice-ui/react/${slug}';`,
        '',
        'export function App() {',
        '  return (',
        '    <main>',
        `      <${pascal} storageKey="solstice-${slug}" />`,
        '      <div data-season-surface className="rounded-2xl border p-5">',
        '        原有内容保持完全可交互，动效层不拦截任何点击事件。',
        '      </div>',
        '    </main>',
        '  );',
        '}',
      ].join('\n');
  }
}

export function getUiAssetSourceTabs(asset: DiscoveredUiAsset): SourceTab[] {
  const tabs: SourceTab[] = [];
  const slug = asset.slug;
  const coreSlug = asset.meta.adapters.core ?? slug;
  const scannedSources: string[] = [];

  if (asset.meta.adapters.react) {
    const pascal = slug
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('');
    tabs.push({
      id: 'usage',
      label: '快速使用',
      lang: 'tsx',
      code: buildUsageSnippet(slug, pascal),
    });

    const reactDir = join(REPO_ROOT, 'packages/react/src', asset.meta.adapters.react);
    for (const file of collectFiles(reactDir)) {
      const rel = relative(reactDir, file).replaceAll('\\', '/');
      const raw = readFileSync(file, 'utf8');
      scannedSources.push(raw);
      const code = rewriteSolsticeImports(raw, coreSlug, slug);
      tabs.push({
        id: `react-${rel}`,
        label: rel === 'index.tsx' ? `${slug}.tsx` : `react/${rel}`,
        lang: 'tsx',
        code,
      });
    }
  }

  if (asset.meta.adapters.core) {
    const coreDir = join(REPO_ROOT, 'packages/core/src', coreSlug);
    for (const file of collectFiles(coreDir)) {
      const rel = relative(coreDir, file).replaceAll('\\', '/');
      const raw = readFileSync(file, 'utf8');
      scannedSources.push(raw);
      tabs.push({
        id: `core-${rel}`,
        label: `core/${rel}`,
        lang: 'ts',
        code: rewriteSolsticeImports(raw, coreSlug, slug),
      });
    }
  }

  const referencedShared = collectReferencedSharedFiles(scannedSources);
  for (const sharedRel of referencedShared) {
    tabs.push({
      id: `shared-${sharedRel}`,
      label: `core/shared/${sharedRel}`,
      lang: 'ts',
      code: readFileSync(join(SHARED_CORE_DIR, sharedRel), 'utf8'),
    });
  }

  return tabs;
}
