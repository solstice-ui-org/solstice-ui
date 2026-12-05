import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { DiscoveredUiAsset } from './discover';
import type { AssetBundleMetrics } from './index';

const RELATIVE_JS_IMPORT_RE = /(?:from|import)\s+['"](\.\.?\/[^'"]+\.js)['"]/g;

function measureEntryGraphGzipBytes(entryFile: string): number | undefined {
  if (!existsSync(entryFile)) return undefined;

  const visited = new Set<string>();
  const queue = [resolve(entryFile)];
  const chunks: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || visited.has(current) || !existsSync(current)) continue;
    visited.add(current);

    const content = readFileSync(current, 'utf8').replace(/\/\/# sourceMappingURL=.*$/gm, '');
    chunks.push(content);

    RELATIVE_JS_IMPORT_RE.lastIndex = 0;
    const baseDir = dirname(current);
    for (const match of content.matchAll(RELATIVE_JS_IMPORT_RE)) {
      const spec = match[1];
      if (!spec) continue;
      const resolved = resolve(baseDir, spec);
      if (!visited.has(resolved)) {
        queue.push(resolved);
      }
    }
  }

  if (chunks.length === 0) return undefined;
  return gzipSync(Buffer.from(chunks.join('\n'), 'utf8'), { level: 9 }).byteLength;
}

export function measureUiAssetGzipBytes(
  repoRoot: string,
  asset: DiscoveredUiAsset,
): AssetBundleMetrics {
  const metrics: AssetBundleMetrics = {};

  if (asset.meta.adapters.core) {
    const coreDist = join(repoRoot, 'packages/core/dist', asset.meta.adapters.core, 'index.js');
    const bytes = measureEntryGraphGzipBytes(coreDist);
    if (bytes !== undefined) {
      metrics.coreGzipBytes = bytes;
    }
  }

  if (asset.meta.adapters.react) {
    const reactDist = join(repoRoot, 'packages/react/dist', asset.meta.adapters.react, 'index.js');
    const bytes = measureEntryGraphGzipBytes(reactDist);
    if (bytes !== undefined) {
      metrics.reactGzipBytes = bytes;
    }
  }

  return metrics;
}
