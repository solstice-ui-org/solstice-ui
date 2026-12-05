import {
  acquireScopedSeasonalHost,
  filterSeasonalTargets,
  isWithinDateWindow,
  readStoredBoolean,
  releaseScopedSeasonalHost,
  type SeasonalDateWindow,
  type SeasonalPreset,
  subscribeStoredBoolean,
  syncOverlayCanvasMetrics,
  writeStoredBoolean,
} from '../shared/seasonal';
import { type PetalGlowIntensity, parsePetalGlowIntensity, renderPetalGlowOverlay } from './glow';
import {
  type DrawDriftingPetalOptions,
  type DrawRestingPetalOptions,
  drawDriftingPetal,
  drawRestingPetal,
  getPetalPalette,
  type PetalPaletteEntry,
  traceSakuraPetalPath,
} from './petal';
import {
  computeRestingPetalPlacement,
  type PetalRect,
  petalBorderArcDrop,
  petalBorderSlopeAngle,
  petalShoulderRetention,
  type RestingPetalPlacement,
} from './surface';

export {
  type PetalGlowIntensity,
  parsePetalGlowIntensity,
  type RenderPetalGlowOptions,
  renderPetalGlowOverlay,
} from './glow';
export {
  computeRestingPetalPlacement,
  type DrawDriftingPetalOptions,
  type DrawRestingPetalOptions,
  drawDriftingPetal,
  drawRestingPetal,
  getPetalPalette,
  isWithinDateWindow,
  type PetalPaletteEntry,
  type PetalRect,
  petalBorderArcDrop,
  petalBorderSlopeAngle,
  petalShoulderRetention,
  type RestingPetalPlacement,
  readStoredBoolean,
  type SeasonalDateWindow,
  type SeasonalPreset,
  subscribeStoredBoolean,
  traceSakuraPetalPath,
  writeStoredBoolean,
};

export type SpringPetalsTheme = 'auto' | 'light' | 'dark';

export interface SpringPetalPresetValues {
  density: number;
  speed: number;
  wind: number;
  restingPetals: number;
  glowIntensity: PetalGlowIntensity;
}

export const SPRING_PETAL_PRESETS: Record<SeasonalPreset, SpringPetalPresetValues> = {
  subtle: {
    density: 24,
    speed: 0.85,
    wind: 0.8,
    restingPetals: 6,
    glowIntensity: 'light',
  },
  balanced: {
    density: 42,
    speed: 1,
    wind: 1,
    restingPetals: 10,
    glowIntensity: 'light',
  },
  festive: {
    density: 72,
    speed: 1.2,
    wind: 1.35,
    restingPetals: 14,
    glowIntensity: 'medium',
  },
};

export interface SpringPetalsOptions {
  /** Optional bounding container. Defaults to full-viewport fixed overlay on document.body. */
  container?: HTMLElement | null;
  /** Curated intensity preset. Explicit numeric/glow props override preset values. Default: 'balanced'. */
  preset?: SeasonalPreset;
  /** Optional MM-DD date window (inclusive) gating automatic activation, e.g. { from: '03-15', to: '04-20' }. */
  activeWindow?: SeasonalDateWindow | null;
  /** Number of drifting sakura petals. Overrides preset default when provided. */
  density?: number;
  /** Drift and fall speed multiplier. Overrides preset default when provided. */
  speed?: number;
  /** Breeze drift and swirl multiplier. Overrides preset default when provided. */
  wind?: number;
  /** Maximum resting petals per surface element (clamped 0..14 for restraint). Overrides preset default. */
  restingPetals?: number;
  /** Default corner blossom wash intensity on [data-petal-glow] targets. Overrides preset default. */
  glowIntensity?: PetalGlowIntensity;
  /** Fallback corner inset (px) when computed border-radius is unavailable. Default: 18. */
  cornerInset?: number;
  /** Seed a couple of initial resting petals along surface borders on mount. Default: true. */
  seedInitialResting?: boolean;
  /** Selector for elements whose rounded top border catches resting petals. Default: '[data-petal-rest], [data-season-surface]'. */
  restSelector?: string;
  /** Selector for containers that receive a soft corner blossom wash. Default: '[data-petal-glow]'. */
  glowSelector?: string;
  /** Visual color palette. Default: 'auto'. */
  theme?: SpringPetalsTheme;
  /** Automatically stay paused when prefers-reduced-motion is active. Default: true. */
  respectReducedMotion?: boolean;
  /** Z-index for the drifting petals canvas overlay. Default: 40. */
  zIndex?: number;
}

