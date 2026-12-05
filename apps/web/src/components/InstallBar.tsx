import {
  type AssetBundleMetrics,
  formatBytesKb,
  formatPackageAddCommand,
  formatShadcnAddCommand,
  PACKAGE_MANAGERS,
  type PackageManager,
} from '@solstice-ui/registry-schema';
import { Check, Copy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'solstice-pm';
const SYNC_EVENT = 'solstice-pm-change';

function readStoredPm(): PackageManager {
  if (typeof window === 'undefined') return 'pnpm';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY) as PackageManager | null;
    if (saved && (PACKAGE_MANAGERS as readonly string[]).includes(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'pnpm';
}

export interface InstallBarProps {
  slug: string;
  siteUrl: string;
  npmVersion?: string;
  adapters?: {
    core?: string;
    react?: string;
  };
  metrics?: AssetBundleMetrics;
  shadcnOnly?: boolean;
  helperNote?: string;
  bare?: boolean;
}

export default function InstallBar({
  slug,
  siteUrl,
  npmVersion,
  adapters,
  metrics,
  shadcnOnly = false,
  helperNote,
  bare = false,
}: InstallBarProps) {
  const [pm, setPm] = useState<PackageManager>('pnpm');
  const [channel, setChannel] = useState<'shadcn' | 'npm'>('shadcn');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setPm(readStoredPm());

    const handleSync = (event: Event) => {
      const detail = (event as CustomEvent<PackageManager>).detail;
      if (detail && (PACKAGE_MANAGERS as readonly string[]).includes(detail)) {
        setPm(detail);
      }
    };
    window.addEventListener(SYNC_EVENT, handleSync);
    return () => window.removeEventListener(SYNC_EVENT, handleSync);
  }, []);

  const selectPm = (next: PackageManager) => {
    setPm(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    window.dispatchEvent(new CustomEvent<PackageManager>(SYNC_EVENT, { detail: next }));
  };

  const registryUrl = `${siteUrl.replace(/\/$/, '')}/r/${slug}.json`;

  const commands = useMemo(() => {
    if (shadcnOnly || channel === 'shadcn') {
      return [
        {
          id: 'shadcn',
          badge: null as string | null,
          command: formatShadcnAddCommand(pm, registryUrl),
        },
      ];
    }

    const items: Array<{ id: string; badge: string | null; command: string }> = [];
    if (adapters?.react) {
      items.push({
        id: 'npm-react',
        badge: adapters.core ? 'React' : null,
        command: formatPackageAddCommand(pm, '@solstice-ui/react'),
      });
    }
    if (adapters?.core) {
      items.push({
        id: 'npm-core',
        badge: adapters.react ? 'Core（纯 TS）' : null,
        command: formatPackageAddCommand(pm, '@solstice-ui/core'),
      });
    }
    if (items.length === 0) {
      items.push({
        id: 'npm-react',
        badge: null,
        command: formatPackageAddCommand(pm, '@solstice-ui/react'),
      });
    }
    return items;
  }, [adapters?.core, adapters?.react, channel, pm, registryUrl, shadcnOnly]);

  const handleCopy = async (id: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const sizeParts: string[] = [];
  if (metrics?.coreGzipBytes) {
    sizeParts.push(`Core ${formatBytesKb(metrics.coreGzipBytes)}`);
  }
  if (metrics?.reactGzipBytes) {
    sizeParts.push(`React ${formatBytesKb(metrics.reactGzipBytes)}`);
  }

  return (
    <div
      className={bare ? '' : 'rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5'}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {!shadcnOnly ? (
            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setChannel('shadcn')}
                className={[
                  'rounded-md px-2.5 py-1 font-medium transition-colors',
                  channel === 'shadcn'
                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                ].join(' ')}
              >
                shadcn CLI（同步 main）
              </button>
              <button
                type="button"
                onClick={() => setChannel('npm')}
                className={[
                  'rounded-md px-2.5 py-1 font-medium transition-colors',
                  channel === 'npm'
                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                ].join(' ')}
              >
                npm 包{npmVersion ? `（v${npmVersion}）` : ''}
              </button>
            </div>
          ) : (
            <span className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink)]">
              shadcn CLI 整块安装
            </span>
          )}

          {sizeParts.length > 0 && (
            <span className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
              {sizeParts.join(' · ')} gzip
            </span>
          )}
        </div>

        <fieldset
          aria-label="选择包管理器"
          className="m-0 inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-[11px]"
        >
          {PACKAGE_MANAGERS.map((manager) => (
            <button
              key={manager}
              type="button"
              onClick={() => selectPm(manager)}
              aria-pressed={pm === manager}
              className={[
                'rounded-md px-2 py-0.5 font-mono font-medium transition-colors',
                pm === manager
                  ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]',
              ].join(' ')}
            >
              {manager}
            </button>
          ))}
        </fieldset>
      </div>

      <div className="space-y-2">
        {commands.map((item) => {
          const isCopied = copiedId === item.id;
          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {item.badge && (
                  <span className="shrink-0 rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                    {item.badge}
                  </span>
                )}
                <code className="overflow-x-auto whitespace-nowrap text-xs text-[var(--ink)]">
                  {item.command}
                </code>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(item.id, item.command)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
              >
                {isCopied ? <Check size={13} /> : <Copy size={13} />}
                <span>{isCopied ? '已复制' : '复制命令'}</span>
              </button>
            </div>
          );
        })}
      </div>

      {helperNote && <p className="mt-2 text-xs text-[var(--ink-muted)]">{helperNote}</p>}
    </div>
  );
}
