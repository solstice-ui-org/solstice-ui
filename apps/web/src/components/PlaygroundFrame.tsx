import type { ControlSpec, UiAssetMeta } from '@solstice-ui/registry-schema';
import { Check, Copy, Moon, RotateCcw, Sun } from 'lucide-react';
import { type ComponentType, useMemo, useState } from 'react';

type PreviewModule = { default: ComponentType<Record<string, unknown>> };

const previewModules = import.meta.glob<PreviewModule>(
  '../../../../registry/ui/*/preview.react.tsx',
  { eager: true },
);

function resolvePreviewComponent(slug: string): ComponentType<Record<string, unknown>> | null {
  const suffix = `/registry/ui/${slug}/preview.react.tsx`;
  for (const [path, mod] of Object.entries(previewModules)) {
    if (path.endsWith(suffix)) {
      return mod.default;
    }
  }
  return null;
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
  const [stageTheme, setStageTheme] = useState<'light' | 'dark'>('light');
  const [resetSignal, setResetSignal] = useState(0);
  const [installChannel, setInstallChannel] = useState<'shadcn' | 'npm'>('shadcn');
  const [copied, setCopied] = useState(false);

  const installCommand =
    installChannel === 'shadcn'
      ? `npx shadcn@latest add ${siteUrl}/r/${meta.slug}.json`
      : `pnpm add @solstice-ui/react`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(installCommand);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleReset = () => {
    setValues(initialValues);
    setResetSignal((n) => n + 1);
  };

  const updateValue = (key: string, next: unknown) => {
    setValues((prev) => ({ ...prev, [key]: next }));
  };

  return (
    <div className="space-y-4">
      {/* Live stage + controls */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <span className="font-medium text-[var(--ink)]">Live preview</span>
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] capitalize">
              {meta.status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStageTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
            >
              {stageTheme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
              <span>{stageTheme === 'light' ? 'Dark stage' : 'Light stage'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_272px]">
          <div className="min-h-[340px]">
            {PreviewComponent ? (
              <PreviewComponent {...values} theme={stageTheme} resetSignal={resetSignal} />
            ) : (
              <div className="flex h-full min-h-[340px] items-center justify-center p-8 text-sm text-[var(--ink-secondary)]">
                Core-only asset. Inspect the source tabs below for integration examples.
              </div>
            )}
          </div>

          {meta.controls.length > 0 && (
            <aside className="border-t border-[var(--border)] bg-[var(--bg)]/70 p-4 lg:border-t-0 lg:border-l">
              <p className="mb-3.5 text-xs font-semibold text-[var(--ink)]">Parameters</p>
              <div className="space-y-4">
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
                    return (
                      <div key={control.key} className="space-y-1.5">
                        <span className="block text-xs text-[var(--ink-secondary)]">
                          {control.label}
                        </span>
                        <div className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1">
                          {control.options.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => updateValue(control.key, opt.value)}
                              className={[
                                'rounded-md px-2 py-1 text-xs font-medium transition-colors',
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

      {/* Dual-channel installation bar */}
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
              shadcn CLI (main)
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
              npm package (v{npmVersion})
            </button>
          </div>
          <span className="text-xs text-[var(--ink-muted)]">
            {installChannel === 'shadcn'
              ? 'Copies self-contained TypeScript & React source directly into your repo'
              : 'Installs tree-shakeable ESM package with optional styles.css'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5">
          <code className="overflow-x-auto text-xs text-[var(--ink)]">{installCommand}</code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
