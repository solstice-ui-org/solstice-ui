import { type FrostIntensity, parseFrostIntensity, renderFrostOverlay } from './frost';
import {
  avalancheRelax,
  borderArcDrop,
  columnCapacityFactor,
  createHeightfield,
  depositSnowAt,
  drawSnowPile,
  type PileRect,
  resampleHeightfield,
  shoulderRetention,
} from './pile';

export type { FrostIntensity } from './frost';
export {
  avalancheRelax,
  borderArcDrop,
  columnCapacityFactor,
  createHeightfield,
  depositSnowAt,
  drawSnowPile,
  edgeTaper,
  resampleHeightfield,
  shoulderRetention,
  smoothHeightfield,
} from './pile';

export type WinterSnowTheme = 'auto' | 'light' | 'dark';

export interface WinterSnowOptions {
  /** Optional bounding container. Defaults to full-viewport fixed overlay on document.body. */
  container?: HTMLElement | null;
  /** Number of active snow particles. Default: 85. */
  density?: number;
  /** Fall speed multiplier. Default: 1. */
  speed?: number;
  /** Horizontal breeze amplitude multiplier. Default: 1. */
  wind?: number;
  /** Maximum accumulated snowdrift height in pixels. Default: 9.5. */
  maxPileHeight?: number;
  /** Fallback corner inset (px) when computed border-radius is unavailable. Default: 18. */
  cornerInset?: number;
  /** Default frost overlay intensity on [data-snow-frost] targets. Default: 'medium'. */
  frostIntensity?: FrostIntensity;
  /** Seed a gentle initial snow layer on mount. Default: true. */
  seedInitialPile?: boolean;
  /** Selector for elements that accumulate snow along their top edge. Default: '[data-snow-pile]'. */
  pileSelector?: string;
  /** Selector for elements that receive procedural edge frost. Default: '[data-snow-frost]'. */
  frostSelector?: string;
  /** Visual color palette. Default: 'auto'. */
  theme?: WinterSnowTheme;
  /** Automatically disable animation when prefers-reduced-motion is active. Default: true. */
  respectReducedMotion?: boolean;
  /** Z-index for the snow canvas overlay. Default: 40. */
  zIndex?: number;
}

export interface WinterSnowController {
  start(): void;
  stop(): void;
  toggle(nextEnabled?: boolean): boolean;
  reset(): void;
  syncTargets(): void;
  updateOptions(partial: Partial<Omit<WinterSnowOptions, 'container'>>): void;
  isRunning(): boolean;
  destroy(): void;
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  freq: number;
  amp: number;
  alpha: number;
}

interface PileTarget {
  el: HTMLElement;
  rect: PileRect;
  heights: Float32Array;
  seed: number;
}

interface FrostTarget {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  seed: number;
}

const SAMPLE_STEP = 2;

