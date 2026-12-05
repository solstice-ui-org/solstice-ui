import {
  isWithinDateWindow,
  readStoredBoolean,
  type SeasonalDateWindow,
  type SeasonalPreset,
  subscribeStoredBoolean,
  writeStoredBoolean,
} from '../shared/seasonal';
import {
  borderSeatOffset,
  type SurfaceRect,
  sampleSurfaceBorder,
  shoulderRetention,
} from './geometry';
import {
  drawFallingLeaf,
  drawRestingLeaf,
  type LeafSpecies,
  pickColorIndexForSpecies,
  pickSpecies,
} from './shapes';

export {
  borderArcDrop,
  borderArcTangent,
  borderSeatOffset,
  MAX_REST_SLOPE_RAD,
  type SurfaceRect,
  type SurfaceSample,
  sampleSurfaceBorder,
  shoulderRetention,
} from './geometry';
export { AUTUMN_PALETTE, type LeafColorSwatch, type LeafSpecies } from './shapes';
export {
  isWithinDateWindow,
  readStoredBoolean,
  type SeasonalDateWindow,
  type SeasonalPreset,
  subscribeStoredBoolean,
  writeStoredBoolean,
};

export type AutumnLeavesTheme = 'auto' | 'light' | 'dark';

export interface AutumnPresetConfig {
  density: number;
  speed: number;
  wind: number;
  maxRestingLeaves: number;
}

export const AUTUMN_PRESETS: Record<SeasonalPreset, AutumnPresetConfig> = {
  subtle: {
    density: 16,
    speed: 0.82,
    wind: 0.85,
    maxRestingLeaves: 6,
  },
  balanced: {
    density: 28,
    speed: 1,
    wind: 1,
    maxRestingLeaves: 12,
  },
  festive: {
    density: 46,
    speed: 1.22,
    wind: 1.35,
    maxRestingLeaves: 18,
  },
};

export interface AutumnLeavesOptions {
  /** Optional bounding container. Defaults to full-viewport fixed overlay on document.body. */
  container?: HTMLElement | null;
  /** Intensity preset. Explicit numeric options override preset defaults. Default: 'balanced'. */
  preset?: SeasonalPreset;
  /** Optional MM-DD inclusive seasonal date window. Outside the window, start() remains idle. */
  activeWindow?: SeasonalDateWindow | null;
  /** Number of active airborne leaves. Defaults to preset value (balanced: 28). */
  density?: number;
  /** Fall speed multiplier. Defaults to preset value (balanced: 1). */
  speed?: number;
  /** Horizontal breeze and gust multiplier. Defaults to preset value (balanced: 1). */
  wind?: number;
  /** Maximum resting leaves allowed per target surface. Defaults to preset value (balanced: 12). */
  maxRestingLeaves?: number;
  /** Fallback corner radius (px) when computed border-radius is unavailable. Default: 18. */
  cornerInset?: number;
  /** Seed a gentle handful of nestled resting leaves on mount. Default: true. */
  seedInitialLeaves?: boolean;
  /** Selector for elements that catch leaves along their rounded top border. Default: '[data-leaf-pile], [data-season-surface]'. */
  pileSelector?: string;
  /** Visual color palette. Default: 'auto'. */
  theme?: AutumnLeavesTheme;
  /** Automatically pause when prefers-reduced-motion is active. Default: true. */
  respectReducedMotion?: boolean;
  /** Z-index for the leaves canvas overlay. Default: 40. */
  zIndex?: number;
}

export interface AutumnLeavesController {
  start(): void;
  stop(): void;
  toggle(nextEnabled?: boolean): boolean;
  reset(): void;
  syncTargets(): void;
  updateOptions(partial: Partial<Omit<AutumnLeavesOptions, 'container'>>): void;
  isRunning(): boolean;
  destroy(): void;
}

interface FallingLeaf {
  x: number;
  y: number;
  size: number;
  species: LeafSpecies;
  colorIdx: number;
  vy: number;
  vx: number;
  phase: number;
  swayFreq: number;
  swayAmp: number;
  pitchPhase: number;
  pitchFreq: number;
  baseTilt: number;
  alpha: number;
  slideVx: number;
}

