import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createHeightfield,
  createWinterSnow,
  depositSnowAt,
  edgeTaper,
  resampleHeightfield,
} from './index';

describe('winter-snow heightfield math', () => {
  it('tapers snowdrifts smoothly to zero near rounded corners', () => {
    expect(edgeTaper(0, 300, 18)).toBe(0);
    expect(edgeTaper(4, 300, 18)).toBe(0);
    expect(edgeTaper(150, 300, 18)).toBe(1);
    expect(edgeTaper(296, 300, 18)).toBe(0);
  });

  it('accumulates snow smoothly without exceeding maxHeight', () => {
    const heights = createHeightfield(120, 3, 9.5, false);
    expect(heights[20]).toBe(0);

    for (let i = 0; i < 40; i++) {
      depositSnowAt(heights, 60, 2.2, 3, 9.5);
    }

    expect(heights[20]).toBeGreaterThan(5);
    expect(heights[20]).toBeLessThanOrEqual(9.5);
    expect(heights[19]).toBeGreaterThan(2);
    expect(heights[21]).toBeGreaterThan(2);
  });

  it('resamples accumulated snow proportionally on resize', () => {
    const prev = createHeightfield(120, 3, 9.5, true);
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
