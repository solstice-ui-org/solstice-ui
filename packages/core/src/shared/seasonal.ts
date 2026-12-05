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

export const SCOPED_SEASONAL_ATTR = 'data-solstice-scoped';
const scopedHostCounts = new WeakMap<HTMLElement, number>();

export function acquireScopedSeasonalHost(container: HTMLElement | null | undefined): void {
  if (!container) return;
  const next = (scopedHostCounts.get(container) ?? 0) + 1;
  scopedHostCounts.set(container, next);
  container.setAttribute(SCOPED_SEASONAL_ATTR, 'true');
}

export function releaseScopedSeasonalHost(container: HTMLElement | null | undefined): void {
  if (!container) return;
  const next = (scopedHostCounts.get(container) ?? 1) - 1;
  if (next <= 0) {
    scopedHostCounts.delete(container);
    container.removeAttribute(SCOPED_SEASONAL_ATTR);
  } else {
    scopedHostCounts.set(container, next);
  }
}

export function filterSeasonalTargets(
  nodes: Iterable<HTMLElement>,
  isScoped: boolean,
): Set<HTMLElement> {
  const result = new Set<HTMLElement>();
  for (const el of nodes) {
    if (!isScoped && el.closest(`[${SCOPED_SEASONAL_ATTR}="true"]`)) {
      continue;
    }
    result.add(el);
  }
  return result;
}

/**
 * Measures the true CSS box of an overlay canvas so its backing bitmap aligns
 * 1:1 with getBoundingClientRect() coordinates even when classic OS scrollbars
 * make `position: fixed; inset: 0` narrower than `window.innerWidth`.
 */
export function syncOverlayCanvasMetrics(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  container?: HTMLElement | null,
): { width: number; height: number; dpr: number } {
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

  let cssWidth = 1;
  let cssHeight = 1;

  if (container) {
    const rect = container.getBoundingClientRect();
    cssWidth = Math.max(1, rect.width);
    cssHeight = Math.max(1, rect.height);
  } else {
    const canvasRect = canvas.getBoundingClientRect();
    const docEl = typeof document !== 'undefined' ? document.documentElement : null;
    const rawW =
      canvasRect.width > 0
        ? canvasRect.width
        : docEl && docEl.clientWidth > 0
          ? docEl.clientWidth
          : typeof window !== 'undefined'
            ? window.innerWidth
            : 1;
    const rawH =
      canvasRect.height > 0
        ? canvasRect.height
        : docEl && docEl.clientHeight > 0
          ? docEl.clientHeight
          : typeof window !== 'undefined'
            ? window.innerHeight
            : 1;
    cssWidth = Math.max(1, rawW);
    cssHeight = Math.max(1, rawH);
  }

  const pixelWidth = Math.max(1, Math.round(cssWidth * dpr));
  const pixelHeight = Math.max(1, Math.round(cssHeight * dpr));
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  ctx.setTransform(pixelWidth / cssWidth, 0, 0, pixelHeight / cssHeight, 0, 0);

  return { width: cssWidth, height: cssHeight, dpr };
}
