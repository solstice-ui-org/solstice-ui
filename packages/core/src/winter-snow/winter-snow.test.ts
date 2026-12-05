import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  borderArcDrop,
  createHeightfield,
  createWinterSnow,
  depositSnowAt,
  edgeTaper,
  resampleHeightfield,
  resolveWinterSnowOptions,
  shoulderRetention,
  shouldFlakePassThrough,
  WINTER_SNOW_PRESETS,
} from './index';

describe('winter-snow rounded border geometry & physics', () => {
  it('computes exact circular arc drop along rounded corners and 0 on flat top', () => {
    expect(borderArcDrop(0, 300, 22, 22)).toBeCloseTo(22, 3);
    expect(borderArcDrop(22, 300, 22, 22)).toBeCloseTo(0, 3);
    expect(borderArcDrop(150, 300, 22, 22)).toBe(0);
    expect(borderArcDrop(278, 300, 22, 22)).toBeCloseTo(0, 3);
    expect(borderArcDrop(300, 300, 22, 22)).toBeCloseTo(22, 3);
    // Mid-shoulder drop matches circular geometry: R - sqrt(R^2 - (R-x)^2)
    expect(borderArcDrop(11, 300, 22, 22)).toBeCloseTo(22 - Math.sqrt(22 * 22 - 11 * 11), 3);
  });

  it('pinches snow retention smoothly to zero on steep rounded edges', () => {
    expect(shoulderRetention(0, 300, 22, 22)).toBe(0);
    expect(shoulderRetention(3, 300, 22, 22)).toBe(0);
    expect(shoulderRetention(150, 300, 22, 22)).toBe(1);
    expect(shoulderRetention(297, 300, 22, 22)).toBe(0);
    expect(edgeTaper(150, 300, 18)).toBe(1);
  });

  it('accumulates snow with natural undulating relief instead of flat-topping', () => {
    const heights = createHeightfield(200, 2, 9.5, false, 1337);
    expect(heights[50]).toBe(0);

    for (let x = 20; x <= 180; x += 2) {
      for (let k = 0; k < 25; k++) {
        depositSnowAt(heights, x, 1.8, 2, 9.5, 1337);
      }
    }

    const interior = Array.from(heights.slice(15, 85));
    const minH = Math.min(...interior);
    const maxH = Math.max(...interior);
    expect(maxH).toBeGreaterThan(5);
    expect(maxH).toBeLessThanOrEqual(9.5 * 1.05);
    // Natural wind-sculpted relief has clear peak-to-valley variance
    expect(maxH - minH).toBeGreaterThan(1.2);
  });

  it('resamples accumulated snow proportionally on resize', () => {
    const prev = createHeightfield(120, 2, 9.5, true);
    const next = resampleHeightfield(prev, 80);
    expect(next.length).toBe(80);
    expect(next[40]).toBeGreaterThan(0);
  });
});

