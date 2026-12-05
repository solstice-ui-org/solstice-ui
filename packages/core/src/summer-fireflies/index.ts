import {
  isWithinDateWindow,
  type SeasonalDateWindow,
  type SeasonalPreset,
} from '../shared/seasonal';
import {
  type AttractRect,
  computeFireflyGlow,
  createFireflyParticle,
  drawFirefly,
  type FireflyParticle,
  type PointerState,
  resolveFireflyConfig,
  stepFireflyMotion,
} from './firefly';

export {
  isWithinDateWindow,
  readStoredBoolean,
  type SeasonalDateWindow,
  type SeasonalPreset,
  subscribeStoredBoolean,
  writeStoredBoolean,
} from '../shared/seasonal';
export {
  type AttractRect,
  type AttractZone,
  computeAttractAnchor,
  computeFireflyGlow,
  computePointerRepulsion,
  createFireflyParticle,
  type DrawFireflyOptions,
  drawFirefly,
  FIREFLY_PRESETS,
  type FireflyParticle,
  type FireflyPresetProfile,
  type FireflyTrailPoint,
  type PointerState,
  type RepulsionVector,
  type ResolvedFireflyConfig,
  resolveFireflyConfig,
  resolveFireflyPreset,
  type StepMotionOptions,
  stepFireflyMotion,
} from './firefly';

export type SummerFirefliesTheme = 'auto' | 'light' | 'dark';

export interface SummerFirefliesOptions {
  /** Optional bounding container. Defaults to full-viewport fixed overlay on document.body. */
  container?: HTMLElement | null;
  /** Atmosphere intensity preset. Default: 'balanced'. */
  preset?: SeasonalPreset;
  /** Optional seasonal MM-DD date window; stays inactive outside the window. */
  activeWindow?: SeasonalDateWindow | null;
  /** Number of active fireflies. Overrides preset default when set. */
  density?: number;
  /** Drift speed multiplier. Overrides preset default when set. */
  speed?: number;
  /** Base bioluminescence halo radius in px. Overrides preset default when set. */
  glowRadius?: number;
  /** Enable passive pointer-parting repulsion when the cursor passes nearby. Default: true. */
  interactive?: boolean;
  /** Selector for elements whose top edge & corners attract hovering fireflies. */
  attractSelector?: string;
  /** Visual color palette. Default: 'auto'. */
  theme?: SummerFirefliesTheme;
  /** Automatically disable animation when prefers-reduced-motion is active. Default: true. */
  respectReducedMotion?: boolean;
  /** Z-index for the fireflies canvas overlay. Default: 40. */
  zIndex?: number;
}

export interface SummerFirefliesController {
  start(): void;
  stop(): void;
  toggle(nextEnabled?: boolean): boolean;
  reset(): void;
  syncTargets(): void;
  updateOptions(partial: Partial<Omit<SummerFirefliesOptions, 'container'>>): void;
  isRunning(): boolean;
  destroy(): void;
}

interface AttractTarget {
  el: HTMLElement;
  rect: AttractRect;
}

interface InternalOptions {
  container: HTMLElement | null;
  preset: SeasonalPreset;
  activeWindow: SeasonalDateWindow | null;
  density: number | undefined;
  speed: number | undefined;
  glowRadius: number | undefined;
  interactive: boolean;
  attractSelector: string;
  theme: SummerFirefliesTheme;
  respectReducedMotion: boolean;
  zIndex: number;
}

const DEFAULT_ATTRACT_SELECTOR = '[data-firefly-attract], [data-season-surface]';
const POINTER_IDLE_MS = 1800;

