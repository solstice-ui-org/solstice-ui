import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SummerFireflies } from './index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('<SummerFireflies />', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    window.localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders toggle pill with Chinese default labels, updates aria-pressed, and persists state', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <SummerFireflies
          respectReducedMotion={false}
          storageKey="test-summer-fireflies"
          defaultEnabled={true}
        />,
      );
    });

    const btn = container.querySelector('button');
    expect(btn).not.toBeNull();
    expect(btn?.getAttribute('aria-pressed')).toBe('true');
    expect(btn?.textContent).toContain('隐藏萤火');
    expect(document.querySelectorAll('[data-solstice-fireflies-canvas]').length).toBe(1);

    await act(async () => {
      btn?.click();
    });

    expect(btn?.getAttribute('aria-pressed')).toBe('false');
    expect(btn?.textContent).toContain('开启萤火');
    expect(window.localStorage.getItem('test-summer-fireflies')).toBe('0');

    await act(async () => {
      root.unmount();
    });
    expect(document.querySelectorAll('[data-solstice-fireflies-canvas]').length).toBe(0);
  });

  it('syncs storageKey changes across same-tab instances and cross-tab storage events', async () => {
    const containerA = document.createElement('div');
    const containerB = document.createElement('div');
    document.body.append(containerA, containerB);
    const rootA = createRoot(containerA);
    const rootB = createRoot(containerB);

    await act(async () => {
      rootA.render(
        <SummerFireflies
          respectReducedMotion={false}
          storageKey="shared-summer-pref"
          defaultEnabled={true}
        />,
      );
      rootB.render(
        <SummerFireflies
          respectReducedMotion={false}
          storageKey="shared-summer-pref"
          defaultEnabled={true}
        />,
      );
    });

    const btnA = containerA.querySelector('button');
    const btnB = containerB.querySelector('button');
    expect(btnA?.getAttribute('aria-pressed')).toBe('true');
    expect(btnB?.getAttribute('aria-pressed')).toBe('true');

    // Toggle A -> B updates on the same tab via CustomEvent sync
    await act(async () => {
      btnA?.click();
    });
    expect(btnA?.getAttribute('aria-pressed')).toBe('false');
    expect(btnB?.getAttribute('aria-pressed')).toBe('false');

    // Cross-tab StorageEvent turns both back on
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'shared-summer-pref',
          newValue: '1',
        }),
      );
    });
    expect(btnA?.getAttribute('aria-pressed')).toBe('true');
    expect(btnB?.getAttribute('aria-pressed')).toBe('true');

    await act(async () => {
      rootA.unmount();
      rootB.unmount();
    });
  });

  it('hides toggle when showToggle is false or outside activeWindow', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 10, 20, 0, 0));

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <SummerFireflies
          respectReducedMotion={false}
          activeWindow={{ from: '06-15', to: '08-31' }}
        />,
      );
    });
    expect(container.querySelector('button')).toBeNull();

    await act(async () => {
      root.render(
        <SummerFireflies
          respectReducedMotion={false}
          showToggle={false}
          activeWindow={{ from: '01-01', to: '12-31' }}
        />,
      );
    });
    expect(container.querySelector('button')).toBeNull();
    expect(document.querySelectorAll('[data-solstice-fireflies-canvas]').length).toBe(1);

    await act(async () => {
      root.unmount();
    });
  });
});