export interface SpringPetalsController {
  start(): void;
  stop(): void;
  toggle(nextEnabled?: boolean): boolean;
  reset(): void;
  syncTargets(): void;
  updateOptions(partial: Partial<Omit<SpringPetalsOptions, 'container'>>): void;
  isRunning(): boolean;
  destroy(): void;
}

interface DriftingPetal {
  x: number;
  y: number;
  len: number;
  wid: number;
  vy: number;
  vx: number;
  yaw: number;
  yawVel: number;
  pitch: number;
  pitchVel: number;
  roll: number;
  rollVel: number;
  phase: number;
  swayFreq: number;
  swayAmp: number;
  swirlAmp: number;
  alpha: number;
  variant: number;
  /** Short cooldown (seconds) after lifting off a surface so it doesn't immediately re-stick. */
  liftCooldown: number;
}

interface RestingPetal {
  /** Normalized horizontal offset (0..1) along the target's top width. */
  u: number;
  len: number;
  wid: number;
  tiltOffset: number;
  direction: 1 | -1;
  flatness: number;
  baseAlpha: number;
  variant: number;
  age: number;
  lifetime: number;
  state: 'resting' | 'fading';
  fadeAge: number;
}

interface RestTarget {
  el: HTMLElement;
  rect: PetalRect;
  resting: RestingPetal[];
  seed: number;
}

interface GlowTarget {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  seed: number;
}

interface ResolvedOptions {
  container: HTMLElement | null;
  preset: SeasonalPreset;
  activeWindow: SeasonalDateWindow | null;
  density: number;
  speed: number;
  wind: number;
  restingPetals: number;
  glowIntensity: PetalGlowIntensity;
  cornerInset: number;
  seedInitialResting: boolean;
  restSelector: string;
  glowSelector: string;
  theme: SpringPetalsTheme;
  respectReducedMotion: boolean;
  zIndex: number;
}

const MAX_RESTING_CAP = 14;
const DEFAULT_REST_SELECTOR = '[data-petal-rest], [data-season-surface]';
const DEFAULT_GLOW_SELECTOR = '[data-petal-glow]';

