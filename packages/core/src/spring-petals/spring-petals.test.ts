import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeRestingPetalPlacement,
  createSpringPetals,
  parsePetalGlowIntensity,
  petalBorderArcDrop,
  petalBorderSlopeAngle,
  petalShoulderRetention,
  SPRING_PETAL_PRESETS,
} from './index';

describe('spring-petals rounded border arc & tangent geometry', () => {
  it('computes exact circular arc drop along rounded corners and 0 on flat top', () => {
    expect(petalBorderArcDrop(0, 320, 22, 22)).toBeCloseTo(22, 3);
    expect(petalBorderArcDrop(22, 320, 22, 22)).toBeCloseTo(0, 3);
    expect(petalBorderArcDrop(160, 320, 22, 22)).toBe(0);
    expect(petalBorderArcDrop(298, 320, 22, 22)).toBeCloseTo(0, 3);
    expect(petalBorderArcDrop(320, 320, 22, 22)).toBeCloseTo(22, 3);
    expect(petalBorderArcDrop(11, 320, 22, 22)).toBeCloseTo(22 - Math.sqrt(22 * 22 - 11 * 11), 3);
  });

  it('computes exact tangent slope angles for flush petal alignment on curved corners', () => {
    const r = 24;
    const width = 300;
    const fortyFiveOffset = r * (1 - Math.SQRT1_2);

    expect(petalBorderSlopeAngle(150, width, r, r)).toBe(0);
    expect(petalBorderSlopeAngle(r, width, r, r)).toBeCloseTo(0, 5);
    expect(petalBorderSlopeAngle(width - r, width, r, r)).toBeCloseTo(0, 5);

    // Left shoulder rises upward-right => negative tangent angle
    expect(petalBorderSlopeAngle(fortyFiveOffset, width, r, r)).toBeCloseTo(-Math.PI / 4, 4);
    expect(petalBorderSlopeAngle(0, width, r, r)).toBeCloseTo(-Math.PI / 2, 4);

    // Right shoulder descends downward-right => positive tangent angle
    expect(petalBorderSlopeAngle(width - fortyFiveOffset, width, r, r)).toBeCloseTo(Math.PI / 4, 4);
    expect(petalBorderSlopeAngle(width, width, r, r)).toBeCloseTo(Math.PI / 2, 4);
  });

  it('pinches resting retention smoothly to zero on steep corner flanks and sharp tips', () => {
    expect(petalShoulderRetention(0, 300, 22, 22)).toBe(0);
    expect(petalShoulderRetention(4, 300, 22, 22)).toBe(0);
    expect(petalShoulderRetention(150, 300, 22, 22)).toBe(1);
    expect(petalShoulderRetention(296, 300, 22, 22)).toBe(0);

    const placement = computeRestingPetalPlacement(12, {
      left: 40,
      top: 100,
      width: 300,
      radiusLeft: 22,
      radiusRight: 22,
    });
    expect(placement.x).toBe(52);
    expect(placement.y).toBeCloseTo(100 + petalBorderArcDrop(12, 300, 22, 22) + 0.6, 4);
    expect(placement.angle).toBeLessThan(0);
    expect(placement.retention).toBeGreaterThan(0);
  });

  it('parses petal glow intensity attributes with clean fallback', () => {
    expect(parsePetalGlowIntensity('none', 'light')).toBe('none');
    expect(parsePetalGlowIntensity('light', 'medium')).toBe('light');
    expect(parsePetalGlowIntensity('medium', 'light')).toBe('medium');
    expect(parsePetalGlowIntensity('', 'light')).toBe('light');
    expect(parsePetalGlowIntensity('heavy', 'medium')).toBe('medium');
    expect(parsePetalGlowIntensity(null, 'light')).toBe('light');
  });

  it('orders seasonal presets monotonically from subtle to festive within tasteful caps', () => {
    expect(SPRING_PETAL_PRESETS.subtle.density).toBeLessThan(SPRING_PETAL_PRESETS.balanced.density);
    expect(SPRING_PETAL_PRESETS.balanced.density).toBeLessThan(
      SPRING_PETAL_PRESETS.festive.density,
    );
    expect(SPRING_PETAL_PRESETS.festive.restingPetals).toBeLessThanOrEqual(14);
  });
});

