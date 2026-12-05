import { useCallback, useEffect, useRef, useState } from 'react';

const VIRTUAL_WIDTH = 1280;
const VIRTUAL_HEIGHT = 800;

function readSiteTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark') {
    return 'dark';
  }
  return 'light';
}

export interface BlockCardPreviewProps {
  slug: string;
  title: string;
  stageTheme?: 'auto' | 'light' | 'dark';
}

export default function BlockCardPreview({
  slug,
  title,
  stageTheme = 'auto',
}: BlockCardPreviewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [siteTheme, setSiteTheme] = useState<'light' | 'dark'>('light');
  const [initialTheme, setInitialTheme] = useState<'light' | 'dark'>(
    stageTheme === 'auto' ? 'light' : stageTheme,
  );
  const [hasEntered, setHasEntered] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [scale, setScale] = useState(0.42);

  const effectiveTheme: 'light' | 'dark' = stageTheme === 'auto' ? siteTheme : stageTheme;

  const pushTheme = useCallback((theme: 'light' | 'dark') => {
    const win = iframeRef.current?.contentWindow;
    if (!win || typeof window === 'undefined') return;
    win.postMessage({ type: 'solstice-preview-theme', theme }, window.location.origin);
  }, []);

  useEffect(() => {
    const initial = readSiteTheme();
    setSiteTheme(initial);
    if (stageTheme === 'auto') {
      setInitialTheme(initial);
    }

    const observer = new MutationObserver(() => {
      setSiteTheme(readSiteTheme());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, [stageTheme]);

  useEffect(() => {
    if (loaded) {
      pushTheme(effectiveTheme);
    }
  }, [effectiveTheme, loaded, pushTheme]);

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;

    const updateScale = () => {
      const w = node.getBoundingClientRect().width;
      if (w > 0) {
        setScale(w / VIRTUAL_WIDTH);
      }
    };
    updateScale();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateScale);
      ro.observe(node);
      return () => ro.disconnect();
    }
    return undefined;
  }, []);

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setHasEntered(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          io.disconnect();
        }
      },
      { rootMargin: '140px 0px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={hostRef}
      className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-subtle)]"
    >
      {hasEntered && (
        <iframe
          ref={iframeRef}
          src={`/preview/blocks/${slug}?theme=${initialTheme}`}
          title={`${title} 缩略预览`}
          tabIndex={-1}
          loading="lazy"
          onLoad={() => {
            setLoaded(true);
            pushTheme(effectiveTheme);
          }}
          style={{
            width: `${VIRTUAL_WIDTH}px`,
            height: `${VIRTUAL_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className={[
            'pointer-events-none block border-0 transition-opacity duration-300',
            loaded ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        />
      )}

      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-[var(--surface-subtle)] p-6"
        >
          <div className="h-full w-full rounded-xl border border-[var(--border)]/70 bg-[var(--surface)]/75" />
        </div>
      )}
    </div>
  );
}
