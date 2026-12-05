import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AUTUMN_PRESETS,
  borderArcDrop,
  borderArcTangent,
  borderSeatOffset,
  createAutumnLeaves,
  MAX_REST_SLOPE_RAD,
  resolveAutumnConfig,
  sampleSurfaceBorder,
  shoulderRetention,
} from './index';

describe('autumn-leaves rounded border arc & tangent geometry', () => {
  it('computes exact circular arc drop along rounded shoulders and 0 across the flat top', () => {
    expect(borderArcDrop(0, 320, 22, 22)).toBeCloseTo(22, 3);
    expect(borderArcDrop(22, 320, 22, 22)).toBeCloseTo(0, 3);
    expect(borderArcDrop(160, 320, 22, 22)).toBe(0);
    expect(borderArcDrop(298, 320, 22, 22)).toBeCloseTo(0, 3);
    expect(borderArcDrop(320, 320, 22, 22)).toBeCloseTo(22, 3);
    expect(borderArcDrop(11, 320, 22, 22)).toBeCloseTo(22 - Math.sqrt(22 * 22 - 11 * 11), 4);
  });

  it('computes exact tangent slope angle with matching left/right symmetry', () => {
    // Flat middle has zero slope
    expect(borderArcTangent(160, 320, 22, 22)).toBe(0);
    expect(borderArcTangent(22, 320, 22, 22)).toBe(0);
    expect(borderArcTangent(298, 320, 22, 22)).toBe(0);

    // Outer vertical edges reach -PI/2 (left) and +PI/2 (right)
    expect(borderArcTangent(0, 320, 22, 22)).toBeCloseTo(-Math.PI / 2, 4);
    expect(borderArcTangent(320, 320, 22, 22)).toBeCloseTo(Math.PI / 2, 4);

    // At dx = R/2 on the left arc (localX = 11), sin(theta) = -0.5 => theta = -PI/6 (-30 deg)
    const leftMid = borderArcTangent(11, 320, 22, 22);
    const rightMid = borderArcTangent(309, 320, 22, 22);
    expect(leftMid).toBeCloseTo(-Math.PI / 6, 4);
    expect(rightMid).toBeCloseTo(Math.PI / 6, 4);
    expect(leftMid).toBeCloseTo(-rightMid, 6);
  });

  it('sheds leaves cleanly on steep vertical corners while retaining them on flat & gentle arcs', () => {
    // Steep outer corners (slope >= MAX_REST_SLOPE_RAD) have 0 retention
    expect(shoulderRetention(0, 320, 22, 22)).toBe(0);
    expect(shoulderRetention(4, 320, 22, 22)).toBe(0);
    expect(shoulderRetention(316, 320, 22, 22)).toBe(0);

    // Flat top retains freely
    expect(shoulderRetention(160, 320, 22, 22)).toBe(1);

    // Gentle upper curve (localX = 14 => dx = 8, angle ~ -21 deg) retains smoothly
    const gentleRetention = shoulderRetention(14, 320, 22, 22);
    expect(gentleRetention).toBeGreaterThan(0.5);
    expect(gentleRetention).toBeLessThanOrEqual(1);

    // Sample helper bundles drop, tangent, and retention consistently
    const sample = sampleSurfaceBorder(
      { left: 40, top: 100, width: 320, radiusLeft: 22, radiusRight: 22 },
      11,
    );
    expect(sample.x).toBe(51);
    expect(sample.y).toBeCloseTo(100 + borderArcDrop(11, 320, 22, 22), 4);
    expect(sample.tangent).toBeCloseTo(-Math.PI / 6, 4);
    expect(Math.abs(sample.tangent)).toBeLessThan(MAX_REST_SLOPE_RAD);

    // Seat offset adds chord compensation on curved shoulders and stays tight on flat edges
    const flatSeat = borderSeatOffset(160, 320, 22, 22, 5.5);
    const cornerSeat = borderSeatOffset(14, 320, 22, 22, 5.5);
    expect(flatSeat).toBeCloseTo(0.85, 3);
    expect(cornerSeat).toBeGreaterThan(flatSeat);
  });

  it('resolves presets and lets explicit numeric overrides take precedence', () => {
    expect(resolveAutumnConfig({ preset: 'subtle' })).toEqual(AUTUMN_PRESETS.subtle);
    expect(resolveAutumnConfig({ preset: 'festive' })).toEqual(AUTUMN_PRESETS.festive);
    expect(resolveAutumnConfig({ preset: 'subtle', density: 42, maxRestingLeaves: 15 })).toEqual({
      density: 42,
      speed: AUTUMN_PRESETS.subtle.speed,
      wind: AUTUMN_PRESETS.subtle.wind,
      maxRestingLeaves: 15,
    });
  });
});