describe('createSpringPetals lifecycle & gating', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('mounts scoped petal & glow canvases, supports toggle/update/reset, and cleans up on destroy', () => {
    const stage = document.createElement('div');
    const card = document.createElement('div');
    card.setAttribute('data-petal-rest', '');
    card.setAttribute('data-petal-glow', 'light');
    const sharedSurface = document.createElement('div');
    sharedSurface.setAttribute('data-season-surface', '');
    stage.appendChild(card);
    stage.appendChild(sharedSurface);
    document.body.appendChild(stage);

    const controller = createSpringPetals({
      container: stage,
      preset: 'subtle',
      respectReducedMotion: false,
    });

    expect(stage.querySelectorAll('[data-solstice-petal-canvas]').length).toBe(1);
    expect(card.querySelectorAll('[data-solstice-petal-glow-canvas]').length).toBe(1);

    controller.start();
    expect(controller.isRunning()).toBe(true);

    controller.updateOptions({ preset: 'festive', glowIntensity: 'medium' });
    controller.reset();
    expect(controller.isRunning()).toBe(true);

    expect(controller.toggle(false)).toBe(false);
    expect(controller.isRunning()).toBe(false);

    expect(controller.toggle(true)).toBe(true);
    expect(controller.isRunning()).toBe(true);

    controller.destroy();
    expect(controller.isRunning()).toBe(false);
    expect(stage.querySelectorAll('[data-solstice-petal-canvas]').length).toBe(0);
    expect(card.querySelectorAll('[data-solstice-petal-glow-canvas]').length).toBe(0);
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

    const controller = createSpringPetals({ respectReducedMotion: true });
    controller.start();
    expect(controller.isRunning()).toBe(false);
    controller.destroy();
  });

  it('gates activation using activeWindow and stops when updated outside window', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 3, 2, 12, 0, 0)); // April 2

    const controller = createSpringPetals({
      respectReducedMotion: false,
      activeWindow: { from: '03-15', to: '04-20' },
    });

    controller.start();
    expect(controller.isRunning()).toBe(true);

    // Moving activeWindow outside current date automatically pauses
    controller.updateOptions({ activeWindow: { from: '05-01', to: '05-31' } });
    expect(controller.isRunning()).toBe(false);

    // Calling start() outside activeWindow stays silent
    controller.start();
    expect(controller.isRunning()).toBe(false);

    // Restoring an inclusive window allows start() again
    controller.updateOptions({ activeWindow: { from: '03-15', to: '04-20' } });
    controller.start();
    expect(controller.isRunning()).toBe(true);

    controller.destroy();
  });

  it('refreshes target rects inside tick() for zero-frame scroll lock without calling getComputedStyle', () => {
    let rafCallback: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallback = cb;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const gradientStub = { addColorStop: vi.fn() };
    const ctxStub = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillRect: vi.fn(),
      createLinearGradient: vi.fn(() => gradientStub),
      createRadialGradient: vi.fn(() => gradientStub),
      globalAlpha: 1,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
    } as unknown as CanvasRenderingContext2D;

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctxStub);

    const card = document.createElement('div');
    card.setAttribute('data-petal-rest', '');
    document.body.appendChild(card);

    let mockTop = 240;
    const rectSpy = vi.spyOn(card, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          left: 40,
          top: mockTop,
          width: 320,
          height: 120,
          right: 360,
          bottom: mockTop + 120,
          x: 40,
          y: mockTop,
          toJSON: () => ({}),
        }) as DOMRect,
    );
    const styleSpy = vi.spyOn(window, 'getComputedStyle');

    const controller = createSpringPetals({ respectReducedMotion: false, density: 4 });
    controller.start();

    const rectsBeforeTick = rectSpy.mock.calls.length;
    const stylesBeforeTick = styleSpy.mock.calls.length;

    mockTop = 180;
    expect(rafCallback).not.toBeNull();
    (rafCallback as FrameRequestCallback | null)?.(performance.now() + 16);

    expect(rectSpy.mock.calls.length).toBeGreaterThan(rectsBeforeTick);
    expect(styleSpy.mock.calls.length).toBe(stylesBeforeTick);
    expect(ctxStub.clearRect).toHaveBeenCalled();

    controller.destroy();
  });
});
