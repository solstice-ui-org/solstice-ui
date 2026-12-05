import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type AttractRect,
  computeAttractAnchor,
  computeFireflyGlow,
  computePointerRepulsion,
  createFireflyParticle,
  createSummerFireflies,
  resolveFireflyConfig,
  stepFireflyMotion,
} from './index';

describe('summer-fireflies bioluminescence & motion math', () => {
  it('computes a smooth bounded periodic bioluminescence breathing curve', () => {
    const cycle = 4;
    const minGlow = 0.14;
    let minObserved = 1;
    let maxObserved = 0;

    for (let step = 0; step <= 200; step++) {
      const t = (step / 200) * cycle;
      const glow = computeFireflyGlow(t, 0, cycle, minGlow);
      expect(glow).toBeGreaterThanOrEqual(minGlow);
      expect(glow).toBeLessThanOrEqual(1);
      minObserved = Math.min(minObserved, glow);
      maxObserved = Math.max(maxObserved, glow);
    }

    // Reaches quiet resting ember trough and bright crest
    expect(minObserved).toBeCloseTo(minGlow, 3);
    expect(maxObserved).toBeGreaterThan(0.95);

    // Strictly periodic across one full cycle
    expect(computeFireflyGlow(0.75, 1.2, cycle, minGlow)).toBeCloseTo(
      computeFireflyGlow(0.75 + cycle, 1.2, cycle, minGlow),
      5,
    );

    // Distinct phases yield asynchronous firefly brightness at the same timestamp
    const a = computeFireflyGlow(1.1, 0, cycle, minGlow);
    const b = computeFireflyGlow(1.1, Math.PI, cycle, minGlow);
    expect(Math.abs(a - b)).toBeGreaterThan(0.2);
  });

  it('positions surface-affinity anchors along top rim and upper corners above inner card text', () => {
    const rect: AttractRect = {
      left: 100,
      top: 180,
      width: 400,
      height: 160,
      radiusLeft: 20,
      radiusRight: 20,
    };

    for (let t = 0; t < 12; t += 0.7) {
      const topLeft = computeAttractAnchor(rect, 'top-left', 0.5, t, 0.3, 1.1);
      const topRight = computeAttractAnchor(rect, 'top-right', 0.5, t, 0.9, 2.2);
      const topRim = computeAttractAnchor(rect, 'top-rim', 0.5, t, 1.4, 0.6);

      // Anchors stay hovering near the crown/corners and never plunge into inner text center
      expect(topLeft.y).toBeLessThan(rect.top + 4);
      expect(topRight.y).toBeLessThan(rect.top + 4);
      expect(topRim.y).toBeLessThan(rect.top + 4);

      expect(topLeft.x).toBeLessThan(rect.left + 40);
      expect(topRight.x).toBeGreaterThan(rect.left + rect.width - 40);
      expect(topRim.x).toBeGreaterThan(rect.left);
      expect(topRim.x).toBeLessThan(rect.left + rect.width);
    }
  });

  it('computes smooth pointer-parting repulsion inside radius and zero outside', () => {
    const far = computePointerRepulsion(260, 100, 100, 100, 110, 140);
    expect(far).toEqual({ fx: 0, fy: 0, proximity: 0 });

    const mid = computePointerRepulsion(155, 100, 100, 100, 110, 140, 1);
    const near = computePointerRepulsion(120, 100, 100, 100, 110, 140, 1);

    // Pushes away along +x when particle is to the right of pointer, stronger when closer
    expect(mid.fx).toBeGreaterThan(0);
    expect(near.fx).toBeGreaterThan(mid.fx);
    expect(near.proximity).toBeGreaterThan(mid.proximity);
    expect(near.proximity).toBeLessThanOrEqual(1);
  });

  it('resolves preset profiles cleanly while honoring explicit overrides', () => {
    const subtle = resolveFireflyConfig({ preset: 'subtle' });
    const balanced = resolveFireflyConfig({ preset: 'balanced' });
    const festive = resolveFireflyConfig({ preset: 'festive' });

    expect(subtle.density).toBeLessThan(balanced.density);
    expect(balanced.density).toBeLessThan(festive.density);
    expect(subtle.glowRadius).toBeLessThan(festive.glowRadius);

    const overridden = resolveFireflyConfig({
      preset: 'subtle',
      density: 42,
      speed: 1.5,
      glowRadius: 24,
    });
    expect(overridden.density).toBe(42);
    expect(overridden.speed).toBe(1.5);
    expect(overridden.glowRadius).toBe(24);
  });

  it('steers fireflies along smooth curved motion and nudges attracted ones above card copy', () => {
    const rect: AttractRect = {
      left: 80,
      top: 140,
      width: 320,
      height: 120,
      radiusLeft: 18,
      radiusRight: 18,
    };
    const particle = createFireflyParticle(600, 400, [rect], 1, () => 0.5);
    particle.x = 240;
    particle.y = 190; // Start inside card interior
    particle.vx = 0;
    particle.vy = 0;
    particle.targetIndex = 0;
    particle.zone = 'top-rim';

    for (let i = 0; i < 40; i++) {
      stepFireflyMotion(particle, {
        dt: 0.03,
        timeSec: i * 0.03,
        width: 600,
        height: 400,
        speed: 1,
        targetRects: [rect],
        pointer: null,
        interactive: true,
      });
    }

    // Attracted firefly lifts smoothly upward out of the card's text interior toward the top rim
    expect(particle.y).toBeLessThan(150);
  });
});

