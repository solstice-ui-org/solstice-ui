import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  type BlockAssetMeta,
  blockAssetMetaSchema,
  type LabMeta,
  labMetaSchema,
  type UiAssetMeta,
  uiAssetMetaSchema,
} from './index';

export interface DiscoveredUiAsset {
  slug: string;
  dir: string;
  meta: UiAssetMeta;
  hasDocs: boolean;
  hasReactPreview: boolean;
  hasUsageSnippet: boolean;
}

export interface DiscoveredBlockAsset {
  slug: string;
  dir: string;
  meta: BlockAssetMeta;
  hasDocs: boolean;
  hasReactPreview: boolean;
  fileCount: number;
}

export interface DiscoveredLabExperiment {
  slug: string;
  dir: string;
  meta: LabMeta;
}

export function getRegistryMediaPublicPath(
  kind: 'ui' | 'blocks',
  slug: string,
  relativeCover: string,
): string {
  const cleaned = relativeCover.replace(/^\.\//, '').replace(/^\/+/, '');
  return `/registry-media/${kind}/${slug}/${cleaned}`;
}

function countSourceFiles(rootDir: string): number {
  if (!existsSync(rootDir)) return 0;
  let count = 0;
  for (const entry of readdirSync(rootDir, { withFileTypes: true })) {
    const full = join(rootDir, entry.name);
    if (entry.isDirectory()) {
      count += countSourceFiles(full);
    } else if (
      (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.test.tsx') &&
      !entry.name.endsWith('.spec.ts')
    ) {
      count += 1;
    }
  }
  return count;
}

export function discoverUiAssets(repoRoot: string): DiscoveredUiAsset[] {
  const uiRoot = resolve(repoRoot, 'registry/ui');
  if (!existsSync(uiRoot)) return [];

  const entries = readdirSync(uiRoot, { withFileTypes: true }).filter((entry) =>
    entry.isDirectory(),
  );

  return entries
    .map((entry) => {
      const dir = join(uiRoot, entry.name);
      const metaPath = join(dir, 'meta.json');
      if (!existsSync(metaPath)) {
        throw new Error(`Missing meta.json in ${dir}`);
      }
      const raw = JSON.parse(readFileSync(metaPath, 'utf8'));
      const meta = uiAssetMetaSchema.parse(raw);
      if (meta.slug !== entry.name) {
        throw new Error(
          `Slug mismatch in ${metaPath}: directory "${entry.name}" !== meta.slug "${meta.slug}"`,
        );
      }

      return {
        slug: meta.slug,
        dir,
        meta,
        hasDocs: existsSync(join(dir, 'docs.mdx')),
        hasReactPreview: existsSync(join(dir, 'preview.react.tsx')),
        hasUsageSnippet: existsSync(join(dir, 'usage.tsx')),
      };
    })
    .sort((a, b) => a.meta.order - b.meta.order || a.slug.localeCompare(b.slug));
}

export function discoverBlockAssets(repoRoot: string): DiscoveredBlockAsset[] {
  const blocksRoot = resolve(repoRoot, 'registry/blocks');
  if (!existsSync(blocksRoot)) return [];

  const entries = readdirSync(blocksRoot, { withFileTypes: true }).filter((entry) =>
    entry.isDirectory(),
  );

  return entries
    .map((entry) => {
      const dir = join(blocksRoot, entry.name);
      const metaPath = join(dir, 'meta.json');
      if (!existsSync(metaPath)) {
        throw new Error(`Missing meta.json in ${dir}`);
      }
      const raw = JSON.parse(readFileSync(metaPath, 'utf8'));
      const meta = blockAssetMetaSchema.parse(raw);
      if (meta.slug !== entry.name) {
        throw new Error(
          `Slug mismatch in ${metaPath}: directory "${entry.name}" !== meta.slug "${meta.slug}"`,
        );
      }

      return {
        slug: meta.slug,
        dir,
        meta,
        hasDocs: existsSync(join(dir, 'docs.mdx')),
        hasReactPreview: existsSync(join(dir, 'preview.react.tsx')),
        fileCount: countSourceFiles(join(dir, 'files')),
      };
    })
    .sort((a, b) => a.meta.order - b.meta.order || a.slug.localeCompare(b.slug));
}

export function discoverLabExperiments(repoRoot: string): DiscoveredLabExperiment[] {
  const labsRoot = resolve(repoRoot, 'apps/web/public/labs');
  if (!existsSync(labsRoot)) return [];

  const entries = readdirSync(labsRoot, { withFileTypes: true }).filter((entry) =>
    entry.isDirectory(),
  );

  return entries
    .map((entry) => {
      const dir = join(labsRoot, entry.name);
      const metaPath = join(dir, 'meta.json');
      if (!existsSync(metaPath)) {
        throw new Error(`Missing meta.json in ${dir}`);
      }
      const raw = JSON.parse(readFileSync(metaPath, 'utf8'));
      const meta = labMetaSchema.parse(raw);
      if (meta.slug !== entry.name) {
        throw new Error(
          `Slug mismatch in ${metaPath}: directory "${entry.name}" !== meta.slug "${meta.slug}"`,
        );
      }

      return {
        slug: meta.slug,
        dir,
        meta,
      };
    })
    .sort((a, b) => a.meta.order - b.meta.order || a.slug.localeCompare(b.slug));
}
