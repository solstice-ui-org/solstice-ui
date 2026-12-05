import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { AutumnLeaves, useAutumnLeaves } from './index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function SettingsSyncHarness({ storageKey }: { storageKey: string }) {
  const { enabled, toggle } = useAutumnLeaves({
    storageKey,
    respectReducedMotion: false,
    defaultEnabled: true,
  });

  return (
    <button type="button" data-testid="settings-toggle" onClick={toggle} aria-pressed={enabled}>
      {enabled ? '已开启' : '已关闭'}
    </button>
  );
}

describe('<AutumnLeaves /> & useAutumnLeaves()', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    window.localStorage.clear();
  });

  it('renders Chinese toggle pill, updates aria-pressed, and persists to localStorage', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <AutumnLeaves
          respectReducedMotion={false}
          storageKey="test-autumn-leaves"
          defaultEnabled={true}
        />,
      );
    });

    const btn = container.querySelector('button');
    expect(btn).not.toBeNull();
    expect(btn?.getAttribute('aria-pressed')).toBe('true');
    expect(btn?.textContent).toContain('隐藏落叶');

    await act(async () => {
      btn?.click();
    });

    expect(btn?.getAttribute('aria-pressed')).toBe('false');
    expect(btn?.textContent).toContain('开启落叶');
    expect(window.localStorage.getItem('test-autumn-leaves')).toBe('0');

    await act(async () => {
      root.unmount();
    });
  });

  it('syncs same-tab and cross-tab preference changes across components sharing storageKey', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <>
          <AutumnLeaves
            respectReducedMotion={false}
            storageKey="shared-autumn-key"
            defaultEnabled={true}
          />
          <SettingsSyncHarness storageKey="shared-autumn-key" />
        </>,
      );
    });

    const floatingBtn = container.querySelector<HTMLButtonElement>('.solstice-seasonal-toggle');
    const settingsBtn = container.querySelector<HTMLButtonElement>(
      '[data-testid="settings-toggle"]',
    );
    expect(floatingBtn?.getAttribute('aria-pressed')).toBe('true');
    expect(settingsBtn?.getAttribute('aria-pressed')).toBe('true');

    // Toggling the settings control updates the floating pill in the same tab
    await act(async () => {
      settingsBtn?.click();
    });
    expect(settingsBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(floatingBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(floatingBtn?.textContent).toContain('开启落叶');

    // Simulating a cross-tab storage event updates both controls
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'shared-autumn-key',
          newValue: '1',
        }),
      );
    });
    expect(floatingBtn?.getAttribute('aria-pressed')).toBe('true');
    expect(settingsBtn?.getAttribute('aria-pressed')).toBe('true');

    await act(async () => {
      root.unmount();
    });
  });
});
