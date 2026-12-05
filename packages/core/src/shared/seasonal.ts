export type SeasonalPreset = 'subtle' | 'balanced' | 'festive';

export interface SeasonalDateWindow {
  /** Inclusive start date in `MM-DD` format (e.g. `'12-01'`). */
  from: string;
  /** Inclusive end date in `MM-DD` format (e.g. `'01-01'`). Supports cross-year wrap when `from > to`. */
  to: string;
}

const SOLSTICE_PREF_EVENT = 'solstice-pref-change';

interface SolsticePrefChangeDetail {
  key: string;
  value: boolean;
}

function parseMonthDay(value: string): number | null {
  const match = /^(\d{1,2})-(\d{1,2})$/.exec(value.trim());
  if (!match) return null;
  const month = Number.parseInt(match[1] ?? '', 10);
  const day = Number.parseInt(match[2] ?? '', 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return month * 100 + day;
}

function parseStoredBooleanValue(raw: string | null): boolean | null {
  if (raw === '1' || raw === 'true') return true;
  if (raw === '0' || raw === 'false') return false;
  return null;
}

export function isWithinDateWindow(
  window?: SeasonalDateWindow | null,
  now: Date = new Date(),
): boolean {
  if (!window) return true;
  if (Number.isNaN(now.getTime())) return false;

  const fromCode = parseMonthDay(window.from);
  const toCode = parseMonthDay(window.to);
  if (fromCode === null || toCode === null) return false;

  const currentCode = (now.getMonth() + 1) * 100 + now.getDate();
  if (fromCode <= toCode) {
    return currentCode >= fromCode && currentCode <= toCode;
  }
  // Cross-year wrap window (e.g. 12-01 .. 01-01)
  return currentCode >= fromCode || currentCode <= toCode;
}

export function readStoredBoolean(key?: string): boolean | null {
  if (!key || typeof window === 'undefined') return null;
  try {
    return parseStoredBooleanValue(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function writeStoredBoolean(key: string | undefined, value: boolean): void {
  if (!key || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value ? '1' : '0');
  } catch {
    // Ignore storage write errors in restricted browsing modes
  }
  try {
    if (typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<SolsticePrefChangeDetail>(SOLSTICE_PREF_EVENT, {
          detail: { key, value },
        }),
      );
    }
  } catch {
    // Ignore event dispatch failures
  }
}

export function subscribeStoredBoolean(
  key: string | undefined,
  onChange: (value: boolean) => void,
): () => void {
  if (!key || typeof window === 'undefined') {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== key) return;
    const parsed = parseStoredBooleanValue(event.newValue);
    if (parsed !== null) {
      onChange(parsed);
    }
  };

  const handleCustom = (event: Event) => {
    const detail = (event as CustomEvent<SolsticePrefChangeDetail | undefined>).detail;
    if (!detail || detail.key !== key || typeof detail.value !== 'boolean') return;
    onChange(detail.value);
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(SOLSTICE_PREF_EVENT, handleCustom);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(SOLSTICE_PREF_EVENT, handleCustom);
  };
}
