import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { SpringPetals, useSpringPetals } from './index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function SettingsMirror({ storageKey }: { storageKey: string }) {
  const { enabled, toggle } = useSpringPetals({
    storageKey,
    respectReducedMotion: false,
  });
  return (
    <button type="button" data-settings-toggle="" onClick={toggle} aria-pressed={enabled}>
      {enabled ? 'settings-on' : 'settings-off'}
    </button>
  );
}

describe('<SpringPetals />', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    window.localStorage.clear();
  });

  it('renders Chinese toggle pill, updates aria-pressed, and persists state to localStorage', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <SpringPetals
          respectReducedMotion={false}
          storageKey="test-spring-petals"
          defaultEnabled={true}
        />,
      );
    });

    const btn = container.querySelector('button');
    expect(btn).not.toBeNull();
    expect(btn?.getAttribute('aria-pressed')).toBe('true');
    expect(btn?.textContent).toContain('隐藏落樱');

    await act(async () => {
      btn?.click();
    });

    expect(btn?.getAttribute('aria-pressed')).toBe('false');
    expect(btn?.textContent).toContain('开启落樱');
    expect(window.localStorage.getItem('test-spring-petals')).toBe('0');

    await act(async () => {
      root.unmount();
    });
  });

  it('synchronizes enabled state across two components sharing the same storageKey', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const key = 'sync-spring-petals';

    await act(async () => {
      root.render(
        <>
          <SpringPetals respectReducedMotion={false} storageKey={key} defaultEnabled={true} />
          <SettingsMirror storageKey={key} />
        </>,
      );
    });

    const pillBtn = container.querySelector(
      '.solstice-seasonal-toggle',
    ) as HTMLButtonElement | null;
    const settingsBtn = container.querySelector(
      '[data-settings-toggle]',
    ) as HTMLButtonElement | null;
    expect(pillBtn?.getAttribute('aria-pressed')).toBe('true');
    expect(settingsBtn?.getAttribute('aria-pressed')).toBe('true');

    await act(async () => {
      settingsBtn?.click();
    });

    expect(settingsBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(pillBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(pillBtn?.textContent).toContain('开启落樱');

    await act(async () => {
      root.unmount();
    });
  });
});
