import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import type { DiscoveredBlockAsset, DiscoveredUiAsset } from './discover';
import type { ShadcnRegistryFile } from './index';

const RELATIVE_SHARED_IMPORT_RE = /(?:from|import)\s+['"](?:\.\.\/)+shared\/([^'"]+)['"]/g;
const PACKAGE_SHARED_IMPORT_RE = /(?:from|import)\s+['"]@solstice-ui\/core\/shared\/([^'"]+)['"]/g;
const RELATIVE_LOCAL_IMPORT_RE = /(?:from|import)\s+['"]\.\/([^'"]+)['"]/g;
const LEAKED_PACKAGE_IMPORT_RE = /(?:from|import)\s*(?:\(\s*)?['"]@solstice-ui\/[^'"]+['"]/;

const SHADCN_UI_IMPORT_RE = /(?:from|import)\s+['"]@\/components\/ui\/([^/'"]+)['"]/g;
const SOLSTICE_REACT_IMPORT_RE = /(?:from|import)\s+['"]@solstice-ui\/react\/([^/'"]+)['"]/g;
const PREVIEW_FILES_IMPORT_RE = /(?:from|import)\s+['"]\.\/files(?:\/[^'"]*)?['"]/;

const FORBIDDEN_SITE_VARS = [
  'var(--bg)',
  'var(--surface)',
  'var(--surface-subtle)',
  'var(--ink)',
  'var(--ink-secondary)',
  'var(--ink-muted)',
  'var(--accent-soft)',
] as const;

export function collectSourceFiles(rootDir: string): string[] {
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

function resolveSharedCoreFile(
  sharedCoreDir: string,
  specifier: string,
  baseDir = sharedCoreDir,
): string | null {
  const cleaned = specifier.replace(/\.(?:[cm]?ts|tsx|[cm]?js|jsx)$/, '');
  const candidates = [
    join(baseDir, `${cleaned}.ts`),
    join(baseDir, `${cleaned}.tsx`),
    join(baseDir, cleaned, 'index.ts'),
    join(baseDir, specifier),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return relative(sharedCoreDir, candidate).replaceAll('\\', '/');
    }
  }
  return null;
}

export function collectReferencedSharedFiles(repoRoot: string, sources: string[]): string[] {
  const sharedCoreDir = join(repoRoot, 'packages/core/src/shared');
  if (!existsSync(sharedCoreDir)) return [];

  const found = new Set<string>();
  const queue: string[] = [];

  const enqueueSpecifiers = (source: string, pattern: RegExp, baseDir = sharedCoreDir) => {
    pattern.lastIndex = 0;
    for (const match of source.matchAll(pattern)) {
      const spec = match[1];
      if (!spec) continue;
      const rel = resolveSharedCoreFile(sharedCoreDir, spec, baseDir);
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
    const absPath = join(sharedCoreDir, rel);
    const content = readFileSync(absPath, 'utf8');
    const parentDir = resolve(absPath, '..');
    enqueueSpecifiers(content, RELATIVE_LOCAL_IMPORT_RE, parentDir);
    enqueueSpecifiers(content, RELATIVE_SHARED_IMPORT_RE);
    enqueueSpecifiers(content, PACKAGE_SHARED_IMPORT_RE);
  }

  return Array.from(found).sort();
}

export function rewriteUiSolsticeImports(
  source: string,
  coreSlug: string,
  assetSlug: string,
): string {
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

export function rewriteBlockSolsticeImports(source: string): string {
  return source
    .replace(
      /(['"])@solstice-ui\/react\/([^'"]+)\1/g,
      (_match, quote: string, subPath: string) =>
        `${quote}@/components/solstice-ui/${subPath}${quote}`,
    )
    .replace(
      /(['"])@solstice-ui\/core\/shared\/([^'"]+)\1/g,
      (_match, quote: string, subPath: string) =>
        `${quote}@/lib/solstice-ui/shared/${subPath}${quote}`,
    )
    .replace(
      /(['"])@solstice-ui\/core\/([^'"]+)\1/g,
      (_match, quote: string, subPath: string) => `${quote}@/lib/solstice-ui/${subPath}${quote}`,
    );
}

export function expandRegistryDependencies(dependencies: string[], homepage: string): string[] {
  const cleanHomepage = homepage.replace(/\/$/, '');
  return dependencies.map((dep) => {
    if (dep.startsWith('solstice:')) {
      const slug = dep.slice('solstice:'.length);
      return `${cleanHomepage}/r/${slug}.json`;
    }
    return dep;
  });
}

export interface BundledUiFile extends ShadcnRegistryFile {
  tabId: string;
  tabLabel: string;
  lang: 'ts' | 'tsx';
}

export function collectUiBundleFiles(repoRoot: string, asset: DiscoveredUiAsset): BundledUiFile[] {
  const files: BundledUiFile[] = [];
  const scannedSources: string[] = [];
  const coreSlug = asset.meta.adapters.core ?? asset.slug;

  if (asset.meta.adapters.react) {
    const reactSlug = asset.meta.adapters.react;
    const reactDir = join(repoRoot, 'packages/react/src', reactSlug);
    const reactFiles = collectSourceFiles(reactDir);
    const isSingleIndex = reactFiles.length === 1 && reactFiles[0]?.endsWith('index.tsx');

    for (const absPath of reactFiles) {
      const rel = relative(reactDir, absPath).replaceAll('\\', '/');
      const raw = readFileSync(absPath, 'utf8');
      scannedSources.push(raw);
      const rewritten = rewriteUiSolsticeImports(raw, coreSlug, asset.slug);
      const target = isSingleIndex
        ? `components/solstice-ui/${asset.slug}.tsx`
        : `components/solstice-ui/${asset.slug}/${rel}`;

      files.push({
        path: `packages/react/src/${reactSlug}/${rel}`,
        target,
        type: 'registry:ui',
        content: rewritten,
        tabId: `react-${rel}`,
        tabLabel: rel === 'index.tsx' ? `${asset.slug}.tsx` : `react/${rel}`,
        lang: rel.endsWith('.tsx') ? 'tsx' : 'ts',
      });
    }
  }

  if (asset.meta.adapters.core) {
    const coreDir = join(repoRoot, 'packages/core/src', coreSlug);
    const coreFiles = collectSourceFiles(coreDir);

    for (const absPath of coreFiles) {
      const rel = relative(coreDir, absPath).replaceAll('\\', '/');
      const raw = readFileSync(absPath, 'utf8');
      scannedSources.push(raw);

      files.push({
        path: `packages/core/src/${coreSlug}/${rel}`,
        target: `lib/solstice-ui/${asset.slug}/${rel}`,
        type: 'registry:lib',
        content: rewriteUiSolsticeImports(raw, coreSlug, asset.slug),
        tabId: `core-${rel}`,
        tabLabel: `core/${rel}`,
        lang: rel.endsWith('.tsx') ? 'tsx' : 'ts',
      });
    }
  }

  const sharedCoreDir = join(repoRoot, 'packages/core/src/shared');
  const referencedShared = collectReferencedSharedFiles(repoRoot, scannedSources);
  for (const sharedRel of referencedShared) {
    const sharedAbsPath = join(sharedCoreDir, sharedRel);
    files.push({
      path: `packages/core/src/shared/${sharedRel}`,
      target: `lib/solstice-ui/shared/${sharedRel}`,
      type: 'registry:lib',
      content: readFileSync(sharedAbsPath, 'utf8'),
      tabId: `shared-${sharedRel}`,
      tabLabel: `core/shared/${sharedRel}`,
      lang: sharedRel.endsWith('.tsx') ? 'tsx' : 'ts',
    });
  }

  for (const file of files) {
    if (LEAKED_PACKAGE_IMPORT_RE.test(file.content)) {
      throw new Error(
        `Registry UI item "${asset.slug}" has a leaked @solstice-ui/* import in "${file.target}"`,
      );
    }
  }

  return files;
}

export interface BundledBlockFile extends ShadcnRegistryFile {
  tabId: string;
  tabLabel: string;
  lang: 'ts' | 'tsx';
}

function inferBlockFileType(rel: string): ShadcnRegistryFile['type'] {
  if (rel.startsWith('lib/')) return 'registry:lib';
  if (rel.startsWith('hooks/')) return 'registry:hook';
  return 'registry:component';
}

export function collectBlockBundleFiles(
  _repoRoot: string,
  block: DiscoveredBlockAsset,
): BundledBlockFile[] {
  const filesDir = join(block.dir, 'files');
  const sourceFiles = collectSourceFiles(filesDir);
  const isSingleFile = sourceFiles.length === 1;

  const bundled: BundledBlockFile[] = sourceFiles.map((absPath) => {
    const rel = relative(filesDir, absPath).replaceAll('\\', '/');
    const raw = readFileSync(absPath, 'utf8');
    const rewritten = rewriteBlockSolsticeImports(raw);
    const target = isSingleFile
      ? `components/solstice-ui/blocks/${block.slug}.tsx`
      : `components/solstice-ui/blocks/${block.slug}/${rel}`;

    return {
      path: `registry/blocks/${block.slug}/files/${rel}`,
      target,
      type: inferBlockFileType(rel),
      content: rewritten,
      tabId: `block-${rel}`,
      tabLabel: isSingleFile ? `${block.slug}.tsx` : rel,
      lang: rel.endsWith('.tsx') ? 'tsx' : 'ts',
    };
  });

  for (const file of bundled) {
    if (LEAKED_PACKAGE_IMPORT_RE.test(file.content)) {
      throw new Error(
        `Registry block "${block.slug}" has a leaked @solstice-ui/* import in "${file.target}"`,
      );
    }
  }

  return bundled;
}

export interface BlockSourceScanResult {
  shadcnPrimitives: string[];
  solsticeReactDeps: string[];
  forbiddenSiteVars: string[];
  previewReferencesFiles: boolean;
}

export function scanBlockSources(block: DiscoveredBlockAsset): BlockSourceScanResult {
  const filesDir = join(block.dir, 'files');
  const sourceFiles = collectSourceFiles(filesDir);
  const shadcnPrimitives = new Set<string>();
  const solsticeReactDeps = new Set<string>();
  const forbiddenSiteVars = new Set<string>();

  for (const absPath of sourceFiles) {
    const content = readFileSync(absPath, 'utf8');

    SHADCN_UI_IMPORT_RE.lastIndex = 0;
    for (const match of content.matchAll(SHADCN_UI_IMPORT_RE)) {
      if (match[1]) shadcnPrimitives.add(match[1]);
    }

    SOLSTICE_REACT_IMPORT_RE.lastIndex = 0;
    for (const match of content.matchAll(SOLSTICE_REACT_IMPORT_RE)) {
      if (match[1]) solsticeReactDeps.add(match[1]);
    }

    for (const siteVar of FORBIDDEN_SITE_VARS) {
      if (content.includes(siteVar)) {
        forbiddenSiteVars.add(siteVar);
      }
    }
  }

  const previewPath = join(block.dir, 'preview.react.tsx');
  const previewReferencesFiles = existsSync(previewPath)
    ? PREVIEW_FILES_IMPORT_RE.test(readFileSync(previewPath, 'utf8'))
    : false;

  return {
    shadcnPrimitives: Array.from(shadcnPrimitives).sort(),
    solsticeReactDeps: Array.from(solsticeReactDeps).sort(),
    forbiddenSiteVars: Array.from(forbiddenSiteVars).sort(),
    previewReferencesFiles,
  };
}