describe('createWinterSnow lifecycle', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('mounts scoped snow and frost canvases and cleans them up on destroy', () => {
    const stage = document.createElement('div');
    const card = document.createElement('div');
    card.setAttribute('data-snow-pile', '');
    card.setAttribute('data-snow-frost', 'medium');
    stage.appendChild(card);
    document.body.appendChild(stage);

    const controller = createWinterSnow({
      container: stage,
      respectReducedMotion: false,
    });

    expect(stage.querySelectorAll('[data-solstice-snow-canvas]').length).toBe(1);
    expect(card.querySelectorAll('[data-solstice-frost-canvas]').length).toBe(1);

    controller.start();
    expect(controller.isRunning()).toBe(true);

    controller.toggle(false);
    expect(controller.isRunning()).toBe(false);

    controller.destroy();
    expect(stage.querySelectorAll('[data-solstice-snow-canvas]').length).toBe(0);
    expect(card.querySelectorAll('[data-solstice-frost-canvas]').length).toBe(0);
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

    const controller = createWinterSnow({ respectReducedMotion: true });
    controller.start();
    expect(controller.isRunning()).toBe(false);
    controller.destroy();
  });

  it('resolves seasonal presets and allows explicit numeric overrides', () => {
    expect(WINTER_SNOW_PRESETS.subtle).toEqual({
      density: 46,
      speed: 0.85,
      maxPileHeight: 5.5,
      frostIntensity: 'light',
    });
    expect(WINTER_SNOW_PRESETS.balanced).toEqual({
      density: 85,
      speed: 1,
      maxPileHeight: 9.5,
      frostIntensity: 'medium',
    });
    expect(WINTER_SNOW_PRESETS.festive).toEqual({
      density: 150,
      speed: 1.25,
      maxPileHeight: 13,
      frostIntensity: 'heavy',
    });

    const subtle = resolveWinterSnowOptions({ preset: 'subtle' });
    expect(subtle.density).toBe(46);
    expect(subtle.speed).toBe(0.85);
    expect(subtle.maxPileHeight).toBe(5.5);
    expect(subtle.frostIntensity).toBe('light');

    const overridden = resolveWinterSnowOptions({
      preset: 'subtle',
      density: 120,
      maxPileHeight: 0,
    });
    expect(overridden.density).toBe(120);
    expect(overridden.speed).toBe(0.85);
    expect(overridden.maxPileHeight).toBe(0);
    expect(overridden.frostIntensity).toBe('light');

    const festiveOverride = resolveWinterSnowOptions({
      preset: 'festive',
      frostIntensity: 'none',
    });
    expect(festiveOverride.density).toBe(150);
    expect(festiveOverride.frostIntensity).toBe('none');
  });

  it('stays silent outside activeWindow and responds to updateOptions({ activeWindow })', () => {
    vi.useFakeTimers();
    try {
      // July 15: outside 12-01..01-01
      vi.setSystemTime(new Date(2026, 6, 15, 12, 0, 0));

      const stage = document.createElement('div');
      document.body.appendChild(stage);

      const controller = createWinterSnow({
        container: stage,
        respectReducedMotion: false,
        activeWindow: { from: '12-01', to: '01-01' },
      });

      const canvas = stage.querySelector<HTMLCanvasElement>('[data-solstice-snow-canvas]');
      expect(canvas).not.toBeNull();

      controller.start();
      expect(controller.isRunning()).toBe(false);
      expect(canvas?.style.opacity).toBe('0');

      // Moving activeWindow to include July 15 activates since start() was requested
      controller.updateOptions({ activeWindow: { from: '07-01', to: '07-31' } });
      expect(controller.isRunning()).toBe(true);
      expect(canvas?.style.opacity).toBe('1');

      // Switching back to an out-of-range window pauses cleanly
      controller.updateOptions({ activeWindow: { from: '12-01', to: '01-01' } });
      expect(controller.isRunning()).toBe(false);
      expect(canvas?.style.opacity).toBe('0');

      // Clearing activeWindow resumes since stop() was not explicitly called
      controller.updateOptions({ activeWindow: undefined });
      expect(controller.isRunning()).toBe(true);

      // After explicit stop(), changing activeWindow does not auto-start
      controller.stop();
      expect(controller.isRunning()).toBe(false);
      controller.updateOptions({ activeWindow: { from: '07-01', to: '07-31' } });
      expect(controller.isRunning()).toBe(false);

      controller.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('activates cleanly inside a cross-year activeWindow', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 11, 25, 12, 0, 0)); // Dec 25

      const stage = document.createElement('div');
      document.body.appendChild(stage);

      const controller = createWinterSnow({
        container: stage,
        preset: 'subtle',
        respectReducedMotion: false,
        activeWindow: { from: '12-01', to: '01-01' },
      });

      controller.start();
      expect(controller.isRunning()).toBe(true);

      controller.updateOptions({ preset: 'festive' });
      expect(controller.isRunning()).toBe(true);

      controller.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('prevents umbrella shadowing on stacked targets via deterministic per-(flake, target) pass-through', () => {
    // Scoped single-target mode keeps 100% catch rate
    expect(shouldFlakePassThrough(1, 1337, false, 0.5)).toBe(false);

    // Same (flake, target) stays stable across frames inside a collision band
    const first = shouldFlakePassThrough(42, 1337, true, 0);
    expect(shouldFlakePassThrough(42, 1337, true, 0)).toBe(first);

    let passedUpper = 0;
    let passedUpperFull = 0;
    let landedLowerAfterPassingUpper = 0;
    const total = 1000;

    for (let id = 1; id <= total; id++) {
      const passesUpperFresh = shouldFlakePassThrough(id, 1337, true, 0);
      if (passesUpperFresh) {
        passedUpper++;
        if (!shouldFlakePassThrough(id, 1337 + 389, true, 0)) {
          landedLowerAfterPassingUpper++;
        }
      }
      if (shouldFlakePassThrough(id, 1337, true, 1)) {
        passedUpperFull++;
      }
    }

    // ~48% pass through fresh upper card, ~68% once filled
    expect(passedUpper / total).toBeGreaterThan(0.4);
    expect(passedUpper / total).toBeLessThan(0.56);
    expect(passedUpperFull / total).toBeGreaterThan(0.6);
    expect(passedUpperFull / total).toBeLessThan(0.76);
    // Lower stacked card receives independent landings from flakes passing the upper card
    expect(landedLowerAfterPassingUpper / passedUpper).toBeGreaterThan(0.42);
    expect(landedLowerAfterPassingUpper / passedUpper).toBeLessThan(0.62);
  });

  it('refreshes target rects inside tick() for full-viewport mode (zero-frame scroll lag)', () => {
    const card = document.createElement('div');
    card.setAttribute('data-snow-pile', '');
    document.body.appendChild(card);

    const rectSpy = vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({
      left: 40,
      top: 200,
      width: 300,
      height: 120,
      right: 340,
      bottom: 320,
      x: 40,
      y: 200,
      toJSON: () => ({}),
    });

    let scheduledFrame: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      scheduledFrame = cb;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    // Stub 2D canvas context so tick() executes in happy-dom
    const mockGradient = { addColorStop: vi.fn() };
    const mockCtx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      stroke: vi.fn(),
      createLinearGradient: vi.fn(() => mockGradient),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineJoin: 'round',
      lineCap: 'round',
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(mockCtx);

    const controller = createWinterSnow({
      respectReducedMotion: false,
      density: 10,
    });
    controller.start();

    const callsBeforeTick = rectSpy.mock.calls.length;
    expect(scheduledFrame).not.toBeNull();
    (scheduledFrame as FrameRequestCallback | null)?.(performance.now() + 16);

    expect(rectSpy.mock.calls.length).toBeGreaterThan(callsBeforeTick);
    controller.destroy();
  });

  it('defaults pileSelector to include [data-season-surface] alongside [data-snow-pile]', () => {
    const resolved = resolveWinterSnowOptions();
    expect(resolved.pileSelector).toBe('[data-snow-pile], [data-season-surface]');

    const stage = document.createElement('div');
    const sharedSurface = document.createElement('div');
    sharedSurface.setAttribute('data-season-surface', '');
    stage.appendChild(sharedSurface);
    document.body.appendChild(stage);

    const rectSpy = vi.spyOn(sharedSurface, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 120,
      width: 240,
      height: 90,
      right: 240,
      bottom: 210,
      x: 0,
      y: 120,
      toJSON: () => ({}),
    });

    const controller = createWinterSnow({ container: stage, respectReducedMotion: false });
    expect(rectSpy).toHaveBeenCalled();
    controller.destroy();
  });
});
