import { ASSET_STATUS_LABELS, type BlockAssetMeta } from '@solstice-ui/registry-schema';
import { ExternalLink, Monitor, Moon, RotateCcw, Smartphone, Sun, Tablet } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import InstallBar from './InstallBar';

type ViewportMode = 'desktop' | 'tablet' | 'mobile';

const VIEWPORT_WIDTHS: Record<ViewportMode, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

function readSiteTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark') {
    return 'dark';
  }
  return 'light';
}

export interface BlockViewportFrameProps {
  meta: BlockAssetMeta;
  siteUrl: string;
}

export default function BlockViewportFrame({ meta, siteUrl }: BlockViewportFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [viewport, setViewport] = useState<ViewportMode>(meta.preview.defaultViewport);
  const [siteTheme, setSiteTheme] = useState<'light' | 'dark'>('light');
  const [themeOverride, setThemeOverride] = useState<'light' | 'dark' | null>(
    meta.preview.stageTheme === 'auto' ? null : meta.preview.stageTheme,
  );
  const [reloadNonce, setReloadNonce] = useState(0);
  const [initialIframeTheme, setInitialIframeTheme] = useState<'light' | 'dark'>(
    meta.preview.stageTheme === 'auto' ? 'light' : meta.preview.stageTheme,
  );

  const stageTheme = themeOverride ?? siteTheme;
  const previewPath = `/preview/blocks/${meta.slug}`;

  useEffect(() => {
    const sync = () => setSiteTheme(readSiteTheme());
    const initial = readSiteTheme();
    setSiteTheme(initial);
    if (meta.preview.stageTheme === 'auto') {
      setInitialIframeTheme(initial);
    }

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, [meta.preview.stageTheme]);

  const pushThemeToIframe = useCallback((theme: 'light' | 'dark') => {
    const frameWindow = iframeRef.current?.contentWindow;
    if (!frameWindow || typeof window === 'undefined') return;
    frameWindow.postMessage({ type: 'solstice-preview-theme', theme }, window.location.origin);
  }, []);

  useEffect(() => {
    pushThemeToIframe(stageTheme);
  }, [stageTheme, pushThemeToIframe]);

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        {/* 视口控制工具栏 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <span className="font-medium text-[var(--ink)]">独立隔离视口预览</span>
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px]">
              {ASSET_STATUS_LABELS[meta.status]}
            </span>
            <span className="hidden font-mono text-[11px] text-[var(--ink-muted)] sm:inline">
              {viewport === 'desktop' ? '100%' : VIEWPORT_WIDTHS[viewport]}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 桌面 / 平板 / 手机真实媒体查询断点切换 */}
            <fieldset
              aria-label="切换预览视口宽度"
              className="m-0 inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5"
            >
              {(
                [
                  { id: 'desktop', label: '桌面', Icon: Monitor },
                  { id: 'tablet', label: '平板 768px', Icon: Tablet },
                  { id: 'mobile', label: '手机 390px', Icon: Smartphone },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={viewport === id}
                  onClick={() => setViewport(id)}
                  className={[
                    'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors',
                    viewport === id
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                  ].join(' ')}
                >
                  <Icon size={13} />
                  <span className="hidden sm:inline">{label.split(' ')[0]}</span>
                </button>
              ))}
            </fieldset>

            <button
              type="button"
              onClick={() => setThemeOverride(stageTheme === 'light' ? 'dark' : 'light')}
              aria-pressed={themeOverride !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
            >
              {stageTheme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
              <span>{stageTheme === 'light' ? '深色' : '浅色'}</span>
            </button>

            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              title="重新加载预览"
              aria-label="重新加载预览"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
            >
              <RotateCcw size={13} />
            </button>

            <a
              href={`${previewPath}?theme=${stageTheme}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              <ExternalLink size={13} />
              <span>全屏打开</span>
            </a>
          </div>
        </div>

        {/* 隔离 iframe 容器 */}
        <div className="flex justify-center overflow-x-auto bg-[var(--bg)]/85 p-3 sm:p-5">
          <div
            className="w-full overflow-hidden rounded-xl border border-[var(--border)] bg-white shadow-sm transition-[max-width] duration-300 dark:bg-[#0D1520]"
            style={{ maxWidth: VIEWPORT_WIDTHS[viewport] }}
          >
            <iframe
              key={`${meta.slug}-${reloadNonce}`}
              ref={iframeRef}
              src={`${previewPath}?theme=${initialIframeTheme}`}
              title={`${meta.title} 实时预览`}
              onLoad={() => pushThemeToIframe(stageTheme)}
              className="block w-full border-0"
              style={{ height: `${meta.preview.minHeight}px` }}
            />
          </div>
        </div>
      </div>

      <InstallBar
        slug={meta.slug}
        siteUrl={siteUrl}
        shadcnOnly={true}
        helperNote="基于标准 shadcn 语义变量构建；执行命令会自动安装区块源码至 components/solstice-ui/blocks/ 并拉取依赖的 shadcn 原语与 Solstice 组件。"
      />
    </div>
  );
}
