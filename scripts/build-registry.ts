import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  collectBlockBundleFiles,
  collectUiBundleFiles,
  discoverBlockAssets,
  discoverUiAssets,
  expandRegistryDependencies,
  type ShadcnRegistryIndex,
  type ShadcnRegistryItem,
  shadcnRegistryIndexSchema,
  shadcnRegistryItemSchema,
} from '../packages/registry-schema/src/node.ts';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const OUTPUT_DIR = join(REPO_ROOT, 'apps/web/public/r');
const MEDIA_OUTPUT_DIR = join(REPO_ROOT, 'apps/web/public/registry-media');
const HOMEPAGE = (
  process.env.PUBLIC_SITE_URL ||
  process.env.CF_PAGES_URL ||
  'https://solstice-ui.pages.dev'
).replace(/\/$/, '');

function syncCoverMedia(kind: 'ui' | 'blocks', slug: string, assetDir: string, cover?: string) {
  if (!cover) return;
  const cleaned = cover.replace(/^\.\//, '').replace(/^\/+/, '');
  const srcPath = resolve(assetDir, cover);
  if (!existsSync(srcPath)) return;
  const destPath = join(MEDIA_OUTPUT_DIR, kind, slug, cleaned);
  mkdirSync(dirname(destPath), { recursive: true });
  copyFileSync(srcPath, destPath);
}

function main() {
  rmSync(OUTPUT_DIR, { recursive: true, force: true });
  mkdirSync(OUTPUT_DIR, { recursive: true });

  rmSync(MEDIA_OUTPUT_DIR, { recursive: true, force: true });
  mkdirSync(MEDIA_OUTPUT_DIR, { recursive: true });

  const uiAssets = discoverUiAssets(REPO_ROOT);
  const blockAssets = discoverBlockAssets(REPO_ROOT);
  const indexItems: ShadcnRegistryIndex['items'] = [];

  // 1. Build UI registry items + sync optional static covers
  for (const asset of uiAssets) {
    const bundled = collectUiBundleFiles(REPO_ROOT, asset);
    const files = bundled.map(({ path, target, type, content }) => ({
      path,
      target,
      type,
      content,
    }));

    const itemType = asset.meta.adapters.react ? 'registry:ui' : 'registry:lib';
    const authorLabel = asset.meta.authors
      .map((author) => `${author.name} (https://github.com/${author.github})`)
      .join(', ');
    const expandedRegistryDeps = expandRegistryDependencies(
      asset.meta.registryDependencies,
      HOMEPAGE,
    );

    const item: ShadcnRegistryItem = shadcnRegistryItemSchema.parse({
      $schema: 'https://ui.shadcn.com/schema/registry-item.json',
      name: asset.slug,
      type: itemType,
      title: asset.meta.title,
      description: asset.meta.description,
      author: authorLabel,
      dependencies: asset.meta.dependencies,
      registryDependencies: expandedRegistryDeps,
      files,
    });

    writeFileSync(join(OUTPUT_DIR, `${asset.slug}.json`), `${JSON.stringify(item, null, 2)}\n`);
    syncCoverMedia('ui', asset.slug, asset.dir, asset.meta.preview.cover);

    indexItems.push({
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      dependencies: item.dependencies,
      registryDependencies: item.registryDependencies,
    });
  }

  // 2. Build Block / Web Design registry items + sync covers
  for (const block of blockAssets) {
    const bundled = collectBlockBundleFiles(REPO_ROOT, block);
    const files = bundled.map(({ path, target, type, content }) => ({
      path,
      target,
      type,
      content,
    }));

    const authorLabel = block.meta.authors
      .map((author) => `${author.name} (https://github.com/${author.github})`)
      .join(', ');
    const expandedRegistryDeps = expandRegistryDependencies(
      block.meta.registryDependencies,
      HOMEPAGE,
    );

    const item: ShadcnRegistryItem = shadcnRegistryItemSchema.parse({
      $schema: 'https://ui.shadcn.com/schema/registry-item.json',
      name: block.slug,
      type: 'registry:block',
      title: block.meta.title,
      description: block.meta.description,
      author: authorLabel,
      dependencies: block.meta.dependencies,
      registryDependencies: expandedRegistryDeps,
      files,
    });

    writeFileSync(join(OUTPUT_DIR, `${block.slug}.json`), `${JSON.stringify(item, null, 2)}\n`);
    syncCoverMedia('blocks', block.slug, block.dir, block.meta.preview.cover);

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
    `✅ Built shadcn registry in apps/web/public/r/ (${uiAssets.length} UI + ${blockAssets.length} Block = ${indexItems.length} item${indexItems.length === 1 ? '' : 's'}) and synced registry media.`,
  );
}

main();
