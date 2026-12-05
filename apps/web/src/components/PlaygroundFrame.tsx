import type { ControlSpec, UiAssetMeta } from '@solstice-ui/registry-schema';
import { Check, Copy, Moon, RotateCcw, Sun } from 'lucide-react';
import { type ComponentType, useEffect, useMemo, useState } from 'react';

type PreviewModule = { default: ComponentType<Record<string, unknown>> };

const previewModules = import.meta.glob<PreviewModule>(
  '../../../../registry/ui/*/preview.react.tsx',
  { eager: true },
);

const STATUS_LABELS: Record<UiAssetMeta['status'], string> = {
  experimental: '实验性',
  beta: '测试版',
  stable: '稳定版',
  deprecated: '已废弃',
};

function resolvePreviewComponent(slug: string): ComponentType<Record<string, unknown>> | null {
  const suffix = `/registry/ui/${slug}/preview.react.tsx`;
  for (const [path, mod] of Object.entries(previewModules)) {
    if (path.endsWith(suffix)) {
      return mod.default;
    }
  }
  return null;
}

function readDocumentTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark') {
    return 'dark';
  }
  return 'light';
}

export interface PlaygroundFrameProps {
  meta: UiAssetMeta;
  siteUrl: string;
  npmVersion: string;
}

