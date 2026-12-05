import type { UiPreviewComponentProps, UiPreviewSpec } from '@solstice-ui/registry-schema';
import { type ComponentType, useEffect, useMemo, useRef, useState } from 'react';

type PreviewModule = { default: ComponentType<UiPreviewComponentProps> };

const previewLoaders = import.meta.glob<PreviewModule>(
  '../../../../registry/ui/*/preview.react.tsx',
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

function readSiteTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark') {
    return 'dark';
  }
  return 'light';
}

export interface LiveCardPreviewProps {
  slug: string;
  title: string;
  preview: UiPreviewSpec;
  coverUrl?: string;
}

export default function LiveCardPreview({ slug, title, preview, coverUrl }: LiveCardPreviewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [siteTheme, setSiteTheme] = useState<'light' | 'dark'>('light');
  const [isVisible, setIsVisible] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [PreviewComponent, setPreviewComponent] =
    useState<ComponentType<UiPreviewComponentProps> | null>(null);

  const effectiveTheme: 'light' | 'dark' =
    preview.stageTheme === 'auto' ? siteTheme : preview.stageTheme;

  const backdropStyle = useMemo(() => {
    if (!preview.backdrop) return undefined;
    return {
      background: effectiveTheme === 'dark' ? preview.backdrop.dark : preview.backdrop.light,
    };
  }, [effectiveTheme, preview.backdrop]);

  useEffect(() => {
    const syncTheme = () => setSiteTheme(readSiteTheme());
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mql.matches);
    sync();
    mql.addEventListener('change', sync);
    return () => mql.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsVisible(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHasEntered(true);
        }
      },
      { rootMargin: '120px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = hostRef.current;
    if (!node || preview.activation !== 'hover') return;
    const parentCard = node.closest('a') ?? node;
    const onEnter = () => setIsHovered(true);
    const onLeave = () => setIsHovered(false);
    parentCard.addEventListener('mouseenter', onEnter);
    parentCard.addEventListener('mouseleave', onLeave);
    parentCard.addEventListener('focusin', onEnter);
    parentCard.addEventListener('focusout', onLeave);
    return () => {
      parentCard.removeEventListener('mouseenter', onEnter);
      parentCard.removeEventListener('mouseleave', onLeave);
      parentCard.removeEventListener('focusin', onEnter);
      parentCard.removeEventListener('focusout', onLeave);
    };
  }, [preview.activation]);

  useEffect(() => {
    if (preview.mode !== 'live' || !hasEntered || PreviewComponent) return;
    const load = findPreviewLoader(slug);
    if (!load) return;

    let cancelled = false;
    load()
      .then((mod) => {
        if (!cancelled && mod?.default) {
          setPreviewComponent(() => mod.default);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [hasEntered, PreviewComponent, preview.mode, slug]);

  if (preview.mode === 'media' && coverUrl) {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-subtle)]">
        <img
          src={coverUrl}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
        />
      </div>
    );
  }

  const isActive =
    isVisible && !prefersReducedMotion && (preview.activation === 'hover' ? isHovered : true);

  return (
    <div
      ref={hostRef}
      style={backdropStyle}
      className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-subtle)]"
    >
      {prefersReducedMotion && coverUrl ? (
        <img src={coverUrl} alt={title} loading="lazy" className="h-full w-full object-cover" />
      ) : PreviewComponent ? (
        <PreviewComponent theme={effectiveTheme} active={isActive} surface="card" />
      ) : (
        <div aria-hidden="true" className="flex h-full w-full items-center justify-center p-6">
          <div className="h-28 w-4/5 max-w-[360px] rounded-2xl border border-[var(--border)]/70 bg-[var(--surface)]/75" />
        </div>
      )}

      {preview.activation === 'hover' && !isHovered && !prefersReducedMotion && (
        <span className="pointer-events-none absolute top-3 right-3 rounded-full border border-black/10 bg-white/85 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 backdrop-blur-sm dark:border-white/15 dark:bg-slate-900/75 dark:text-slate-200">
          悬停预览动效
        </span>
      )}
    </div>
  );
}