function resolveTheme(mode: SpringPetalsTheme, container?: HTMLElement | null): 'light' | 'dark' {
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

function clampRestingLimit(value: number): number {
  return Math.max(0, Math.min(MAX_RESTING_CAP, Math.round(value)));
}

export function createSpringPetals(
  initialOptions: SpringPetalsOptions = {},
): SpringPetalsController {
  let preset: SeasonalPreset = initialOptions.preset ?? 'balanced';
  const overrides: Partial<SpringPetalPresetValues> = {
    density: initialOptions.density,
    speed: initialOptions.speed,
    wind: initialOptions.wind,
    restingPetals: initialOptions.restingPetals,
    glowIntensity: initialOptions.glowIntensity,
  };

  function buildResolvedOptions(base: {
    container: HTMLElement | null;
    activeWindow: SeasonalDateWindow | null;
    cornerInset: number;
    seedInitialResting: boolean;
    restSelector: string;
    glowSelector: string;
    theme: SpringPetalsTheme;
    respectReducedMotion: boolean;
    zIndex: number;
  }): ResolvedOptions {
    const defaults = SPRING_PETAL_PRESETS[preset];
    return {
      ...base,
      preset,
      density: overrides.density ?? defaults.density,
      speed: overrides.speed ?? defaults.speed,
      wind: overrides.wind ?? defaults.wind,
      restingPetals: clampRestingLimit(overrides.restingPetals ?? defaults.restingPetals),
      glowIntensity: overrides.glowIntensity ?? defaults.glowIntensity,
    };
  }

  let options: ResolvedOptions = buildResolvedOptions({
    container: initialOptions.container ?? null,
    activeWindow: initialOptions.activeWindow ?? null,
    cornerInset: initialOptions.cornerInset ?? 18,
    seedInitialResting: initialOptions.seedInitialResting ?? true,
    restSelector: initialOptions.restSelector ?? DEFAULT_REST_SELECTOR,
    glowSelector: initialOptions.glowSelector ?? DEFAULT_GLOW_SELECTOR,
    theme: initialOptions.theme ?? 'auto',
    respectReducedMotion: initialOptions.respectReducedMotion ?? true,
    zIndex: initialOptions.zIndex ?? 40,
  });

  const isScoped = Boolean(options.container);
  const host = options.container ?? (typeof document !== 'undefined' ? document.body : null);
  if (isScoped && options.container) {
    acquireScopedSeasonalHost(options.container);
  }

  let destroyed = false;
  let running = false;
  let rafId: number | null = null;
  let lastTime = 0;
  let dpr = 1;
  let width = 0;
  let height = 0;
  let glowProgress = options.seedInitialResting ? 0.85 : 0.2;
  let nextRestSeed = 2027;
  let nextGlowSeed = 5107;
  let lastGustTrigger = -10;

  const petals: DriftingPetal[] = [];
  const restTargets = new Map<HTMLElement, RestTarget>();
  const glowTargets = new Map<HTMLElement, GlowTarget>();

  const petalCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const ctx = petalCanvas?.getContext('2d') ?? null;

  if (petalCanvas && host) {
    petalCanvas.setAttribute('data-solstice-petal-canvas', 'true');
    petalCanvas.setAttribute('aria-hidden', 'true');
    Object.assign(petalCanvas.style, {
      position: isScoped ? 'absolute' : 'fixed',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: String(options.zIndex),
      transition: 'opacity 0.45s ease',
      opacity: '0',
    });
    host.appendChild(petalCanvas);
  }

  function createPetal(randomY: boolean): DriftingPetal {
    const depth = Math.random();
    const len = 4.4 + depth ** 1.15 * 4.8;
    const wid = len * (0.48 + Math.random() * 0.16);
    const hasSwirl = Math.random() < 0.24;

    return {
      x: Math.random() * Math.max(1, width),
      y: randomY ? Math.random() * Math.max(1, height) : -14 - Math.random() * 44,
      len,
      wid,
      vy: 17 + depth * 22 + Math.random() * 8,
      vx: 4 + (Math.random() - 0.35) * 14,
      yaw: Math.random() * Math.PI * 2,
      yawVel: (Math.random() - 0.5) * 1.4,
      pitch: Math.random() * Math.PI * 2,
      pitchVel: (1.1 + Math.random() * 1.6) * (Math.random() < 0.5 ? 1 : -1),
      roll: Math.random() * Math.PI * 2,
      rollVel: (0.6 + Math.random() * 1.1) * (Math.random() < 0.5 ? 1 : -1),
      phase: Math.random() * Math.PI * 2,
      swayFreq: 0.65 + Math.random() * 1.05,
      swayAmp: 12 + Math.random() * 18,
      swirlAmp: hasSwirl ? 6 + Math.random() * 10 : 0,
      alpha: 0.44 + depth * 0.44,
      variant: Math.floor(Math.random() * 3),
      liftCooldown: 0,
    };
  }

  function spawnLiftedPetal(x: number, y: number, resting: RestingPetal, gustDir: number): void {
    const lifted: DriftingPetal = {
      x,
      y: y - 2,
      len: resting.len,
      wid: resting.wid,
      vy: -(10 + Math.random() * 12),
      vx: gustDir * (18 + Math.random() * 16),
      yaw: resting.tiltOffset,
      yawVel: gustDir * (1.2 + Math.random() * 1.1),
      pitch: 0.4,
      pitchVel: 2.1 + Math.random() * 1.2,
      roll: 0.2,
      rollVel: 0.9 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      swayFreq: 0.8 + Math.random() * 0.9,
      swayAmp: 14 + Math.random() * 14,
      swirlAmp: 6 + Math.random() * 8,
      alpha: resting.baseAlpha,
      variant: resting.variant,
      liftCooldown: 1.6,
    };

    const maxDynamic = Math.max(8, Math.round(options.density) + 6);
    if (petals.length < maxDynamic) {
      petals.push(lifted);
    } else {
      // Recycle a petal near the bottom edge so total particle budget stays lean
      let replaceIdx = 0;
      let maxY = -Infinity;
      for (let i = 0; i < petals.length; i++) {
        const candidate = petals[i];
        if (candidate && candidate.y > maxY) {
          maxY = candidate.y;
          replaceIdx = i;
        }
      }
      petals[replaceIdx] = lifted;
    }
  }

  function ensurePetalCount(targetCount: number, randomY: boolean): void {
    const count = Math.max(0, Math.round(targetCount));
    if (petals.length < count) {
      while (petals.length < count) {
        petals.push(createPetal(randomY));
      }
    } else if (petals.length > count) {
      petals.length = count;
    }
  }

  function seedRestingPetals(rect: PetalRect, seed: number): RestingPetal[] {
    if (!options.seedInitialResting || options.restingPetals <= 0 || rect.width < 48) {
      return [];
    }
    let s = seed;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    const count = Math.min(
      options.restingPetals,
      Math.max(2, Math.round(options.restingPetals * 0.35)),
    );
    const result: RestingPetal[] = [];
    const safeMinU = Math.min(0.25, Math.max(0.06, (rect.radiusLeft * 0.42 + 8) / rect.width));
    const safeMaxU = Math.max(0.75, Math.min(0.94, 1 - (rect.radiusRight * 0.42 + 8) / rect.width));

    for (let i = 0; i < count; i++) {
      const slot = (i + 0.25 + rand() * 0.5) / count;
      const u = safeMinU + slot * Math.max(0.1, safeMaxU - safeMinU);
      const localX = u * rect.width;
      if (petalShoulderRetention(localX, rect.width, rect.radiusLeft, rect.radiusRight) < 0.25) {
        continue;
      }
      const len = 5.2 + rand() * 3.1;
      result.push({
        u,
        len,
        wid: len * (0.5 + rand() * 0.14),
        tiltOffset: (rand() - 0.5) * 0.16,
        direction: rand() < 0.5 ? 1 : -1,
        flatness: 0.48 + rand() * 0.2,
        baseAlpha: 0.68 + rand() * 0.2,
        variant: Math.floor(rand() * 3),
        age: 1.5 + rand() * 4,
        lifetime: 7.5 + rand() * 6.5,
        state: 'resting',
        fadeAge: 0,
      });
    }
    return result;
  }

  function getRelativeRect(el: HTMLElement, cachedRect?: PetalRect): PetalRect {
    const rect = el.getBoundingClientRect();
    let radiusLeft = cachedRect ? cachedRect.radiusLeft : options.cornerInset;
    let radiusRight = cachedRect ? cachedRect.radiusRight : options.cornerInset;

    if (
      !cachedRect &&
      typeof window !== 'undefined' &&
      typeof window.getComputedStyle === 'function'
    ) {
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
    if (!petalCanvas || !ctx) return;
    const measured = syncOverlayCanvasMetrics(
      petalCanvas,
      ctx,
      isScoped ? options.container : null,
    );
    width = measured.width;
    height = measured.height;
    dpr = measured.dpr;
  }

  function renderAllGlow(): void {
    const resolvedTheme = resolveTheme(options.theme, options.container);
    for (const target of glowTargets.values()) {
      const rect = target.el.getBoundingClientRect();
      const intensity = parsePetalGlowIntensity(
        target.el.getAttribute('data-petal-glow'),
        options.glowIntensity,
      );
      renderPetalGlowOverlay(target.canvas, rect.width, rect.height, dpr, {
        intensity,
        resolvedTheme,
        seed: target.seed,
      });
      target.canvas.style.opacity = running && intensity !== 'none' ? String(glowProgress) : '0';
    }
  }

  function updateTargetRects(refreshRadii = true): void {
    for (const entry of restTargets.values()) {
      entry.rect = getRelativeRect(entry.el, refreshRadii ? undefined : entry.rect);
    }
  }

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          measureBounds();
          updateTargetRects();
          renderAllGlow();
        })
      : null;

  function syncTargets(): void {
    if (destroyed || typeof document === 'undefined') return;
    const scopeRoot: ParentNode = options.container ?? document;

    const restNodes = filterSeasonalTargets(
      scopeRoot.querySelectorAll<HTMLElement>(options.restSelector),
      isScoped,
    );
    for (const [el] of restTargets) {
      if (!restNodes.has(el)) {
        resizeObserver?.unobserve(el);
        restTargets.delete(el);
      }
    }
    for (const el of restNodes) {
      if (!restTargets.has(el)) {
        const rect = getRelativeRect(el);
        const seed = nextRestSeed;
        nextRestSeed += 431;
        const resting = seedRestingPetals(rect, seed);
        restTargets.set(el, { el, rect, resting, seed });
        resizeObserver?.observe(el);
      }
    }

    const glowNodes = filterSeasonalTargets(
      scopeRoot.querySelectorAll<HTMLElement>(options.glowSelector),
      isScoped,
    );
    for (const [el, target] of glowTargets) {
      if (!glowNodes.has(el)) {
        resizeObserver?.unobserve(el);
        target.canvas.remove();
        glowTargets.delete(el);
      }
    }
    for (const el of glowNodes) {
      if (!glowTargets.has(el)) {
        const canvas = document.createElement('canvas');
        canvas.setAttribute('data-solstice-petal-glow-canvas', 'true');
        canvas.setAttribute('aria-hidden', 'true');
        Object.assign(canvas.style, {
          position: 'absolute',
          inset: '0',
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          borderRadius: 'inherit',
          zIndex: '2',
          transition: 'opacity 0.6s ease',
          opacity: '0',
        });
        el.appendChild(canvas);
        const seed = nextGlowSeed;
        nextGlowSeed += 863;
        glowTargets.set(el, { el, canvas, seed });
        resizeObserver?.observe(el);
      }
    }

    updateTargetRects();
    renderAllGlow();
  }

  let scrollScheduled = false;
  const onScroll = () => {
    if (scrollScheduled || !running) return;
    scrollScheduled = true;
    requestAnimationFrame(() => {
      scrollScheduled = false;
      updateTargetRects(false);
    });
  };

  const onResize = () => {
    measureBounds();
    updateTargetRects();
    renderAllGlow();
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
          let needsSync = false;
          let needsGlowRedraw = false;

          for (const rec of records) {
            if (rec.type === 'childList') {
              const nodes = [...Array.from(rec.addedNodes), ...Array.from(rec.removedNodes)];
              if (
                nodes.some(
                  (node) =>
                    node instanceof HTMLElement &&
                    !node.hasAttribute('data-solstice-petal-canvas') &&
                    !node.hasAttribute('data-solstice-petal-glow-canvas'),
                )
              ) {
                needsSync = true;
              }
            } else if (rec.type === 'attributes') {
              if (
                rec.attributeName === 'data-petal-rest' ||
                rec.attributeName === 'data-season-surface' ||
                rec.attributeName === 'data-petal-glow'
              ) {
                needsSync = true;
              } else if (rec.attributeName === 'data-theme' || rec.attributeName === 'class') {
                needsGlowRedraw = true;
              }
            }
          }

          if (needsSync) {
            syncTargets();
          } else if (needsGlowRedraw) {
            renderAllGlow();
          }
        })
      : null;

  const rootThemeObserver =
    typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && isScoped
      ? new MutationObserver(() => {
          if (options.theme === 'auto') {
            renderAllGlow();
          }
        })
      : null;

  if (options.container) {
    resizeObserver?.observe(options.container);
  } else if (petalCanvas) {
    resizeObserver?.observe(petalCanvas);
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
      attributeFilter: [
        'data-petal-rest',
        'data-season-surface',
        'data-petal-glow',
        'data-theme',
        'class',
      ],
    });
  }
  if (rootThemeObserver && typeof document !== 'undefined') {
    rootThemeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
  }

  function tryLandPetal(petal: DriftingPetal, target: RestTarget): boolean {
    const limit = options.restingPetals;
    if (limit <= 0) return false;
    const { rect, resting } = target;
    if (
      rect.width < 24 ||
      rect.top < -24 ||
      rect.top > height + 24 ||
      petal.x < rect.left ||
      petal.x > rect.left + rect.width
    ) {
      return false;
    }

    const localX = petal.x - rect.left;
    const placement = computeRestingPetalPlacement(localX, rect);
    if (placement.retention <= 0.12) {
      // Gently deflect around steep rounded corners rather than sticking vertically
      const dir = localX < rect.width * 0.5 ? -1 : 1;
      petal.x += dir * 2.2;
      petal.vx += dir * 8;
      return false;
    }

    if (petal.y < placement.y - 3 || petal.y > placement.y + 8) {
      return false;
    }

    // Check spacing so resting petals spread artistically rather than clumping
    const u = localX / rect.width;
    const minSpacingU = 13 / Math.max(1, rect.width);
    const crowded = resting.some(
      (item) => item.state === 'resting' && Math.abs(item.u - u) < minSpacingU,
    );
    if (crowded || Math.random() > 0.36 * placement.retention) {
      return false;
    }

    // If at capacity, softly transition the oldest resting petal out
    const activeCount = resting.filter((item) => item.state === 'resting').length;
    if (activeCount >= limit) {
      const oldest = resting.find((item) => item.state === 'resting');
      if (oldest) {
        oldest.state = 'fading';
        oldest.fadeAge = 0;
      }
    }

    resting.push({
      u,
      len: Math.min(8.5, Math.max(4.6, petal.len)),
      wid: Math.min(5.2, Math.max(2.6, petal.wid)),
      tiltOffset: (Math.random() - 0.5) * 0.14,
      direction: Math.cos(petal.yaw) >= 0 ? 1 : -1,
      flatness: 0.48 + Math.random() * 0.2,
      baseAlpha: Math.min(0.9, petal.alpha + 0.08),
      variant: petal.variant,
      age: 0,
      lifetime: 6.5 + Math.random() * 6.5,
      state: 'resting',
      fadeAge: 0,
    });

    return true;
  }

  function tick(now: number): void {
    if (!running || destroyed || !ctx) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const t = now * 0.001;
    const resolvedTheme = resolveTheme(options.theme, options.container);

    // Keep full-viewport resting petals pixel-locked to cards during page scroll
    if (!isScoped) {
      updateTargetRects(false);
    }

    ctx.clearRect(0, 0, width, height);

    if (glowProgress < 1) {
      glowProgress = Math.min(1, glowProgress + dt * 0.14 * options.speed);
      for (const target of glowTargets.values()) {
        const intensity = parsePetalGlowIntensity(
          target.el.getAttribute('data-petal-glow'),
          options.glowIntensity,
        );
        if (intensity !== 'none') {
          target.canvas.style.opacity = String(glowProgress);
        }
      }
    }

    // Curved spring breeze field with occasional soft gusts
    const breezeWave = (Math.sin(t * 0.42) * 15 + Math.sin(t * 0.97 + 1.3) * 7) * options.wind;
    const gustPulse = Math.max(0, Math.sin(t * 0.29 - 0.45)) ** 3;
    const gustPush = gustPulse * 24 * options.wind;
    const gustDir = breezeWave + gustPush >= 0 ? 1 : -1;

    // Update & render drifting petals
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      if (!p) continue;

      if (p.liftCooldown > 0) {
        p.liftCooldown = Math.max(0, p.liftCooldown - dt);
      }

      // Gently return lifted petals back to downward gravity glide
      if (p.vy < 18) {
        p.vy = Math.min(26, p.vy + 22 * dt);
      }

      const flutterBob = Math.cos(t * p.swayFreq * 1.85 + p.phase) * 5.2;
      const swirlX = p.swirlAmp > 0 ? Math.cos(t * 1.45 + p.phase) * p.swirlAmp : 0;
      const swirlY = p.swirlAmp > 0 ? Math.sin(t * 1.45 + p.phase) * p.swirlAmp * 0.35 : 0;
      const swayX = Math.sin(t * p.swayFreq + p.phase) * p.swayAmp * (0.45 + 0.55 * options.wind);

      p.y += (p.vy + flutterBob + swirlY) * options.speed * dt;
      p.x += (p.vx + swayX + swirlX + breezeWave + gustPush) * dt;

      // 3D-like flutter rotation
      p.yaw += (p.yawVel + Math.cos(t * p.swayFreq + p.phase) * 0.55) * options.speed * dt;
      p.pitch += p.pitchVel * (0.75 + 0.25 * options.speed) * dt;
      p.roll += p.rollVel * dt;

      let landed = false;
      if (p.liftCooldown <= 0 && p.vy > 0 && options.restingPetals > 0) {
        for (const target of restTargets.values()) {
          if (tryLandPetal(p, target)) {
            petals[i] = createPetal(false);
            landed = true;
            break;
          }
        }
      }
      if (landed) continue;

      if (p.y > height + 18) {
        petals[i] = createPetal(false);
        continue;
      }
      if (p.x < -22) p.x = width + 20;
      if (p.x > width + 22) p.x = -20;

      drawDriftingPetal(ctx, {
        x: p.x,
        y: p.y,
        len: p.len,
        wid: p.wid,
        yaw: p.yaw,
        pitch: p.pitch,
        roll: p.roll,
        alpha: p.alpha,
        variant: p.variant,
        resolvedTheme,
      });
    }

    // Trigger occasional gentle lift-off on a resting petal when a breeze gust swells
    const gustLiftWindow = gustPulse > 0.52 && options.wind > 0.15 && t - lastGustTrigger > 2.8;
    let liftedThisTick = false;

    // Update & render resting petals flush along rounded top borders
    for (const target of restTargets.values()) {
      const { rect, resting } = target;
      const visible = rect.width >= 24 && rect.top >= -36 && rect.top <= height + 36;

      for (let i = resting.length - 1; i >= 0; i--) {
        const rp = resting[i];
        if (!rp) continue;

        rp.age += dt;
        const localX = rp.u * rect.width;
        const placement = computeRestingPetalPlacement(localX, rect);

        if (rp.state === 'resting') {
          const shouldLiftOnGust =
            gustLiftWindow && !liftedThisTick && rp.age > 2.4 && Math.random() < 0.35;
          const expired = rp.age >= rp.lifetime;

          if (shouldLiftOnGust) {
            liftedThisTick = true;
            lastGustTrigger = t;
            spawnLiftedPetal(placement.x, placement.y, rp, gustDir);
            resting.splice(i, 1);
            continue;
          }

          if (expired) {
            if (options.wind > 0.1 && Math.random() < 0.55) {
              spawnLiftedPetal(placement.x, placement.y, rp, gustDir);
              resting.splice(i, 1);
              continue;
            }
            rp.state = 'fading';
            rp.fadeAge = 0;
          }
        } else {
          rp.fadeAge += dt;
          if (rp.fadeAge >= 1.35) {
            resting.splice(i, 1);
            continue;
          }
        }

        if (!visible || placement.retention <= 0.08) continue;

        const fadeIn = Math.min(1, rp.age / 0.35);
        const fadeOut = rp.state === 'fading' ? Math.max(0, 1 - rp.fadeAge / 1.35) : 1;
        const subtleRustle =
          Math.sin(t * 2.1 + rp.u * 19) * 0.03 * Math.min(1.5, options.wind) * (0.4 + gustPulse);

        drawRestingPetal(ctx, {
          x: placement.x,
          y: placement.y,
          len: rp.len,
          wid: rp.wid,
          tangentAngle: placement.angle,
          tiltOffset: rp.tiltOffset + subtleRustle,
          direction: rp.direction,
          flatness: rp.flatness,
          alpha: rp.baseAlpha * fadeIn * fadeOut * Math.min(1, placement.retention * 1.4),
          variant: rp.variant,
          resolvedTheme,
        });
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function start(): void {
    if (destroyed || running) return;
    if (options.respectReducedMotion && prefersReducedMotion()) return;
    if (options.activeWindow && !isWithinDateWindow(options.activeWindow)) return;

    running = true;
    measureBounds();
    syncTargets();
    ensurePetalCount(options.density, petals.length === 0);

    if (petalCanvas) {
      petalCanvas.style.opacity = '1';
    }
    for (const target of glowTargets.values()) {
      const intensity = parsePetalGlowIntensity(
        target.el.getAttribute('data-petal-glow'),
        options.glowIntensity,
      );
      target.canvas.style.opacity = intensity !== 'none' ? String(glowProgress) : '0';
    }

    if (typeof document === 'undefined' || !document.hidden) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function stop(): void {
    if (!running) return;
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (petalCanvas) {
      petalCanvas.style.opacity = '0';
    }
    for (const target of glowTargets.values()) {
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
    for (const entry of restTargets.values()) {
      entry.resting.length = 0;
    }
    glowProgress = 0.15;
    renderAllGlow();
  }

  function updateOptions(partial: Partial<Omit<SpringPetalsOptions, 'container'>>): void {
    const prevTheme = options.theme;
    const prevGlow = options.glowIntensity;
    const prevRestSelector = options.restSelector;
    const prevGlowSelector = options.glowSelector;

    if (partial.preset !== undefined) {
      preset = partial.preset;
    }
    if ('density' in partial) overrides.density = partial.density;
    if ('speed' in partial) overrides.speed = partial.speed;
    if ('wind' in partial) overrides.wind = partial.wind;
    if ('restingPetals' in partial) overrides.restingPetals = partial.restingPetals;
    if ('glowIntensity' in partial) overrides.glowIntensity = partial.glowIntensity;

    options = buildResolvedOptions({
      container: options.container,
      activeWindow:
        'activeWindow' in partial ? (partial.activeWindow ?? null) : options.activeWindow,
      cornerInset: partial.cornerInset ?? options.cornerInset,
      seedInitialResting: partial.seedInitialResting ?? options.seedInitialResting,
      restSelector: partial.restSelector ?? options.restSelector,
      glowSelector: partial.glowSelector ?? options.glowSelector,
      theme: partial.theme ?? options.theme,
      respectReducedMotion: partial.respectReducedMotion ?? options.respectReducedMotion,
      zIndex: partial.zIndex ?? options.zIndex,
    });

    ensurePetalCount(options.density, true);

    if (petalCanvas && partial.zIndex !== undefined) {
      petalCanvas.style.zIndex = String(options.zIndex);
    }

    // Trim excess resting petals cleanly if restingPetals limit decreased
    for (const entry of restTargets.values()) {
      const limit = options.restingPetals;
      if (limit === 0) {
        entry.resting.length = 0;
      } else {
        let activeSeen = 0;
        for (let i = entry.resting.length - 1; i >= 0; i--) {
          const item = entry.resting[i];
          if (item?.state !== 'resting') continue;
          activeSeen++;
          if (activeSeen > limit) {
            item.state = 'fading';
            item.fadeAge = 0;
          }
        }
      }
    }

    if (prevRestSelector !== options.restSelector || prevGlowSelector !== options.glowSelector) {
      syncTargets();
    } else if (prevTheme !== options.theme || prevGlow !== options.glowIntensity) {
      renderAllGlow();
    }

    if (running && options.activeWindow && !isWithinDateWindow(options.activeWindow)) {
      stop();
    }
  }

  function destroy(): void {
    if (destroyed) return;
    stop();
    destroyed = true;
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
    rootThemeObserver?.disconnect();
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    for (const target of glowTargets.values()) {
      target.canvas.remove();
    }
    glowTargets.clear();
    restTargets.clear();
    petals.length = 0;
    petalCanvas?.remove();
    if (isScoped && options.container) {
      releaseScopedSeasonalHost(options.container);
    }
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
