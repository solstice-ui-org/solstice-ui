import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  borderArcDrop,
  createHeightfield,
  createWinterSnow,
  depositSnowAt,
  edgeTaper,
  resampleHeightfield,
  shoulderRetention,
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
});