describe('createAutumnLeaves lifecycle & gating', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('mounts scoped canvas, tracks data-leaf-pile and data-season-surface, and cleans up on destroy', () => {
    const stage = document.createElement('div');
    const cardA = document.createElement('div');
    cardA.setAttribute('data-leaf-pile', '');
    const cardB = document.createElement('div');
    cardB.setAttribute('data-season-surface', '');
    stage.append(cardA, cardB);
    document.body.appendChild(stage);

    const controller = createAutumnLeaves({
      container: stage,
      preset: 'balanced',
      respectReducedMotion: false,
    });

    expect(stage.querySelectorAll('[data-solstice-leaves-canvas]').length).toBe(1);

    controller.start();
    expect(controller.isRunning()).toBe(true);

    controller.toggle(false);
    expect(controller.isRunning()).toBe(false);

    controller.toggle(true);
    expect(controller.isRunning()).toBe(true);

    controller.reset();
    controller.syncTargets();
    expect(controller.isRunning()).toBe(true);

    controller.destroy();
    expect(controller.isRunning()).toBe(false);
    expect(stage.querySelectorAll('[data-solstice-leaves-canvas]').length).toBe(0);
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

    const controller = createAutumnLeaves({ respectReducedMotion: true });
    controller.start();
    expect(controller.isRunning()).toBe(false);
    controller.destroy();
  });

  it('gates animation cleanly based on activeWindow and responds to updateOptions', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 15, 12, 0, 0)); // June 15 (outside autumn)

    const controller = createAutumnLeaves({
      activeWindow: { from: '09-22', to: '11-25' },
      respectReducedMotion: false,
    });

    controller.start();
    expect(controller.isRunning()).toBe(false);

    // Updating window to include June 15 resumes automatically since start() was requested
    controller.updateOptions({ activeWindow: { from: '06-01', to: '06-30' } });
    expect(controller.isRunning()).toBe(true);

    // Updating back outside the window pauses cleanly
    controller.updateOptions({ activeWindow: { from: '09-22', to: '11-25' } });
    expect(controller.isRunning()).toBe(false);

    controller.destroy();
  });

  it('pauses rAF on visibilitychange when hidden and resumes when visible again', () => {
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');

    const controller = createAutumnLeaves({ respectReducedMotion: false });
    controller.start();
    const initialRafCalls = rafSpy.mock.calls.length;
    expect(initialRafCalls).toBeGreaterThanOrEqual(1);

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(cancelSpy).toHaveBeenCalled();

    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(rafSpy.mock.calls.length).toBeGreaterThan(initialRafCalls);

    controller.destroy();
  });

  it('refreshes target bounds synchronously in tick() when unscoped without re-reading computed styles', () => {
    const card = document.createElement('div');
    card.setAttribute('data-leaf-pile', '');
    document.body.appendChild(card);

    let currentTop = 240;
    const rectSpy = vi.spyOn(card, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          left: 40,
          top: currentTop,
          right: 360,
          bottom: currentTop + 120,
          width: 320,
          height: 120,
          x: 40,
          y: currentTop,
          toJSON: () => ({}),
        }) as DOMRect,
    );

    const mockCtx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      ellipse: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      globalAlpha: 1,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineJoin: 'miter',
      lineCap: 'butt',
    } as unknown as CanvasRenderingContext2D;

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(mockCtx);

    const styleSpy = vi.spyOn(window, 'getComputedStyle');
    let scheduledTick: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      scheduledTick = cb;
      return 1;
    });

    const controller = createAutumnLeaves({ respectReducedMotion: false });
    controller.start();

    const styleCallsAfterStart = styleSpy.mock.calls.length;
    const rectCallsAfterStart = rectSpy.mock.calls.length;

    // Simulate page scroll and step one frame
    currentTop = 120;
    expect(scheduledTick).not.toBeNull();
    (scheduledTick as FrameRequestCallback | null)?.(performance.now() + 16);

    expect(rectSpy.mock.calls.length).toBeGreaterThan(rectCallsAfterStart);
    expect(styleSpy.mock.calls.length).toBe(styleCallsAfterStart);

    controller.destroy();
  });
});
