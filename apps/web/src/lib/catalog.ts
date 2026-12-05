import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  type AssetBundleMetrics,
  collectBlockBundleFiles,
  collectUiBundleFiles,
  type DiscoveredBlockAsset,
  type DiscoveredLabExperiment,
  type DiscoveredUiAsset,
  discoverBlockAssets,
  discoverLabExperiments,
  discoverUiAssets,
  generateLiveUsageCode,
  getRegistryMediaPublicPath,
  measureUiAssetGzipBytes,
} from '@solstice-ui/registry-schema/node';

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

export function getBlockAssets(): DiscoveredBlockAsset[] {
  return discoverBlockAssets(REPO_ROOT);
}

export function getLabExperiments(): DiscoveredLabExperiment[] {
  return discoverLabExperiments(REPO_ROOT);
}

export function getUiAssetMetrics(asset: DiscoveredUiAsset): AssetBundleMetrics {
  return measureUiAssetGzipBytes(REPO_ROOT, asset);
}

export function getAssetCoverUrl(
  kind: 'ui' | 'blocks',
  slug: string,
  relativeCover?: string,
): string | undefined {
  if (!relativeCover) return undefined;
  return getRegistryMediaPublicPath(kind, slug, relativeCover);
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

export function getUiAssetSourceTabs(asset: DiscoveredUiAsset): SourceTab[] {
  const tabs: SourceTab[] = [];
  const usagePath = join(asset.dir, 'usage.tsx');

  if (existsSync(usagePath)) {
    tabs.push({
      id: 'usage',
      label: '快速使用',
      lang: 'tsx',
      code: readFileSync(usagePath, 'utf8').trimEnd(),
    });
  } else if (asset.meta.codeGen) {
    const defaults: Record<string, unknown> = {};
    for (const control of asset.meta.controls) {
      defaults[control.key] = control.default;
    }
    tabs.push({
      id: 'usage',
      label: '快速使用',
      lang: asset.meta.adapters.react ? 'tsx' : 'ts',
      code: generateLiveUsageCode(
        asset.meta,
        defaults,
        asset.meta.adapters.react ? 'react' : 'core',
      ),
    });
  }

  const bundledFiles = collectUiBundleFiles(REPO_ROOT, asset);
  for (const file of bundledFiles) {
    tabs.push({
      id: file.tabId,
      label: file.tabLabel,
      lang: file.lang,
      code: file.content,
    });
  }

  return tabs;
}

export function getBlockAssetSourceTabs(block: DiscoveredBlockAsset): SourceTab[] {
  const bundledFiles = collectBlockBundleFiles(REPO_ROOT, block);
  return bundledFiles.map((file) => ({
    id: file.tabId,
    label: file.tabLabel,
    lang: file.lang,
    code: file.content,
  }));
}