describe('createSummerFireflies lifecycle & gating', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('mounts a non-interactive canvas overlay, toggles cleanly, and removes all nodes on destroy', () => {
    const stage = document.createElement('div');
    const card = document.createElement('div');
    card.setAttribute('data-firefly-attract', '');
    stage.appendChild(card);
    document.body.appendChild(stage);

    const controller = createSummerFireflies({
      container: stage,
      preset: 'balanced',
      respectReducedMotion: false,
    });

    const canvas = stage.querySelector<HTMLCanvasElement>('[data-solstice-fireflies-canvas]');
    expect(canvas).not.toBeNull();
    expect(canvas?.getAttribute('aria-hidden')).toBe('true');
    expect(canvas?.style.pointerEvents).toBe('none');

    controller.start();
    expect(controller.isRunning()).toBe(true);
    expect(canvas?.style.opacity).toBe('1');

    controller.updateOptions({ preset: 'festive', glowRadius: 24, interactive: false });
    controller.reset();
    controller.syncTargets();
    expect(controller.isRunning()).toBe(true);

    expect(controller.toggle(false)).toBe(false);
    expect(controller.isRunning()).toBe(false);
    expect(canvas?.style.opacity).toBe('0');

    controller.destroy();
    expect(stage.querySelectorAll('[data-solstice-fireflies-canvas]').length).toBe(0);

    // Calling start after destroy is a safe no-op
    controller.start();
    expect(controller.isRunning()).toBe(false);
  });

  it('respects prefers-reduced-motion when enabled', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('prefers-reduced-motion'),
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        }) as unknown as MediaQueryList,
    );

    const guarded = createSummerFireflies({ respectReducedMotion: true });
    guarded.start();
    expect(guarded.isRunning()).toBe(false);
    guarded.destroy();

    const forced = createSummerFireflies({ respectReducedMotion: false });
    forced.start();
    expect(forced.isRunning()).toBe(true);
    forced.destroy();
  });

  it('gates activation using activeWindow dates and stops when updated outside window', () => {
    vi.useFakeTimers();
    // Mid-summer date: July 20
    vi.setSystemTime(new Date(2026, 6, 20, 21, 0, 0));

    const summerOnly = createSummerFireflies({
      respectReducedMotion: false,
      activeWindow: { from: '06-15', to: '08-31' },
    });
    summerOnly.start();
    expect(summerOnly.isRunning()).toBe(true);

    // Switching activeWindow to winter immediately pauses the running engine
    summerOnly.updateOptions({ activeWindow: { from: '12-01', to: '02-15' } });
    expect(summerOnly.isRunning()).toBe(false);

    // Attempting to start while outside activeWindow stays inactive
    summerOnly.start();
    expect(summerOnly.isRunning()).toBe(false);
    summerOnly.destroy();

    // Outside window from initial mount
    vi.setSystemTime(new Date(2026, 0, 15, 21, 0, 0));
    const gatedOut = createSummerFireflies({
      respectReducedMotion: false,
      activeWindow: { from: '06-15', to: '08-31' },
    });
    gatedOut.start();
    expect(gatedOut.isRunning()).toBe(false);
    gatedOut.destroy();
  });
});
