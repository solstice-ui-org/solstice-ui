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
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'https://solstice-ui.dev')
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

export function getUiAssetSourceTabs(asset: DiscoveredUiAsset): SourceTab[] {
  const tabs: SourceTab[] = [];
  const slug = asset.slug;

  if (asset.meta.adapters.react) {
    const pascal = slug
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('');
    tabs.push({
      id: 'usage',
      label: 'Usage',
      lang: 'tsx',
      code: [
        `import { ${pascal} } from '@solstice-ui/react/${slug}';`,
        '',
        'export function App() {',
        '  return (',
        '    <main>',
        `      <${pascal} storageKey="solstice-${slug}" />`,
        '      <div data-snow-pile className="rounded-2xl border p-4">',
        '        <div data-snow-frost="medium" className="relative overflow-hidden rounded-xl p-4">',
        '          Your content stays interactive under the overlay.',
        '        </div>',
        '      </div>',
        '    </main>',
        '  );',
        '}',
      ].join('\n'),
    });

    const reactDir = join(REPO_ROOT, 'packages/react/src', asset.meta.adapters.react);
    for (const file of collectFiles(reactDir)) {
      const rel = relative(reactDir, file).replaceAll('\\', '/');
      const code = readFileSync(file, 'utf8')
        .replaceAll(
          `'@solstice-ui/core/${asset.meta.adapters.core ?? slug}'`,
          `'@/lib/solstice-ui/${slug}'`,
        )
        .replaceAll(
          `"@solstice-ui/core/${asset.meta.adapters.core ?? slug}"`,
          `"@/lib/solstice-ui/${slug}"`,
        );
      tabs.push({
        id: `react-${rel}`,
        label: rel === 'index.tsx' ? `${slug}.tsx` : `react/${rel}`,
        lang: 'tsx',
        code,
      });
    }
  }

  if (asset.meta.adapters.core) {
    const coreDir = join(REPO_ROOT, 'packages/core/src', asset.meta.adapters.core);
    for (const file of collectFiles(coreDir)) {
      const rel = relative(coreDir, file).replaceAll('\\', '/');
      tabs.push({
        id: `core-${rel}`,
        label: `core/${rel}`,
        lang: 'ts',
        code: readFileSync(file, 'utf8'),
      });
    }
  }

  return tabs;
}