export default function PlaygroundFrame({ meta, siteUrl, npmVersion }: PlaygroundFrameProps) {
  const PreviewComponent = useMemo(() => resolvePreviewComponent(meta.slug), [meta.slug]);

  const initialValues = useMemo(() => {
    const values: Record<string, unknown> = {};
    for (const control of meta.controls) {
      values[control.key] = control.default;
    }
    return values;
  }, [meta.controls]);

  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [siteTheme, setSiteTheme] = useState<'light' | 'dark'>('light');
  const [themeOverride, setThemeOverride] = useState<'light' | 'dark' | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [installChannel, setInstallChannel] = useState<'shadcn' | 'npm'>('shadcn');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const stageTheme = themeOverride ?? siteTheme;

  useEffect(() => {
    const syncSiteTheme = () => {
      setSiteTheme(readDocumentTheme());
    };
    syncSiteTheme();

    const observer = new MutationObserver(syncSiteTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  const installCommands = useMemo(() => {
    if (installChannel === 'shadcn') {
      return [
        {
          id: 'shadcn',
          badge: null as string | null,
          command: `npx shadcn@latest add ${siteUrl}/r/${meta.slug}.json`,
        },
      ];
    }

    const cmds: Array<{ id: string; badge: string | null; command: string }> = [];
    if (meta.adapters.react) {
      cmds.push({
        id: 'npm-react',
        badge: meta.adapters.core ? 'React' : null,
        command: 'pnpm add @solstice-ui/react',
      });
    }
    if (meta.adapters.core) {
      cmds.push({
        id: 'npm-core',
        badge: meta.adapters.react ? 'Core（纯 TS）' : null,
        command: 'pnpm add @solstice-ui/core',
      });
    }
    if (cmds.length === 0) {
      cmds.push({
        id: 'npm-react',
        badge: null,
        command: 'pnpm add @solstice-ui/react',
      });
    }
    return cmds;
  }, [installChannel, meta.adapters.core, meta.adapters.react, meta.slug, siteUrl]);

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

  const handleReset = () => {
    setValues(initialValues);
    setThemeOverride(null);
    setSiteTheme(readDocumentTheme());
    setResetSignal((n) => n + 1);
  };

  const updateValue = (key: string, next: unknown) => {
    setValues((prev) => ({ ...prev, [key]: next }));
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <span className="font-medium text-[var(--ink)]">实时交互预览</span>
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px]">
              {STATUS_LABELS[meta.status]}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setThemeOverride(stageTheme === 'light' ? 'dark' : 'light')}
              aria-pressed={themeOverride !== null}
              title={
                themeOverride !== null
                  ? '已手动固定画布明暗主题，点击重置可重新跟随站点主题'
                  : '点击单独切换预览画布明暗主题'
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
            >
              {stageTheme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
              <span>{stageTheme === 'light' ? '深色画布' : '浅色画布'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
            >
              <RotateCcw size={13} />
              <span>重置</span>
            </button>
          </div>
        </div>

        <div className="grid xl:grid-cols-[minmax(0,1fr)_252px]">
          <div className="flex min-w-0 min-h-[340px] flex-col [&>*]:flex-1">
            {PreviewComponent ? (
              <PreviewComponent {...values} theme={stageTheme} resetSignal={resetSignal} />
            ) : (
              <div className="flex h-full min-h-[340px] items-center justify-center p-8 text-sm text-[var(--ink-secondary)]">
                纯 Core 核心资产，请查看下方源码与接入示例。
              </div>
            )}
          </div>

          {meta.controls.length > 0 && (
            <aside className="min-w-0 border-t border-[var(--border)] bg-[var(--bg)]/70 p-4 xl:border-t-0 xl:border-l">
              <p className="mb-3.5 text-xs font-semibold text-[var(--ink)]">参数调节</p>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                {meta.controls.map((control: ControlSpec) => {
                  const val = values[control.key];
                  if (control.type === 'range') {
                    const num = typeof val === 'number' ? val : control.default;
                    return (
                      <label key={control.key} className="block space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--ink-secondary)]">{control.label}</span>
                          <span className="font-mono text-[var(--ink)]">
                            {num}
                            {control.unit ?? ''}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={control.min}
                          max={control.max}
                          step={control.step}
                          value={num}
                          onChange={(e) => updateValue(control.key, Number(e.target.value))}
                          className="h-1.5 w-full cursor-pointer accent-[var(--accent)]"
                        />
                      </label>
                    );
                  }

                  if (control.type === 'select') {
                    const str = typeof val === 'string' ? val : control.default;
                    const useThreeCols =
                      control.options.length === 3 &&
                      control.options.every((opt) => opt.label.length <= 4);
                    return (
                      <div key={control.key} className="space-y-1.5">
                        <span className="block text-xs text-[var(--ink-secondary)]">
                          {control.label}
                        </span>
                        <div
                          className={[
                            'grid gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1',
                            useThreeCols ? 'grid-cols-3' : 'grid-cols-2',
                          ].join(' ')}
                        >
                          {control.options.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => updateValue(control.key, opt.value)}
                              className={[
                                'rounded-md px-1.5 py-1 text-xs font-medium whitespace-nowrap transition-colors',
                                str === opt.value
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                              ].join(' ')}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (control.type === 'boolean') {
                    const bool = typeof val === 'boolean' ? val : control.default;
                    return (
                      <label
                        key={control.key}
                        className="flex cursor-pointer items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-[var(--ink-secondary)]">{control.label}</span>
                        <input
                          type="checkbox"
                          checked={bool}
                          onChange={(e) => updateValue(control.key, e.target.checked)}
                          className="h-4 w-4 rounded accent-[var(--accent)]"
                        />
                      </label>
                    );
                  }

                  const color = typeof val === 'string' ? val : control.default;
                  return (
                    <label
                      key={control.key}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-[var(--ink-secondary)]">{control.label}</span>
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => updateValue(control.key, e.target.value)}
                        className="h-6 w-10 cursor-pointer rounded border border-[var(--border)] bg-transparent"
                      />
                    </label>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setInstallChannel('shadcn')}
              className={[
                'rounded-md px-2.5 py-1 font-medium transition-colors',
                installChannel === 'shadcn'
                  ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
              ].join(' ')}
            >
              shadcn CLI（同步 main）
            </button>
            <button
              type="button"
              onClick={() => setInstallChannel('npm')}
              className={[
                'rounded-md px-2.5 py-1 font-medium transition-colors',
                installChannel === 'npm'
                  ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
              ].join(' ')}
            >
              npm 包（v{npmVersion}）
            </button>
          </div>
          <span className="text-xs text-[var(--ink-muted)]">
            {installChannel === 'shadcn'
              ? '将自包含的 TypeScript 引擎与 React 源码直接拷贝进你的仓库'
              : '支持 React 组件包（@solstice-ui/react）或零依赖核心引擎（@solstice-ui/core）'}
          </span>
        </div>

        <div className="space-y-2">
          {installCommands.map((item) => {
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
      </div>
    </div>
  );
}