function resolveTheme(mode: WinterSnowTheme, container?: HTMLElement | null): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  if (typeof document !== 'undefined') {
    const scopedTheme = container?.closest('[data-theme]')?.getAttribute('data-theme');
    if (scopedTheme === 'dark') return 'dark';
    if (scopedTheme === 'light') return 'light';
    const root = document.documentElement;
    if (root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark') {
      return 'dark';
    }
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function parseRadiusPx(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function createWinterSnow(initialOptions: WinterSnowOptions = {}): WinterSnowController {
  let options: Required<Omit<WinterSnowOptions, 'container'>> & {
    container: HTMLElement | null;
  } = {
    container: initialOptions.container ?? null,
    density: initialOptions.density ?? 85,
    speed: initialOptions.speed ?? 1,
    wind: initialOptions.wind ?? 1,
    maxPileHeight: initialOptions.maxPileHeight ?? 9.5,
    cornerInset: initialOptions.cornerInset ?? 18,
    frostIntensity: initialOptions.frostIntensity ?? 'medium',
    seedInitialPile: initialOptions.seedInitialPile ?? true,
    pileSelector: initialOptions.pileSelector ?? '[data-snow-pile]',
    frostSelector: initialOptions.frostSelector ?? '[data-snow-frost]',
    theme: initialOptions.theme ?? 'auto',
    respectReducedMotion: initialOptions.respectReducedMotion ?? true,
    zIndex: initialOptions.zIndex ?? 40,
  };

  const isScoped = Boolean(options.container);
  const host = options.container ?? (typeof document !== 'undefined' ? document.body : null);

  let destroyed = false;
  let running = false;
  let rafId: number | null = null;
  let lastTime = 0;
  let dpr = 1;
  let width = 0;
  let height = 0;
  let frostProgress = options.seedInitialPile ? 0.72 : 0.12;
  const flakes: Snowflake[] = [];
  const pileTargets = new Map<HTMLElement, PileTarget>();
  const frostTargets = new Map<HTMLElement, FrostTarget>();
  let nextPileSeed = 1337;
  let nextFrostSeed = 4219;

  const snowCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const ctx = snowCanvas?.getContext('2d') ?? null;

  if (snowCanvas && host) {
    snowCanvas.setAttribute('data-solstice-snow-canvas', 'true');
    snowCanvas.setAttribute('aria-hidden', 'true');
    Object.assign(snowCanvas.style, {
      position: isScoped ? 'absolute' : 'fixed',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: String(options.zIndex),
      transition: 'opacity 0.4s ease',
      opacity: '0',
    });
    host.appendChild(snowCanvas);
  }

  function createFlake(randomY: boolean): Snowflake {
    // Delicate, airy multi-depth snow grain sizes
    const depth = Math.random();
    const r = 0.65 + depth ** 1.35 * 1.45;
    return {
      x: Math.random() * Math.max(1, width),
      y: randomY ? Math.random() * Math.max(1, height) : -8 - Math.random() * 36,
      r,
      vy: 16 + r * 14 + Math.random() * 10,
      vx: (Math.random() - 0.5) * 7,
      phase: Math.random() * Math.PI * 2,
      freq: 0.55 + Math.random() * 1.15,
      amp: 5 + Math.random() * 11,
      alpha: 0.22 + depth * 0.56,
    };
  }

  function ensureFlakeCount(targetCount: number, randomY: boolean): void {
    const count = Math.max(0, Math.round(targetCount));
    if (flakes.length < count) {
      while (flakes.length < count) {
        flakes.push(createFlake(randomY));
      }
    } else if (flakes.length > count) {
      flakes.length = count;
    }
  }

  function getRelativeRect(el: HTMLElement): PileRect {
    const rect = el.getBoundingClientRect();
    let radiusLeft = options.cornerInset;
    let radiusRight = options.cornerInset;

    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const style = window.getComputedStyle(el);
      radiusLeft = parseRadiusPx(style.borderTopLeftRadius, 0);
      radiusRight = parseRadiusPx(style.borderTopRightRadius, 0);
    }

    if (isScoped && options.container) {
      const origin = options.container.getBoundingClientRect();
      return {
        left: rect.left - origin.left,
        top: rect.top - origin.top,
        width: rect.width,
        radiusLeft,
        radiusRight,
      };
    }
    return {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      radiusLeft,
      radiusRight,
    };
  }

  function measureBounds(): void {
    if (!snowCanvas || !ctx) return;
    dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    if (isScoped && options.container) {
      const rect = options.container.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
    } else if (typeof window !== 'undefined') {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
    }

    snowCanvas.width = Math.round(width * dpr);
    snowCanvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderAllFrost(): void {
    const resolvedTheme = resolveTheme(options.theme, options.container);
    for (const target of frostTargets.values()) {
      const rect = target.el.getBoundingClientRect();
      const intensity = parseFrostIntensity(
        target.el.getAttribute('data-snow-frost'),
        options.frostIntensity,
      );
      renderFrostOverlay(target.canvas, rect.width, rect.height, dpr, {
        intensity,
        resolvedTheme,
        seed: target.seed,
      });
      target.canvas.style.opacity = running && intensity !== 'none' ? String(frostProgress) : '0';
    }
  }

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          measureBounds();
          updateTargetRects();
          renderAllFrost();
        })
      : null;

  function updateTargetRects(): void {
    for (const entry of pileTargets.values()) {
      const rect = getRelativeRect(entry.el);
      entry.rect = rect;
      const cols = Math.max(10, Math.ceil(rect.width / SAMPLE_STEP) + 1);
      if (entry.heights.length !== cols) {
        entry.heights = resampleHeightfield(entry.heights, cols);
      }
    }
  }

  function syncTargets(): void {
    if (destroyed || typeof document === 'undefined') return;
    const scopeRoot: ParentNode = options.container ?? document;

    const pileNodes = new Set<HTMLElement>(
      Array.from(scopeRoot.querySelectorAll<HTMLElement>(options.pileSelector)),
    );
    for (const [el] of pileTargets) {
      if (!pileNodes.has(el)) {
        resizeObserver?.unobserve(el);
        pileTargets.delete(el);
      }
    }
    for (const el of pileNodes) {
      if (!pileTargets.has(el)) {
        const rect = getRelativeRect(el);
        const seed = nextPileSeed;
        nextPileSeed += 389;
        const heights = createHeightfield(
          rect.width,
          SAMPLE_STEP,
          options.maxPileHeight,
          options.seedInitialPile,
          seed,
        );
        pileTargets.set(el, { el, rect, heights, seed });
        resizeObserver?.observe(el);
      }
    }

    const frostNodes = new Set<HTMLElement>(
      Array.from(scopeRoot.querySelectorAll<HTMLElement>(options.frostSelector)),
    );
    for (const [el, target] of frostTargets) {
      if (!frostNodes.has(el)) {
        resizeObserver?.unobserve(el);
        target.canvas.remove();
        frostTargets.delete(el);
      }
    }
    for (const el of frostNodes) {
      if (!frostTargets.has(el)) {
        const canvas = document.createElement('canvas');
        canvas.setAttribute('data-solstice-frost-canvas', 'true');
        canvas.setAttribute('aria-hidden', 'true');
        Object.assign(canvas.style, {
          position: 'absolute',
          inset: '0',
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          borderRadius: 'inherit',
          zIndex: '2',
          transition: 'opacity 0.55s ease',
          opacity: '0',
        });
        el.appendChild(canvas);
        const seed = nextFrostSeed;
        nextFrostSeed += 977;
        frostTargets.set(el, { el, canvas, seed });
        resizeObserver?.observe(el);
      }
    }

    updateTargetRects();
    renderAllFrost();
  }

  let scrollScheduled = false;
  const onScroll = () => {
    if (scrollScheduled || !running) return;
    scrollScheduled = true;
    requestAnimationFrame(() => {
      scrollScheduled = false;
      updateTargetRects();
    });
  };

  const onResize = () => {
    measureBounds();
    updateTargetRects();
    renderAllFrost();
  };

  const onVisibilityChange = () => {
    if (destroyed || !running) return;
    if (document.hidden) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (rafId === null) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  const mutationObserver =
    typeof MutationObserver !== 'undefined' && host
      ? new MutationObserver((records) => {
          const hasExternalMutation = records.some((rec) => {
            const added = Array.from(rec.addedNodes);
            const removed = Array.from(rec.removedNodes);
            return [...added, ...removed].some(
              (node) =>
                node instanceof HTMLElement &&
                !node.hasAttribute('data-solstice-snow-canvas') &&
                !node.hasAttribute('data-solstice-frost-canvas'),
            );
          });
          if (hasExternalMutation) {
            syncTargets();
          }
        })
      : null;

  if (options.container) {
    resizeObserver?.observe(options.container);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', onResize, { passive: true });
    if (!isScoped) {
      window.addEventListener('scroll', onScroll, { passive: true });
    }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }
  if (host && mutationObserver) {
    mutationObserver.observe(host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-snow-pile', 'data-snow-frost', 'data-theme', 'class'],
    });
  }

  function tick(now: number): void {
    if (!running || destroyed || !ctx) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const t = now * 0.001;
    const resolvedTheme = resolveTheme(options.theme, options.container);

    ctx.clearRect(0, 0, width, height);

    if (frostProgress < 1) {
      frostProgress = Math.min(1, frostProgress + dt * 0.018 * options.speed);
      for (const target of frostTargets.values()) {
        const intensity = parseFrostIntensity(
          target.el.getAttribute('data-snow-frost'),
          options.frostIntensity,
        );
        if (intensity !== 'none') {
          target.canvas.style.opacity = String(frostProgress);
        }
      }
    }

    const flakeRgb = resolvedTheme === 'dark' ? '236, 246, 255' : '138, 190, 240';

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      if (!f) continue;

      f.y += f.vy * options.speed * dt;
      f.x += (f.vx + Math.sin(t * f.freq + f.phase) * f.amp * options.wind) * dt;

      let landed = false;
      if (options.maxPileHeight > 0) {
        for (const target of pileTargets.values()) {
          const { rect, heights, seed } = target;
          if (
            rect.width >= 16 &&
            rect.top >= -24 &&
            rect.top <= height + 24 &&
            f.x >= rect.left &&
            f.x <= rect.left + rect.width
          ) {
            const localX = f.x - rect.left;
            const retention = shoulderRetention(
              localX,
              rect.width,
              rect.radiusLeft,
              rect.radiusRight,
            );
            // Flakes hitting near-vertical rounded sides slide off naturally instead of sticking
            if (retention <= 0.05) continue;

            const arcDrop = borderArcDrop(localX, rect.width, rect.radiusLeft, rect.radiusRight);
            const col = Math.min(heights.length - 1, Math.max(0, Math.round(localX / SAMPLE_STEP)));
            const surfaceY = rect.top + arcDrop + 0.8 - (heights[col] ?? 0) * retention;

            if (f.y >= surfaceY && f.y <= rect.top + arcDrop + 12) {
              if (Math.random() <= retention) {
                depositSnowAt(heights, localX, f.r, SAMPLE_STEP, options.maxPileHeight, seed);
                flakes[i] = createFlake(false);
                landed = true;
              } else {
                // Deflect gently off the curved corner shoulder
                const dir = localX < rect.width * 0.5 ? -1 : 1;
                f.x += dir * (1.8 + f.r);
                f.vx += dir * 6;
              }
              break;
            }
          }
        }
      }
      if (landed) continue;

      if (f.y > height + 10) {
        flakes[i] = createFlake(false);
        continue;
      }
      if (f.x < -10) f.x = width + 10;
      if (f.x > width + 10) f.x = -10;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${flakeRgb}, ${f.alpha})`;
      ctx.fill();
    }

    for (const target of pileTargets.values()) {
      if (target.rect.top >= -36 && target.rect.top <= height + 36) {
        drawSnowPile(ctx, target.rect, target.heights, {
          sampleStep: SAMPLE_STEP,
          maxHeight: options.maxPileHeight,
          resolvedTheme,
          seed: target.seed,
        });
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function start(): void {
    if (destroyed || running) return;
    if (options.respectReducedMotion && prefersReducedMotion()) return;

    running = true;
    measureBounds();
    syncTargets();
    ensureFlakeCount(options.density, flakes.length === 0);

    if (snowCanvas) {
      snowCanvas.style.opacity = '1';
    }
    for (const target of frostTargets.values()) {
      const intensity = parseFrostIntensity(
        target.el.getAttribute('data-snow-frost'),
        options.frostIntensity,
      );
      target.canvas.style.opacity = intensity !== 'none' ? String(frostProgress) : '0';
    }

    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stop(): void {
    if (!running) return;
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (snowCanvas) {
      snowCanvas.style.opacity = '0';
    }
    for (const target of frostTargets.values()) {
      target.canvas.style.opacity = '0';
    }
  }

  function toggle(nextEnabled?: boolean): boolean {
    const shouldRun = nextEnabled ?? !running;
    if (shouldRun) {
      start();
    } else {
      stop();
    }
    return running;
  }

  function reset(): void {
    for (const entry of pileTargets.values()) {
      entry.heights = createHeightfield(
        entry.rect.width,
        SAMPLE_STEP,
        options.maxPileHeight,
        false,
        entry.seed,
      );
    }
    frostProgress = 0.08;
    renderAllFrost();
  }

  function updateOptions(partial: Partial<Omit<WinterSnowOptions, 'container'>>): void {
    const prevTheme = options.theme;
    const prevFrost = options.frostIntensity;
    const prevMaxPile = options.maxPileHeight;

    options = { ...options, ...partial };
    ensureFlakeCount(options.density, true);

    if (snowCanvas && partial.zIndex !== undefined) {
      snowCanvas.style.zIndex = String(options.zIndex);
    }
    if (prevMaxPile !== options.maxPileHeight) {
      for (const entry of pileTargets.values()) {
        for (let i = 0; i < entry.heights.length; i++) {
          const cap =
            options.maxPileHeight * columnCapacityFactor(i, entry.heights.length, entry.seed);
          entry.heights[i] = Math.min(cap, entry.heights[i] ?? 0);
        }
        avalancheRelax(entry.heights, 0.55, 1);
      }
    }
    if (prevTheme !== options.theme || prevFrost !== options.frostIntensity) {
      renderAllFrost();
    }
  }

  function destroy(): void {
    if (destroyed) return;
    stop();
    destroyed = true;
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    for (const target of frostTargets.values()) {
      target.canvas.remove();
    }
    frostTargets.clear();
    pileTargets.clear();
    snowCanvas?.remove();
  }

  measureBounds();
  syncTargets();

  return {
    start,
    stop,
    toggle,
    reset,
    syncTargets,
    updateOptions,
    isRunning: () => running,
    destroy,
  };
}
