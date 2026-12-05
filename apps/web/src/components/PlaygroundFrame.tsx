import {
  ASSET_STATUS_LABELS,
  type AssetBundleMetrics,
  type ControlSpec,
  generateLiveUsageCode,
  resolvePresetControlValues,
  type UiAssetMeta,
} from '@solstice-ui/registry-schema';
import { Check, Code2, Copy, Maximize2, Moon, RotateCcw, Sun, X } from 'lucide-react';
import { type ComponentType, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import InstallBar from './InstallBar';

type PreviewModule = { default: ComponentType<Record<string, unknown>> };
type ReactAdapterModule = Record<string, ComponentType<Record<string, unknown>>>;

const previewLoaders = import.meta.glob<PreviewModule>(
  '../../../../registry/ui/*/preview.react.tsx',
);
const reactAdapterLoaders = import.meta.glob<ReactAdapterModule>(
  '../../../../packages/react/src/*/index.tsx',
);

function findPreviewLoader(slug: string): (() => Promise<PreviewModule>) | null {
  const suffix = `/registry/ui/${slug}/preview.react.tsx`;
  for (const [path, load] of Object.entries(previewLoaders)) {
    if (path.endsWith(suffix)) {
      return load;
    }
  }
  return null;
}

function findReactAdapterLoader(adapterSlug: string): (() => Promise<ReactAdapterModule>) | null {
  const suffix = `/packages/react/src/${adapterSlug}/index.tsx`;
  for (const [path, load] of Object.entries(reactAdapterLoaders)) {
    if (path.endsWith(suffix)) {
      return load;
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
  metrics?: AssetBundleMetrics;
}

export default function PlaygroundFrame({
  meta,
  siteUrl,
  npmVersion,
  metrics,
}: PlaygroundFrameProps) {
  const initialValues = useMemo(() => {
    const values: Record<string, unknown> = {};
    for (const control of meta.controls) {
      values[control.key] = control.default;
    }
    return values;
  }, [meta.controls]);

  const defaultThemeOverride: 'light' | 'dark' | null =
    meta.preview.stageTheme === 'auto' ? null : meta.preview.stageTheme;

  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [siteTheme, setSiteTheme] = useState<'light' | 'dark'>('light');
  const [themeOverride, setThemeOverride] = useState<'light' | 'dark' | null>(defaultThemeOverride);
  const [resetSignal, setResetSignal] = useState(0);
  const [PreviewComponent, setPreviewComponent] = useState<ComponentType<
    Record<string, unknown>
  > | null>(null);
  const [previewLoaded, setPreviewLoaded] = useState(false);

  // Live code drawer state
  const [showLiveCode, setShowLiveCode] = useState(false);
  const [codeChannel, setCodeChannel] = useState<'react' | 'core'>(
    meta.adapters.react ? 'react' : 'core',
  );
  const [copiedCode, setCopiedCode] = useState(false);

  // Full-page trial overlay state
  const [fullPageActive, setFullPageActive] = useState(false);
  const [FullPageComponent, setFullPageComponent] = useState<ComponentType<
    Record<string, unknown>
  > | null>(null);

  const stageTheme = themeOverride ?? siteTheme;
  const presetKey = meta.presetControlKey || 'preset';

  // Lazy-load only this asset's preview module
  useEffect(() => {
    setPreviewComponent(null);
    setPreviewLoaded(false);
    const loader = findPreviewLoader(meta.slug);
    if (!loader) {
      setPreviewLoaded(true);
      return;
    }

    let cancelled = false;
    loader()
      .then((mod) => {
        if (!cancelled) {
          setPreviewComponent(() => mod.default ?? null);
          setPreviewLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setPreviewLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [meta.slug]);

  // Lazy-load React component on demand when full-page trial is activated
  useEffect(() => {
    if (!fullPageActive || FullPageComponent) return;
    const adapterSlug = meta.adapters.react;
    const componentName = meta.codeGen?.componentName;
    if (!adapterSlug || !componentName) return;

    const loader = findReactAdapterLoader(adapterSlug);
    if (!loader) return;

    let cancelled = false;
    loader()
      .then((mod) => {
        if (!cancelled && mod[componentName]) {
          setFullPageComponent(() => mod[componentName] ?? null);
        }
      })
      .catch(() => {
        // Ignore load failure
      });
    return () => {
      cancelled = true;
    };
  }, [fullPageActive, FullPageComponent, meta.adapters.react, meta.codeGen?.componentName]);

  useEffect(() => {
    if (!fullPageActive) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullPageActive(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullPageActive]);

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

  const isCustomizedFromPreset = useMemo(() => {
    if (!meta.presets) return false;
    const activePreset = values[presetKey];
    if (typeof activePreset !== 'string') return false;
    const profile = meta.presets[activePreset];
    if (!profile) return false;
    return Object.entries(profile).some(([key, expected]) => values[key] !== expected);
  }, [meta.presets, presetKey, values]);

  const liveCode = useMemo(() => {
    if (!meta.codeGen) return '';
    return generateLiveUsageCode(meta, values, codeChannel);
  }, [meta, values, codeChannel]);

  const handleReset = () => {
    setValues(initialValues);
    setThemeOverride(defaultThemeOverride);
    setSiteTheme(readDocumentTheme());
    setResetSignal((n) => n + 1);
  };

  const updateValue = (key: string, next: unknown) => {
    setValues((prev) => {
      if (key === presetKey && typeof next === 'string' && meta.presets) {
        return resolvePresetControlValues(meta, prev, next);
      }
      return { ...prev, [key]: next };
    });
  };

  const handleCopyLiveCode = async () => {
    if (!liveCode) return;
    try {
      await navigator.clipboard.writeText(liveCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const canFullPageTrial = Boolean(
    meta.preview.fullPageTrial && meta.adapters.react && meta.codeGen?.componentName,
  );

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <span className="font-medium text-[var(--ink)]">实时交互预览</span>
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px]">
              {ASSET_STATUS_LABELS[meta.status]}
            </span>
            {isCustomizedFromPreset && (
              <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                已微调参数
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canFullPageTrial && (
              <button
                type="button"
                onClick={() => setFullPageActive((prev) => !prev)}
                aria-pressed={fullPageActive}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                  fullPageActive
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                ].join(' ')}
              >
                <Maximize2 size={13} />
                <span>{fullPageActive ? '退出全页试运行' : '全页试运行'}</span>
              </button>
            )}

            {meta.codeGen && (
              <button
                type="button"
                onClick={() => setShowLiveCode((prev) => !prev)}
                aria-pressed={showLiveCode}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                  showLiveCode
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                ].join(' ')}
              >
                <Code2 size={13} />
                <span>当前配置代码</span>
              </button>
            )}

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

        <div className="grid xl:grid-cols-[minmax(0,1fr)_258px]">
          <div className="flex min-h-[340px] min-w-0 flex-col [&>*]:flex-1">
            {PreviewComponent ? (
              <PreviewComponent
                {...values}
                theme={stageTheme}
                active={true}
                surface="stage"
                resetSignal={resetSignal}
              />
            ) : !previewLoaded ? (
              <div className="flex h-full min-h-[340px] items-center justify-center bg-[var(--bg)]/40 p-8 text-xs text-[var(--ink-muted)]">
                正在按需加载交互画布...
              </div>
            ) : (
              <div className="flex h-full min-h-[340px] items-center justify-center p-8 text-sm text-[var(--ink-secondary)]">
                纯 Core 核心资产，请查看下方源码与接入示例。
              </div>
            )}
          </div>

          {meta.controls.length > 0 && (
            <aside className="min-w-0 border-t border-[var(--border)] bg-[var(--bg)]/70 p-4 xl:border-t-0 xl:border-l">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--ink)]">参数调节</p>
                {meta.codeGen && (
                  <button
                    type="button"
                    onClick={handleCopyLiveCode}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                  >
                    {copiedCode ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedCode ? '已复制 JSX' : '复制当前 JSX'}</span>
                  </button>
                )}
              </div>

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

        {/* 实时随调参更新的 JSX / Core 代码面板 */}
        {showLiveCode && meta.codeGen && (
          <div className="border-t border-[var(--border)] bg-[var(--bg)]/80">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2">
              <div className="flex items-center gap-1.5">
                {meta.adapters.react && (
                  <button
                    type="button"
                    onClick={() => setCodeChannel('react')}
                    className={[
                      'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                      codeChannel === 'react'
                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                    ].join(' ')}
                  >
                    React JSX（实时同步）
                  </button>
                )}
                {meta.adapters.core && (
                  <button
                    type="button"
                    onClick={() => setCodeChannel('core')}
                    className={[
                      'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                      codeChannel === 'core'
                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                    ].join(' ')}
                  >
                    Core TS（非 React）
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleCopyLiveCode}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                {copiedCode ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedCode ? '已复制' : '复制当前代码'}</span>
              </button>
            </div>
            <pre className="max-h-[300px] overflow-auto p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
              <code>{liveCode}</code>
            </pre>
          </div>
        )}
      </div>

      <InstallBar
        slug={meta.slug}
        siteUrl={siteUrl}
        npmVersion={npmVersion}
        adapters={meta.adapters}
        metrics={metrics}
        helperNote="支持通过 shadcn CLI 拷贝自包含源码，或按需安装 @solstice-ui/react / 零依赖 @solstice-ui/core。"
      />

      {/* 全页试运行 Portal 覆盖层 */}
      {fullPageActive &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            {FullPageComponent && (
              <FullPageComponent
                {...values}
                showToggle={false}
                theme={stageTheme}
                respectReducedMotion={false}
                resetSignal={resetSignal}
              />
            )}
            <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/95 px-4 py-2 text-xs font-medium text-[var(--ink)] shadow-lg backdrop-blur-md">
              <span>正在全页试运行：{meta.title}</span>
              <button
                type="button"
                onClick={() => setFullPageActive(false)}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--ink)] px-2.5 py-1 text-[11px] text-[var(--surface)] transition-opacity hover:opacity-90"
              >
                <X size={12} />
                <span>退出 (Esc)</span>
              </button>
            </div>
          </>,
          document.body,
        )}
    </div>
  );
}
