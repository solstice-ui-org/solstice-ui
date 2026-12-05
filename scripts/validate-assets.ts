import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import {
  discoverBlockAssets,
  discoverLabExperiments,
  discoverUiAssets,
  scanBlockSources,
} from '../packages/registry-schema/src/node.ts';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const MAX_LAB_BYTES = 5 * 1024 * 1024; // 5 MB cap per community lab
const EXTERNAL_URL_PATTERNS = [
  /<script\b[^>]*\bsrc\s*=\s*["']https?:\/\//i,
  /<link\b[^>]*\bhref\s*=\s*["']https?:\/\//i,
  /\bfrom\s+["']https?:\/\//i,
  /\bimport\s*\(\s*["']https?:\/\//i,
];

function readPackageExports(pkgJsonPath: string): Record<string, unknown> {
  const raw = JSON.parse(readFileSync(pkgJsonPath, 'utf8'));
  return (raw.exports ?? {}) as Record<string, unknown>;
}

function getDirSizeAndFiles(dir: string): { totalBytes: number; files: string[] } {
  let totalBytes = 0;
  const files: string[] = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = getDirSizeAndFiles(full);
      totalBytes += sub.totalBytes;
      files.push(...sub.files);
    } else {
      totalBytes += statSync(full).size;
      files.push(full);
    }
  }

  return { totalBytes, files };
}

function main() {
  const errors: string[] = [];
  const globalRegistrySlugs = new Set<string>();

  // 1. Validate UI assets
  const coreExports = readPackageExports(join(REPO_ROOT, 'packages/core/package.json'));
  const reactExports = readPackageExports(join(REPO_ROOT, 'packages/react/package.json'));

  const uiAssets = discoverUiAssets(REPO_ROOT);
  const uiSlugs = new Set<string>();

  for (const asset of uiAssets) {
    if (uiSlugs.has(asset.slug) || globalRegistrySlugs.has(asset.slug)) {
      errors.push(`Duplicate registry slug: "${asset.slug}"`);
    }
    uiSlugs.add(asset.slug);
    globalRegistrySlugs.add(asset.slug);

    if (asset.meta.adapters.core) {
      const coreDir = join(REPO_ROOT, 'packages/core/src', asset.meta.adapters.core);
      const exportKey = `./${asset.meta.adapters.core}`;
      if (!existsSync(join(coreDir, 'index.ts'))) {
        errors.push(`UI asset "${asset.slug}" missing core entry: ${coreDir}/index.ts`);
      }
      if (!(exportKey in coreExports)) {
        errors.push(
          `UI asset "${asset.slug}" core adapter "${exportKey}" is missing from packages/core/package.json exports`,
        );
      }
    }

    if (asset.meta.adapters.react) {
      const reactDir = join(REPO_ROOT, 'packages/react/src', asset.meta.adapters.react);
      const exportKey = `./${asset.meta.adapters.react}`;
      if (!existsSync(join(reactDir, 'index.tsx'))) {
        errors.push(`UI asset "${asset.slug}" missing react entry: ${reactDir}/index.tsx`);
      }
      if (!(exportKey in reactExports)) {
        errors.push(
          `UI asset "${asset.slug}" react adapter "${exportKey}" is missing from packages/react/package.json exports`,
        );
      }
      if (!asset.hasReactPreview) {
        errors.push(
          `UI asset "${asset.slug}" is missing registry/ui/${asset.slug}/preview.react.tsx`,
        );
      }
    }

    // Preview contract guardrail (no pure-text cards)
    if (asset.meta.preview.mode === 'live') {
      if (!asset.hasReactPreview) {
        errors.push(
          `UI asset "${asset.slug}" declares preview.mode="live" but is missing registry/ui/${asset.slug}/preview.react.tsx`,
        );
      }
    }
    if (asset.meta.preview.cover) {
      const coverPath = resolve(asset.dir, asset.meta.preview.cover);
      if (!existsSync(coverPath)) {
        errors.push(
          `UI asset "${asset.slug}" declares preview.cover "${asset.meta.preview.cover}" but file does not exist`,
        );
      }
    }

    // Presets consistency guardrail
    if (asset.meta.presets) {
      const controlKeys = new Set(asset.meta.controls.map((c) => c.key));
      if (!controlKeys.has(asset.meta.presetControlKey)) {
        errors.push(
          `UI asset "${asset.slug}" defines presets but presetControlKey "${asset.meta.presetControlKey}" is missing from controls`,
        );
      }
      for (const [presetName, profile] of Object.entries(asset.meta.presets)) {
        for (const key of Object.keys(profile)) {
          if (!controlKeys.has(key)) {
            errors.push(
              `UI asset "${asset.slug}" preset "${presetName}" references unknown control key "${key}"`,
            );
          }
        }
      }
    }
  }

  // 2. Validate Block / Web Design assets
  const blockAssets = discoverBlockAssets(REPO_ROOT);
  const shadcnPreviewUiDir = join(REPO_ROOT, 'apps/web/src/components/ui');

  for (const block of blockAssets) {
    if (globalRegistrySlugs.has(block.slug)) {
      errors.push(`Block "${block.slug}" collides with an existing registry slug across ui/blocks`);
    }
    globalRegistrySlugs.add(block.slug);

    if (!block.hasReactPreview) {
      errors.push(
        `Block "${block.slug}" is missing registry/blocks/${block.slug}/preview.react.tsx`,
      );
    }
    if (block.fileCount === 0) {
      errors.push(
        `Block "${block.slug}" must contain at least one source file in registry/blocks/${block.slug}/files/`,
      );
    }

    if (block.meta.preview.cover) {
      const coverPath = resolve(block.dir, block.meta.preview.cover);
      if (!existsSync(coverPath)) {
        errors.push(
          `Block "${block.slug}" declares preview.cover "${block.meta.preview.cover}" but file does not exist`,
        );
      }
    }

    // Validate explicit registryDependencies solstice:<slug> refs
    for (const dep of block.meta.registryDependencies) {
      if (dep.startsWith('solstice:')) {
        const targetSlug = dep.slice('solstice:'.length);
        if (!uiSlugs.has(targetSlug)) {
          errors.push(
            `Block "${block.slug}" declares registryDependency "${dep}", but UI asset "${targetSlug}" does not exist`,
          );
        }
      }
    }

    // Scan block source files for shadcn primitives, solstice deps, forbidden private site vars, and single-source preview
    const scan = scanBlockSources(block);
    const declaredDeps = new Set(block.meta.registryDependencies);

    if (!scan.previewReferencesFiles) {
      errors.push(
        `Block "${block.slug}" preview.react.tsx must directly import its component from ./files/ to prevent preview/source drift`,
      );
    }

    for (const siteVar of scan.forbiddenSiteVars) {
      errors.push(
        `Block "${block.slug}" files/ uses Solstice-private CSS variable "${siteVar}"; use standard shadcn semantic tokens or Tailwind utilities instead`,
      );
    }

    for (const primitive of scan.shadcnPrimitives) {
      if (!declaredDeps.has(primitive)) {
        errors.push(
          `Block "${block.slug}" imports "@/components/ui/${primitive}" without declaring "${primitive}" in registryDependencies`,
        );
      }
      const localPrimitivePath = join(shadcnPreviewUiDir, `${primitive}.tsx`);
      if (!existsSync(localPrimitivePath)) {
        errors.push(
          `Block "${block.slug}" imports "@/components/ui/${primitive}", but local preview mirror "${localPrimitivePath}" is missing`,
        );
      }
    }

    for (const solsticeSlug of scan.solsticeReactDeps) {
      const expectedDep = `solstice:${solsticeSlug}`;
      if (!declaredDeps.has(expectedDep)) {
        errors.push(
          `Block "${block.slug}" imports "@solstice-ui/react/${solsticeSlug}" without declaring "${expectedDep}" in registryDependencies`,
        );
      }
    }
  }

  // 3. Validate community Lab experiments
  const labs = discoverLabExperiments(REPO_ROOT);
  const labSlugs = new Set<string>();

  for (const lab of labs) {
    if (labSlugs.has(lab.slug)) {
      errors.push(`Duplicate Lab slug: "${lab.slug}"`);
    }
    labSlugs.add(lab.slug);

    const entryPath = resolve(lab.dir, lab.meta.entry);
    const coverPath = resolve(lab.dir, lab.meta.cover);
    if (!existsSync(entryPath)) {
      errors.push(`Lab "${lab.slug}" missing entry file: ${lab.meta.entry}`);
    }
    if (!existsSync(coverPath)) {
      errors.push(`Lab "${lab.slug}" missing cover file: ${lab.meta.cover}`);
    }

    const { totalBytes, files } = getDirSizeAndFiles(lab.dir);
    if (totalBytes > MAX_LAB_BYTES) {
      errors.push(
        `Lab "${lab.slug}" exceeds 5 MB limit (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`,
      );
    }

    for (const file of files) {
      const ext = extname(file).toLowerCase();
      if (!['.html', '.htm', '.js', '.mjs', '.css'].includes(ext)) continue;
      const content = readFileSync(file, 'utf8');
      for (const pattern of EXTERNAL_URL_PATTERNS) {
        if (pattern.test(content)) {
          errors.push(
            `Lab "${lab.slug}" file "${file}" references an external network script/stylesheet, which is disallowed in offline sandboxes`,
          );
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error('❌ Asset validation failed:\n');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `✅ Validated ${uiAssets.length} UI asset(s), ${blockAssets.length} Block design(s), and ${labs.length} Lab experiment(s) with 0 errors.`,
  );
}

main();