function resolveTheme(
  mode: SummerFirefliesTheme,
  container?: HTMLElement | null,
): 'light' | 'dark' {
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

export function createSummerFireflies(
  initialOptions: SummerFirefliesOptions = {},
): SummerFirefliesController {
  const options: InternalOptions = {
    container: initialOptions.container ?? null,
    preset: initialOptions.preset ?? 'balanced',
    activeWindow: initialOptions.activeWindow ?? null,
    density: initialOptions.density,
    speed: initialOptions.speed,
    glowRadius: initialOptions.glowRadius,
    interactive: initialOptions.interactive ?? true,
    attractSelector: initialOptions.attractSelector ?? DEFAULT_ATTRACT_SELECTOR,
    theme: initialOptions.theme ?? 'auto',
    respectReducedMotion: initialOptions.respectReducedMotion ?? true,
    zIndex: initialOptions.zIndex ?? 40,
  };

  let resolved = resolveFireflyConfig(options);

  const isScoped = Boolean(options.container);
  const host = options.container ?? (typeof document !== 'undefined' ? document.body : null);

  let destroyed = false;
  let running = false;
  let rafId: number | null = null;
  let lastTime = 0;
  let dpr = 1;
  let width = 0;
  let height = 0;

  const fireflies: FireflyParticle[] = [];
  const attractTargets = new Map<HTMLElement, AttractTarget>();
  let targetRectList: AttractRect[] = [];

  const pointer: PointerState = { active: false, x: 0, y: 0 };
  let lastPointerMoveAt = 0;

  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const ctx = canvas?.getContext('2d') ?? null;

  if (canvas && host) {
    canvas.setAttribute('data-solstice-fireflies-canvas', 'true');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: isScoped ? 'absolute' : 'fixed',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: String(options.zIndex),
      transition: 'opacity 0.45s ease',
      opacity: '0',
    });
    host.appendChild(canvas);
  }

  function getRelativeRect(el: HTMLElement): AttractRect {
    const rect = el.getBoundingClientRect();
    let radiusLeft = 16;
    let radiusRight = 16;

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
        height: rect.height,
        radiusLeft,
        radiusRight,
      };
    }

    return {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      radiusLeft,
      radiusRight,
    };
  }

  function measureBounds(): void {
    if (!canvas || !ctx) return;
    dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    if (isScoped && options.container) {
      const rect = options.container.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
    } else if (typeof window !== 'undefined') {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
    }

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rebuildTargetRectList(): void {
    targetRectList = [];
    for (const entry of attractTargets.values()) {
      entry.rect = getRelativeRect(entry.el);
      targetRectList.push(entry.rect);
    }
  }

  function rebalanceTargetAssignments(): void {
    const targetCount = targetRectList.length;
    if (targetCount === 0) {
      for (const f of fireflies) {
        f.targetIndex = -1;
      }
      return;
    }

    const desiredAttracted = Math.round(fireflies.length * resolved.attractRatio);
    let currentAttracted = 0;

    for (const f of fireflies) {
      if (f.targetIndex >= targetCount) {
        f.targetIndex = f.targetIndex % targetCount;
      }
      if (f.targetIndex >= 0) {
        currentAttracted++;
      }
    }

    for (let i = 0; i < fireflies.length && currentAttracted < desiredAttracted; i++) {
      const f = fireflies[i];
      if (!f || f.targetIndex >= 0) continue;
      f.targetIndex = i % targetCount;
      currentAttracted++;
    }

    for (let i = fireflies.length - 1; i >= 0 && currentAttracted > desiredAttracted; i--) {
      const f = fireflies[i];
      if (!f || f.targetIndex < 0) continue;
      f.targetIndex = -1;
      currentAttracted--;
    }
  }

  function ensureFireflyCount(targetCount: number): void {
    const count = Math.max(0, Math.round(targetCount));
    if (fireflies.length < count) {
      while (fireflies.length < count) {
        fireflies.push(createFireflyParticle(width, height, targetRectList, resolved.attractRatio));
      }
    } else if (fireflies.length > count) {
      fireflies.length = count;
    }
    rebalanceTargetAssignments();
  }

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          measureBounds();
          rebuildTargetRectList();
        })
      : null;

  function syncTargets(): void {
    if (destroyed || typeof document === 'undefined') return;
    const scopeRoot: ParentNode = options.container ?? document;

    let matchedNodes: HTMLElement[] = [];
    if (options.attractSelector.trim()) {
      try {
        matchedNodes = Array.from(scopeRoot.querySelectorAll<HTMLElement>(options.attractSelector));
      } catch {
        matchedNodes = [];
      }
    }
    const nextSet = new Set<HTMLElement>(matchedNodes);

    for (const [el] of attractTargets) {
      if (!nextSet.has(el)) {
        resizeObserver?.unobserve(el);
        attractTargets.delete(el);
      }
    }

    for (const el of nextSet) {
      if (!attractTargets.has(el)) {
        const rect = getRelativeRect(el);
        attractTargets.set(el, { el, rect });
        resizeObserver?.observe(el);
      }
    }

    rebuildTargetRectList();
    rebalanceTargetAssignments();
  }

  let scrollScheduled = false;
  const onScroll = () => {
    if (scrollScheduled || !running) return;
    scrollScheduled = true;
    requestAnimationFrame(() => {
      scrollScheduled = false;
      rebuildTargetRectList();
    });
  };

  const onResize = () => {
    measureBounds();
    rebuildTargetRectList();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (destroyed || !running || !options.interactive) return;
    if (isScoped && options.container) {
      const origin = options.container.getBoundingClientRect();
      const px = event.clientX - origin.left;
      const py = event.clientY - origin.top;
      const pad = 120;
      if (px < -pad || px > origin.width + pad || py < -pad || py > origin.height + pad) {
        pointer.active = false;
        return;
      }
      pointer.x = px;
      pointer.y = py;
    } else {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }
    pointer.active = true;
    lastPointerMoveAt = performance.now();
  };

  const clearPointer = () => {
    pointer.active = false;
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
          const shouldSync = records.some((rec) => {
            if (rec.type === 'attributes') {
              return (
                rec.attributeName === 'data-firefly-attract' ||
                rec.attributeName === 'data-season-surface'
              );
            }
            const added = Array.from(rec.addedNodes);
            const removed = Array.from(rec.removedNodes);
            return [...added, ...removed].some(
              (node) =>
                node instanceof HTMLElement && !node.hasAttribute('data-solstice-fireflies-canvas'),
            );
          });
          if (shouldSync) {
            syncTargets();
          }
        })
      : null;

  if (options.container) {
    resizeObserver?.observe(options.container);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', clearPointer, { passive: true });
    if (!isScoped) {
      window.addEventListener('scroll', onScroll, { passive: true });
    }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('pointerleave', clearPointer, { passive: true });
  }
  if (host && mutationObserver) {
    mutationObserver.observe(host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-firefly-attract', 'data-season-surface', 'data-theme', 'class'],
    });
  }

  function tick(now: number): void {
    if (!running || destroyed || !ctx) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const t = now * 0.001;
    const resolvedTheme = resolveTheme(options.theme, options.container);

    if (pointer.active && now - lastPointerMoveAt > POINTER_IDLE_MS) {
      pointer.active = false;
    }

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      if (!f) continue;

      stepFireflyMotion(f, {
        dt,
        timeSec: t,
        width,
        height,
        speed: resolved.speed,
        targetRects: targetRectList,
        pointer,
        interactive: options.interactive,
      });

      const glow = computeFireflyGlow(t, f.glowPhase, f.glowCycle, f.minGlow);
      drawFirefly(ctx, f, {
        glow,
        glowRadius: resolved.glowRadius,
        brightness: resolved.brightness,
        resolvedTheme,
      });
    }

    rafId = requestAnimationFrame(tick);
  }

  function isGatedOut(): boolean {
    if (options.respectReducedMotion && prefersReducedMotion()) return true;
    if (options.activeWindow && !isWithinDateWindow(options.activeWindow)) return true;
    return false;
  }

  function start(): void {
    if (destroyed || running) return;
    if (isGatedOut()) return;

    running = true;
    measureBounds();
    syncTargets();
    ensureFireflyCount(resolved.density);

    if (canvas) {
      canvas.style.opacity = '1';
    }

    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stop(): void {
    if (!running) return;
    running = false;
    pointer.active = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (canvas) {
      canvas.style.opacity = '0';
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
    pointer.active = false;
    syncTargets();
    fireflies.length = 0;
    ensureFireflyCount(resolved.density);
  }

  function updateOptions(partial: Partial<Omit<SummerFirefliesOptions, 'container'>>): void {
    const prevSelector = options.attractSelector;

    if ('preset' in partial && partial.preset !== undefined) {
      options.preset = partial.preset;
    }
    if ('activeWindow' in partial) {
      options.activeWindow = partial.activeWindow ?? null;
    }
    if ('density' in partial) {
      options.density = partial.density;
    }
    if ('speed' in partial) {
      options.speed = partial.speed;
    }
    if ('glowRadius' in partial) {
      options.glowRadius = partial.glowRadius;
    }
    if ('interactive' in partial && partial.interactive !== undefined) {
      options.interactive = partial.interactive;
      if (!options.interactive) {
        pointer.active = false;
      }
    }
    if ('attractSelector' in partial && partial.attractSelector !== undefined) {
      options.attractSelector = partial.attractSelector;
    }
    if ('theme' in partial && partial.theme !== undefined) {
      options.theme = partial.theme;
    }
    if ('respectReducedMotion' in partial && partial.respectReducedMotion !== undefined) {
      options.respectReducedMotion = partial.respectReducedMotion;
    }
    if ('zIndex' in partial && partial.zIndex !== undefined) {
      options.zIndex = partial.zIndex;
      if (canvas) {
        canvas.style.zIndex = String(options.zIndex);
      }
    }

    resolved = resolveFireflyConfig(options);

    if (prevSelector !== options.attractSelector) {
      syncTargets();
    }

    ensureFireflyCount(resolved.density);

    if (running && isGatedOut()) {
      stop();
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
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('blur', clearPointer);
      window.removeEventListener('scroll', onScroll);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('pointerleave', clearPointer);
    }
    attractTargets.clear();
    targetRectList = [];
    fireflies.length = 0;
    canvas?.remove();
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
