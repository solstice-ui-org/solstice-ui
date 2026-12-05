import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSeasonalPreference, WinterSnow } from './index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function SettingsToggle({ storageKey }: { storageKey: string }) {
  const { enabled, toggle } = useSeasonalPreference(storageKey, true);
  return (
    <button type="button" data-settings-toggle="" aria-pressed={enabled} onClick={toggle}>
      {enabled ? 'Settings: ON' : 'Settings: OFF'}
    </button>
  );
}

describe('<WinterSnow />', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    window.localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders toggle pill, updates aria-pressed, and persists state to localStorage', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <WinterSnow
          respectReducedMotion={false}
          storageKey="test-winter-snow"
          defaultEnabled={true}
        />,
      );
    });

    const btn = container.querySelector('button');
    expect(btn).not.toBeNull();
    expect(btn?.getAttribute('aria-pressed')).toBe('true');
    expect(btn?.textContent).toContain('Hide snow');

    await act(async () => {
      btn?.click();
    });

    expect(btn?.getAttribute('aria-pressed')).toBe('false');
    expect(btn?.textContent).toContain('Show snow');
    expect(window.localStorage.getItem('test-winter-snow')).toBe('0');

    await act(async () => {
      root.unmount();
    });
  });

  it('stays silent and hides floating pill outside activeWindow, then activates inside it', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 15, 12, 0, 0)); // July 15

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <WinterSnow
          respectReducedMotion={false}
          activeWindow={{ from: '12-01', to: '01-01' }}
          defaultEnabled={true}
        />,
      );
    });

    const canvas = document.body.querySelector<HTMLCanvasElement>('[data-solstice-snow-canvas]');
    expect(canvas).not.toBeNull();
    expect(canvas?.style.opacity).toBe('0');
    expect(container.querySelector('button')).toBeNull();

    // Update window to cover July 15
    await act(async () => {
      root.render(
        <WinterSnow
          respectReducedMotion={false}
          activeWindow={{ from: '07-01', to: '07-31' }}
          defaultEnabled={true}
        />,
      );
    });

    expect(canvas?.style.opacity).toBe('1');
    expect(container.querySelector('button')).not.toBeNull();

    await act(async () => {
      root.unmount();
    });
  });

  it('supports preset switching and explicit overrides without recreating the canvas', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<WinterSnow respectReducedMotion={false} preset="subtle" />);
    });

    const initialCanvas = document.body.querySelector<HTMLCanvasElement>(
      '[data-solstice-snow-canvas]',
    );
    expect(initialCanvas).not.toBeNull();
    expect(initialCanvas?.style.opacity).toBe('1');

    await act(async () => {
      root.render(<WinterSnow respectReducedMotion={false} preset="festive" density={120} />);
    });

    const nextCanvas = document.body.querySelector<HTMLCanvasElement>(
      '[data-solstice-snow-canvas]',
    );
    expect(nextCanvas).toBe(initialCanvas);
    expect(nextCanvas?.style.opacity).toBe('1');

    await act(async () => {
      root.unmount();
    });
  });

  it('keeps Settings toggle and floating pill in sync via shared storageKey (same-tab & cross-tab)', async () => {
    const STORAGE_KEY = 'solstice-sync-test';
    const onSnowChange = vi.fn();

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <>
          <SettingsToggle storageKey={STORAGE_KEY} />
          <WinterSnow
            respectReducedMotion={false}
            storageKey={STORAGE_KEY}
            defaultEnabled={true}
            onEnabledChange={onSnowChange}
          />
        </>,
      );
    });

    const settingsBtn = container.querySelector<HTMLButtonElement>('[data-settings-toggle]');
    const pillBtn = container.querySelector<HTMLButtonElement>('.solstice-snow-toggle');
    expect(settingsBtn?.getAttribute('aria-pressed')).toBe('true');
    expect(pillBtn?.getAttribute('aria-pressed')).toBe('true');

    // Flip via Settings toggle -> floating pill and snow state follow immediately
    await act(async () => {
      settingsBtn?.click();
    });

    expect(settingsBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(pillBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(pillBtn?.textContent).toContain('Show snow');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('0');
    expect(onSnowChange).toHaveBeenCalledTimes(1);
    expect(onSnowChange).toHaveBeenLastCalledWith(false);

    // Flip back via floating pill -> Settings toggle follows immediately
    await act(async () => {
      pillBtn?.click();
    });

    expect(pillBtn?.getAttribute('aria-pressed')).toBe('true');
    expect(settingsBtn?.getAttribute('aria-pressed')).toBe('true');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('1');
    expect(onSnowChange).toHaveBeenCalledTimes(2);
    expect(onSnowChange).toHaveBeenLastCalledWith(true);

    // Cross-tab storage event updates both components
    await act(async () => {
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: '0' }));
    });

    expect(settingsBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(pillBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(onSnowChange).toHaveBeenCalledTimes(3);
    expect(onSnowChange).toHaveBeenLastCalledWith(false);

    await act(async () => {
      root.unmount();
    });
  });
});
