import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { discoverLabExperiments, discoverUiAssets } from '../packages/registry-schema/src/index.ts';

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

  // 1. Validate UI assets
  const coreExports = readPackageExports(join(REPO_ROOT, 'packages/core/package.json'));
  const reactExports = readPackageExports(join(REPO_ROOT, 'packages/react/package.json'));

  const uiAssets = discoverUiAssets(REPO_ROOT);
  const uiSlugs = new Set<string>();

  for (const asset of uiAssets) {
    if (uiSlugs.has(asset.slug)) {
      errors.push(`Duplicate UI asset slug: "${asset.slug}"`);
    }
    uiSlugs.add(asset.slug);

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
  }

  // 2. Validate community Lab experiments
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
            `Lab "${lab.slug}" file "${file}" references an external network script/stylesheet, which is disallowed in Phase 1 offline sandboxes`,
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
    `✅ Validated ${uiAssets.length} UI asset(s) and ${labs.length} Lab experiment(s) with 0 errors.`,
  );
}

main();