interface RestingLeaf {
  /** Normalized X along target width (0..1) so resting leaves track resize smoothly. */
  u: number;
  size: number;
  species: LeafSpecies;
  colorIdx: number;
  flipX: 1 | -1;
  tiltJitter: number;
  squashY: number;
  age: number;
  lifespan: number;
  opacity: number;
  state: 'resting' | 'rustling';
  rustleX: number;
  rustleY: number;
  rustleVx: number;
  rustleVy: number;
  rustleRot: number;
  rustleSpin: number;
  tremorPhase: number;
}

interface LeafPileTarget {
  el: HTMLElement;
  rect: SurfaceRect;
  resting: RestingLeaf[];
  seed: number;
  seeded: boolean;
}

interface InternalOptions {
  container: HTMLElement | null;
  preset: SeasonalPreset;
  activeWindow: SeasonalDateWindow | null;
  density?: number;
  speed?: number;
  wind?: number;
  maxRestingLeaves?: number;
  cornerInset: number;
  seedInitialLeaves: boolean;
  pileSelector: string;
  theme: AutumnLeavesTheme;
  respectReducedMotion: boolean;
  zIndex: number;
}

const DEFAULT_PILE_SELECTOR = '[data-leaf-pile], [data-season-surface]';

function resolveTheme(mode: AutumnLeavesTheme, container?: HTMLElement | null): 'light' | 'dark' {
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

function parseRadiusPx(value: string | undefined, fallback: number, referencePx = 0): number {
  if (!value) return fallback;
  const trimmed = value.trim();
  const parsed = Number.parseFloat(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  if (trimmed.endsWith('%') && referencePx > 0) {
    return (parsed / 100) * referencePx;
  }
  return parsed;
}

function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function resolveAutumnConfig(
  options: Pick<AutumnLeavesOptions, 'preset' | 'density' | 'speed' | 'wind' | 'maxRestingLeaves'>,
): AutumnPresetConfig {
  const preset = options.preset ?? 'balanced';
  const base = AUTUMN_PRESETS[preset] ?? AUTUMN_PRESETS.balanced;
  return {
    density: Math.max(0, options.density ?? base.density),
    speed: Math.max(0.1, options.speed ?? base.speed),
    wind: Math.max(0, options.wind ?? base.wind),
    maxRestingLeaves: Math.max(0, Math.round(options.maxRestingLeaves ?? base.maxRestingLeaves)),
  };
}

export function createAutumnLeaves(
  initialOptions: AutumnLeavesOptions = {},
): AutumnLeavesController {
  const options: InternalOptions = {
    container: initialOptions.container ?? null,
    preset: initialOptions.preset ?? 'balanced',
    activeWindow: initialOptions.activeWindow ?? null,
    density: initialOptions.density,
    speed: initialOptions.speed,
    wind: initialOptions.wind,
    maxRestingLeaves: initialOptions.maxRestingLeaves,
    cornerInset: initialOptions.cornerInset ?? 18,
    seedInitialLeaves: initialOptions.seedInitialLeaves ?? true,
    pileSelector: initialOptions.pileSelector ?? DEFAULT_PILE_SELECTOR,
    theme: initialOptions.theme ?? 'auto',
    respectReducedMotion: initialOptions.respectReducedMotion ?? true,
    zIndex: initialOptions.zIndex ?? 40,
  };

  let config = resolveAutumnConfig(options);

  const isScoped = Boolean(options.container);
  const host = options.container ?? (typeof document !== 'undefined' ? document.body : null);

  let destroyed = false;
  let running = false;
  let wantRunning = false;
  let rafId: number | null = null;
  let lastTime = 0;
  let dpr = 1;
  let width = 0;
  let height = 0;
  let nextTargetSeed = 2027;

  const leaves: FallingLeaf[] = [];
  const targets = new Map<HTMLElement, LeafPileTarget>();

  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const ctx = canvas?.getContext('2d') ?? null;

  if (canvas && host) {
    canvas.setAttribute('data-solstice-leaves-canvas', 'true');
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

  function createFallingLeaf(randomY: boolean): FallingLeaf {
    const depth = Math.random();
    const species = pickSpecies(Math.random());
    const colorIdx = pickColorIndexForSpecies(species, Math.random());
    const size = 7.2 + depth ** 1.15 * 5.6;

    return {
      x: Math.random() * Math.max(1, width),
      y: randomY ? Math.random() * Math.max(1, height) : -14 - Math.random() * 52,
      size,
      species,
      colorIdx,
      vy: 22 + depth * 18 + Math.random() * 10,
      vx: (Math.random() - 0.5) * 9 + 4,
      phase: Math.random() * Math.PI * 2,
      swayFreq: 1.05 + Math.random() * 1.05,
      swayAmp: 20 + Math.random() * 24,
      pitchPhase: Math.random() * Math.PI * 2,
      pitchFreq: 1.25 + Math.random() * 1.4,
      baseTilt: (Math.random() - 0.5) * 0.28,
      alpha: 0.72 + depth * 0.24,
      slideVx: 0,
    };
  }

  function ensureLeafCount(targetCount: number, randomY: boolean): void {
    const count = Math.max(0, Math.round(targetCount));
    if (leaves.length < count) {
      while (leaves.length < count) {
        leaves.push(createFallingLeaf(randomY));
      }
    } else if (leaves.length > count) {
      leaves.length = count;
    }
  }

  function getRelativeRect(el: HTMLElement, cachedRect?: SurfaceRect): SurfaceRect {
    const rect = el.getBoundingClientRect();
    let radiusLeft = cachedRect ? cachedRect.radiusLeft : options.cornerInset;
    let radiusRight = cachedRect ? cachedRect.radiusRight : options.cornerInset;

    if (
      !cachedRect &&
      typeof window !== 'undefined' &&
      typeof window.getComputedStyle === 'function'
    ) {
      const style = window.getComputedStyle(el);
      const refPx = rect.height > 0 ? Math.min(rect.width, rect.height) : rect.width;
      radiusLeft = parseRadiusPx(style.borderTopLeftRadius, 0, refPx);
      radiusRight = parseRadiusPx(style.borderTopRightRadius, 0, refPx);
    }

    // CSS clamps border-radius against half the shorter box dimension (e.g. rounded-full pills)
    const maxRadius =
      rect.height > 0
        ? Math.min(rect.width * 0.5, rect.height * 0.5)
        : Math.max(0, rect.width * 0.5);
    if (maxRadius > 0) {
      radiusLeft = Math.min(radiusLeft, maxRadius);
      radiusRight = Math.min(radiusRight, maxRadius);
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

  function seedRestingLeavesForTarget(rect: SurfaceRect, seed: number): RestingLeaf[] {
    if (!options.seedInitialLeaves || config.maxRestingLeaves <= 0 || rect.width < 32) {
      return [];
    }

    const rand = seededRand(seed);
    const initialCount = Math.min(
      config.maxRestingLeaves,
      Math.max(2, Math.round(config.maxRestingLeaves * 0.42)),
    );
    const seeded: RestingLeaf[] = [];
    const minSpacingPx = Math.min(26, Math.max(14, rect.width / (initialCount * 2.2)));

    for (let attempt = 0; attempt < initialCount * 6 && seeded.length < initialCount; attempt++) {
      // Encourage at least one leaf to nestle near the gentle curved shoulders when radii exist
      let u: number;
      if (seeded.length === 0 && rect.radiusLeft >= 10 && rect.width > rect.radiusLeft * 2.5) {
        const shoulderX = rect.radiusLeft * (0.62 + rand() * 0.35);
        u = shoulderX / rect.width;
      } else if (
        seeded.length === 1 &&
        rect.radiusRight >= 10 &&
        rect.width > rect.radiusRight * 2.5
      ) {
        const shoulderX = rect.width - rect.radiusRight * (0.62 + rand() * 0.35);
        u = shoulderX / rect.width;
      } else {
        u = 0.06 + rand() * 0.88;
      }

      const localX = u * rect.width;
      const retention = shoulderRetention(localX, rect.width, rect.radiusLeft, rect.radiusRight);
      if (retention < 0.38) continue;

      const tooClose = seeded.some((other) => Math.abs(other.u - u) * rect.width < minSpacingPx);
      if (tooClose) continue;

      const species = pickSpecies(rand());
      const colorIdx = pickColorIndexForSpecies(species, rand());
      const size = 7.8 + rand() * 3.8;

      seeded.push({
        u,
        size,
        species,
        colorIdx,
        flipX: rand() > 0.5 ? 1 : -1,
        tiltJitter: (rand() - 0.5) * 0.11,
        squashY: 0.56 + rand() * 0.14,
        age: rand() * 10,
        lifespan: 20 + rand() * 16,
        opacity: 0.88 + rand() * 0.1,
        state: 'resting',
        rustleX: 0,
        rustleY: 0,
        rustleVx: 0,
        rustleVy: 0,
        rustleRot: 0,
        rustleSpin: 0,
        tremorPhase: rand() * Math.PI * 2,
      });
    }

    return seeded;
  }

  function startRustle(leaf: RestingLeaf, breezeDir: number): void {
    if (leaf.state === 'rustling') return;
    leaf.state = 'rustling';
    const dir = breezeDir >= 0 ? 1 : -1;
    leaf.rustleVx = dir * (16 + Math.random() * 24) + (Math.random() - 0.5) * 8;
    leaf.rustleVy = -(8 + Math.random() * 14);
    leaf.rustleSpin = dir * (1.2 + Math.random() * 1.8);
  }

  function enforceRestingCap(target: LeafPileTarget, breezeDir: number): void {
    const restingOnly = target.resting.filter((leaf) => leaf.state === 'resting');
    if (restingOnly.length <= config.maxRestingLeaves) return;

    // Sort oldest first and rustle excess leaves off smoothly
    restingOnly.sort((a, b) => b.age - a.age);
    const excess = restingOnly.length - config.maxRestingLeaves;
    for (let i = 0; i < excess; i++) {
      const oldest = restingOnly[i];
      if (oldest) startRustle(oldest, breezeDir);
    }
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

  function updateTargetRects(refreshRadii = true): void {
    for (const entry of targets.values()) {
      const rect = getRelativeRect(entry.el, refreshRadii ? undefined : entry.rect);
      entry.rect = rect;
      if (!entry.seeded && options.seedInitialLeaves && rect.width >= 32) {
        entry.resting = seedRestingLeavesForTarget(rect, entry.seed);
        entry.seeded = true;
      }
      for (const leaf of entry.resting) {
        if (leaf.state !== 'resting') continue;
        const localX = leaf.u * rect.width;
        const retention = shoulderRetention(localX, rect.width, rect.radiusLeft, rect.radiusRight);
        if (retention <= 0.05) {
          startRustle(leaf, localX < rect.width * 0.5 ? -1 : 1);
        }
      }
    }
  }

  function syncTargets(): void {
    if (destroyed || typeof document === 'undefined') return;
    const scopeRoot: ParentNode = options.container ?? document;

    const matchedNodes = new Set<HTMLElement>(
      Array.from(scopeRoot.querySelectorAll<HTMLElement>(options.pileSelector)),
    );

    for (const [el] of targets) {
      if (!matchedNodes.has(el)) {
        resizeObserver?.unobserve(el);
        targets.delete(el);
      }
    }

    for (const el of matchedNodes) {
      if (!targets.has(el)) {
        const rect = getRelativeRect(el);
        const seed = nextTargetSeed;
        nextTargetSeed += 433;
        const canSeed = options.seedInitialLeaves && rect.width >= 32;
        const resting = canSeed ? seedRestingLeavesForTarget(rect, seed) : [];
        targets.set(el, { el, rect, resting, seed, seeded: canSeed });
        resizeObserver?.observe(el);
      }
    }

    updateTargetRects();
  }

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          measureBounds();
          updateTargetRects();
        })
      : null;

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
            if (rec.type === 'attributes') return true;
            const added = Array.from(rec.addedNodes);
            const removed = Array.from(rec.removedNodes);
            return [...added, ...removed].some(
              (node) =>
                node instanceof HTMLElement && !node.hasAttribute('data-solstice-leaves-canvas'),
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
      attributeFilter: ['data-leaf-pile', 'data-season-surface', 'data-theme', 'class'],
    });
  }

  function tryLandLeaf(leaf: FallingLeaf, lateralGust: number): boolean {
    if (config.maxRestingLeaves <= 0) return false;

    for (const target of targets.values()) {
      const { rect } = target;
      if (
        rect.width < 20 ||
        rect.top < -24 ||
        rect.top > height + 24 ||
        leaf.x < rect.left ||
        leaf.x > rect.left + rect.width
      ) {
        continue;
      }

      const localX = leaf.x - rect.left;
      const sample = sampleSurfaceBorder(rect, localX);
      const hitTop = sample.y - 2.5;
      const hitBottom = sample.y + 10.5;

      if (leaf.y < hitTop || leaf.y > hitBottom) continue;

      // Steep vertical corner shoulder: leaf deflects smoothly along the side instead of sticking
      if (sample.retention <= 0.05) {
        const dir = localX < rect.width * 0.5 ? -1 : 1;
        leaf.slideVx += dir * 32;
        leaf.x += dir * 2.4;
        return false;
      }

      // Keep motion airy: some leaves glide past while others settle gently along the edge
      if (Math.random() > sample.retention * 0.58) {
        if (Math.abs(sample.tangent) > 0.22) {
          const dir = sample.tangent < 0 ? -1 : 1;
          leaf.slideVx += dir * 22;
        }
        return false;
      }

      const u = localX / rect.width;
      const minGap = Math.max(10, Math.min(18, rect.width / (config.maxRestingLeaves * 2.2)));
      const hasNeighbor = target.resting.some(
        (other) => other.state === 'resting' && Math.abs(other.u - u) * rect.width < minGap,
      );
      if (hasNeighbor && target.resting.length >= Math.max(3, config.maxRestingLeaves * 0.5)) {
        return false;
      }

      const restingLeaf: RestingLeaf = {
        u,
        size: Math.min(12.2, Math.max(7.6, leaf.size * 0.94)),
        species: leaf.species,
        colorIdx: leaf.colorIdx,
        flipX: leaf.vx + lateralGust >= 0 ? 1 : -1,
        tiltJitter: (Math.random() - 0.5) * 0.11,
        squashY: 0.56 + Math.random() * 0.14,
        age: 0,
        lifespan: 18 + Math.random() * 16,
        opacity: 0.94,
        state: 'resting',
        rustleX: 0,
        rustleY: 0,
        rustleVx: 0,
        rustleVy: 0,
        rustleRot: 0,
        rustleSpin: 0,
        tremorPhase: Math.random() * Math.PI * 2,
      };

      target.resting.push(restingLeaf);
      enforceRestingCap(target, lateralGust || 1);
      return true;
    }

    return false;
  }

  function tick(now: number): void {
    if (!running || destroyed || !ctx) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const t = now * 0.001;
    const resolvedTheme = resolveTheme(options.theme, options.container);

    // Sync viewport-relative rects before collision & drawing for zero-frame scroll lock
    if (!isScoped && targets.size > 0) {
      updateTargetRects(false);
    }

    ctx.clearRect(0, 0, width, height);

    // Gentle wandering autumn breeze with occasional soft lateral gusts
    const gustWave = Math.sin(t * 0.27) * 0.55 + Math.sin(t * 0.63 + 1.4) * 0.45;
    const gustPulse = Math.max(0, Math.sin(t * 0.19 - 0.6)) ** 3;
    const lateralGust = (gustWave * 10 + gustPulse * 28) * config.wind;

    // 1. Update & render resting / rustling leaves along rounded borders
    for (const target of targets.values()) {
      const { rect } = target;
      if (rect.top < -48 || rect.top > height + 48 || rect.width < 16) continue;

      for (let i = target.resting.length - 1; i >= 0; i--) {
        const rl = target.resting[i];
        if (!rl) continue;

        rl.age += dt;
        const localX = rl.u * rect.width;
        const sample = sampleSurfaceBorder(rect, localX);

        if (rl.state === 'resting') {
          if (
            rl.age >= rl.lifespan ||
            (gustPulse > 0.55 && rl.age > 8 && Math.random() < dt * 0.5)
          ) {
            startRustle(rl, lateralGust || 1);
          }
        } else {
          rl.rustleVx += lateralGust * 0.35 * dt;
          rl.rustleVy += 18 * dt;
          rl.rustleX += rl.rustleVx * dt;
          rl.rustleY += rl.rustleVy * dt;
          rl.rustleRot += rl.rustleSpin * dt;
          rl.opacity -= dt * 0.72;
          if (rl.opacity <= 0.02) {
            target.resting.splice(i, 1);
            continue;
          }
        }

        const seatOffset = borderSeatOffset(
          localX,
          rect.width,
          rect.radiusLeft,
          rect.radiusRight,
          rl.size * 0.52,
        );
        const tremor =
          rl.state === 'resting' && gustPulse > 0.12
            ? Math.sin(t * 6.5 + rl.tremorPhase) * 0.038 * gustPulse * config.wind
            : 0;
        const liftDistance = rl.state === 'rustling' ? Math.hypot(rl.rustleX, rl.rustleY) : 0;

        drawRestingLeaf(ctx, {
          x: sample.x + rl.rustleX,
          y: sample.y + seatOffset + rl.rustleY,
          size: rl.size,
          species: rl.species,
          colorIdx: rl.colorIdx,
          tangentAngle: sample.tangent + rl.tiltJitter + tremor + rl.rustleRot,
          flipX: rl.flipX,
          squashY: rl.squashY,
          alpha: Math.max(0, Math.min(1, rl.opacity)),
          resolvedTheme,
          liftDistance,
        });
      }
    }

    // 2. Update & render airborne gliding leaves
    for (let i = 0; i < leaves.length; i++) {
      const leaf = leaves[i];
      if (!leaf) continue;

      const pendulumAngle = t * leaf.swayFreq + leaf.phase;
      const pendulumVx =
        Math.cos(pendulumAngle) * leaf.swayAmp * (0.65 + 0.35 * Math.min(2.5, config.wind));
      const pendulumLift = Math.abs(Math.sin(pendulumAngle));
      const effectiveVy = leaf.vy * (0.72 + 0.36 * (1 - pendulumLift)) * config.speed;

      const totalVx = leaf.vx + pendulumVx + lateralGust + leaf.slideVx;
      leaf.slideVx *= Math.exp(-3.6 * dt);

      leaf.x += totalVx * dt;
      leaf.y += effectiveVy * dt;

      if (tryLandLeaf(leaf, lateralGust)) {
        leaves[i] = createFallingLeaf(false);
        continue;
      }

      if (leaf.y > height + 24) {
        leaves[i] = createFallingLeaf(false);
        continue;
      }
      if (leaf.x < -24) leaf.x = width + 20;
      if (leaf.x > width + 24) leaf.x = -20;

      // Bank into the glide direction coupled with pendulum oscillation
      const bankAngle =
        Math.atan2(totalVx * 0.42, Math.max(18, effectiveVy)) * 0.82 +
        Math.sin(pendulumAngle) * 0.32 +
        leaf.baseTilt;
      const pitchCos = Math.cos(t * leaf.pitchFreq + leaf.pitchPhase);

      drawFallingLeaf(ctx, {
        x: leaf.x,
        y: leaf.y,
        size: leaf.size,
        species: leaf.species,
        colorIdx: leaf.colorIdx,
        rotation: bankAngle,
        pitchCos,
        alpha: leaf.alpha,
        resolvedTheme,
      });
    }

    rafId = requestAnimationFrame(tick);
  }

  function pauseEngine(): void {
    if (!running) return;
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (canvas) {
      canvas.style.opacity = '0';
    }
  }

  function start(): void {
    if (destroyed) return;
    wantRunning = true;
    if (running) return;
    if (options.respectReducedMotion && prefersReducedMotion()) return;
    if (!isWithinDateWindow(options.activeWindow)) return;

    running = true;
    measureBounds();
    syncTargets();
    ensureLeafCount(config.density, leaves.length === 0);

    if (canvas) {
      canvas.style.opacity = '1';
    }

    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stop(): void {
    wantRunning = false;
    pauseEngine();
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
    for (const entry of targets.values()) {
      entry.resting = [];
      entry.seeded = true;
    }
    leaves.length = 0;
    ensureLeafCount(config.density, true);
  }

  function updateOptions(partial: Partial<Omit<AutumnLeavesOptions, 'container'>>): void {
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
    if ('wind' in partial) {
      options.wind = partial.wind;
    }
    if ('maxRestingLeaves' in partial) {
      options.maxRestingLeaves = partial.maxRestingLeaves;
    }
    if ('cornerInset' in partial && partial.cornerInset !== undefined) {
      options.cornerInset = partial.cornerInset;
    }
    if ('seedInitialLeaves' in partial && partial.seedInitialLeaves !== undefined) {
      options.seedInitialLeaves = partial.seedInitialLeaves;
    }
    if ('pileSelector' in partial && partial.pileSelector !== undefined) {
      options.pileSelector = partial.pileSelector;
      syncTargets();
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

    config = resolveAutumnConfig(options);
    ensureLeafCount(config.density, true);

    for (const target of targets.values()) {
      enforceRestingCap(target, 1);
    }

    // Re-evaluate activeWindow gating cleanly
    const inWindow = isWithinDateWindow(options.activeWindow);
    if (running && !inWindow) {
      pauseEngine();
    } else if (!running && wantRunning && inWindow) {
      start();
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
    targets.clear();
    leaves.length = 0;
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
