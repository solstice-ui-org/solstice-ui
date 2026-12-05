import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isWithinDateWindow,
  readStoredBoolean,
  subscribeStoredBoolean,
  writeStoredBoolean,
} from './seasonal';

describe('isWithinDateWindow', () => {
  it('returns true when no window is provided', () => {
    expect(isWithinDateWindow(undefined, new Date(2026, 6, 15))).toBe(true);
    expect(isWithinDateWindow(null, new Date(2026, 6, 15))).toBe(true);
  });

  it('evaluates same-year inclusive windows accurately', () => {
    const window = { from: '03-15', to: '04-20' };

    expect(isWithinDateWindow(window, new Date(2026, 2, 14))).toBe(false);
    expect(isWithinDateWindow(window, new Date(2026, 2, 15))).toBe(true);
    expect(isWithinDateWindow(window, new Date(2026, 3, 1))).toBe(true);
    expect(isWithinDateWindow(window, new Date(2026, 3, 20))).toBe(true);
    expect(isWithinDateWindow(window, new Date(2026, 3, 21))).toBe(false);
  });

  it('supports single-day windows where from equals to', () => {
    const window = { from: '12-25', to: '12-25' };

    expect(isWithinDateWindow(window, new Date(2026, 11, 24))).toBe(false);
    expect(isWithinDateWindow(window, new Date(2026, 11, 25))).toBe(true);
    expect(isWithinDateWindow(window, new Date(2026, 11, 26))).toBe(false);
  });

  it('evaluates cross-year wrap windows (12-01 to 01-01) accurately', () => {
    const window = { from: '12-01', to: '01-01' };

    expect(isWithinDateWindow(window, new Date(2026, 10, 30))).toBe(false); // Nov 30
    expect(isWithinDateWindow(window, new Date(2026, 11, 1))).toBe(true); // Dec 1
    expect(isWithinDateWindow(window, new Date(2026, 11, 25))).toBe(true); // Dec 25
    expect(isWithinDateWindow(window, new Date(2026, 11, 31))).toBe(true); // Dec 31
    expect(isWithinDateWindow(window, new Date(2027, 0, 1))).toBe(true); // Jan 1
    expect(isWithinDateWindow(window, new Date(2027, 0, 2))).toBe(false); // Jan 2
  });

  it('returns false for malformed date strings or invalid Date instances', () => {
    expect(isWithinDateWindow({ from: '13-01', to: '01-01' }, new Date(2026, 11, 25))).toBe(false);
    expect(isWithinDateWindow({ from: 'invalid', to: '01-01' }, new Date(2026, 11, 25))).toBe(
      false,
    );
    expect(isWithinDateWindow({ from: '12-01', to: '01-01' }, new Date(Number.NaN))).toBe(false);
  });
});

describe('stored boolean preference sync', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('reads stored boolean values safely', () => {
    expect(readStoredBoolean(undefined)).toBeNull();
    expect(readStoredBoolean('missing-key')).toBeNull();

    window.localStorage.setItem('pref-a', '1');
    expect(readStoredBoolean('pref-a')).toBe(true);

    window.localStorage.setItem('pref-a', 'true');
    expect(readStoredBoolean('pref-a')).toBe(true);

    window.localStorage.setItem('pref-a', '0');
    expect(readStoredBoolean('pref-a')).toBe(false);

    window.localStorage.setItem('pref-a', 'false');
    expect(readStoredBoolean('pref-a')).toBe(false);

    window.localStorage.setItem('pref-a', 'unexpected');
    expect(readStoredBoolean('pref-a')).toBeNull();
  });

  it('writes localStorage and syncs same-tab subscribers on matching key only', () => {
    const onSnowChange = vi.fn();
    const onOtherChange = vi.fn();

    const unsubSnow = subscribeStoredBoolean('solstice-snow', onSnowChange);
    const unsubOther = subscribeStoredBoolean('solstice-other', onOtherChange);

    writeStoredBoolean('solstice-snow', false);
    expect(window.localStorage.getItem('solstice-snow')).toBe('0');
    expect(onSnowChange).toHaveBeenCalledTimes(1);
    expect(onSnowChange).toHaveBeenLastCalledWith(false);
    expect(onOtherChange).not.toHaveBeenCalled();

    writeStoredBoolean('solstice-snow', true);
    expect(window.localStorage.getItem('solstice-snow')).toBe('1');
    expect(onSnowChange).toHaveBeenCalledTimes(2);
    expect(onSnowChange).toHaveBeenLastCalledWith(true);

    // Unsubscribed listeners stop receiving updates
    unsubSnow();
    unsubOther();
    writeStoredBoolean('solstice-snow', false);
    expect(onSnowChange).toHaveBeenCalledTimes(2);
  });

  it('syncs cross-tab storage events and ignores unrelated keys or null values', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeStoredBoolean('solstice-snow', onChange);

    window.dispatchEvent(new StorageEvent('storage', { key: 'other-key', newValue: '0' }));
    expect(onChange).not.toHaveBeenCalled();

    window.dispatchEvent(new StorageEvent('storage', { key: 'solstice-snow', newValue: null }));
    expect(onChange).not.toHaveBeenCalled();

    window.dispatchEvent(new StorageEvent('storage', { key: 'solstice-snow', newValue: '0' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(false);

    window.dispatchEvent(new StorageEvent('storage', { key: 'solstice-snow', newValue: 'true' }));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(true);

    unsubscribe();
    window.dispatchEvent(new StorageEvent('storage', { key: 'solstice-snow', newValue: '0' }));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('treats undefined key as a safe no-op', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeStoredBoolean(undefined, onChange);
    writeStoredBoolean(undefined, false);
    expect(onChange).not.toHaveBeenCalled();
    expect(() => unsubscribe()).not.toThrow();
  });
});
