'use client';

import {
  createWinterSnow,
  type FrostIntensity,
  isWithinDateWindow,
  readStoredBoolean,
  type SeasonalDateWindow,
  type SeasonalPreset,
  subscribeStoredBoolean,
  WINTER_SNOW_PRESETS,
  type WinterSnowController,
  type WinterSnowOptions,
  type WinterSnowPresetConfig,
  type WinterSnowTheme,
  writeStoredBoolean,
} from '@solstice-ui/core/winter-snow';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type {
  FrostIntensity,
  SeasonalDateWindow,
  SeasonalPreset,
  WinterSnowController,
  WinterSnowOptions,
  WinterSnowPresetConfig,
  WinterSnowTheme,
};
export { isWithinDateWindow, WINTER_SNOW_PRESETS };

export interface UseSeasonalPreferenceReturn {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
  toggle: () => void;
}

/**
 * Shared boolean preference hook backed by localStorage with same-tab and cross-tab sync.
 * Ideal for pairing a Settings panel toggle with a floating seasonal pill via the same `storageKey`.
 */
export function useSeasonalPreference(
  storageKey?: string,
  defaultEnabled = true,
): UseSeasonalPreferenceReturn {
  const [enabled, setEnabledState] = useState<boolean>(defaultEnabled);
  const isSelfWritingRef = useRef(false);

  useEffect(() => {
    if (!storageKey) return;
    const stored = readStoredBoolean(storageKey);
    if (stored !== null) {
      setEnabledState(stored);
    }
    return subscribeStoredBoolean(storageKey, (nextValue) => {
      if (isSelfWritingRef.current) return;
      setEnabledState(nextValue);
    });
  }, [storageKey]);

  const setEnabled = useCallback(
    (next: boolean) => {
      setEnabledState(next);
      if (storageKey) {
        isSelfWritingRef.current = true;
        writeStoredBoolean(storageKey, next);
        isSelfWritingRef.current = false;
      }
    },
    [storageKey],
  );

  const toggle = useCallback(() => {
    setEnabled(!enabled);
  }, [enabled, setEnabled]);

  return { enabled, setEnabled, toggle };
}

export interface UseWinterSnowOptions extends Omit<WinterSnowOptions, 'container'> {
  /** Ref to a bounding container. Omit for full-viewport snowfall. */
  containerRef?: RefObject<HTMLElement | null>;
  /** Controlled active state. */
  enabled?: boolean;
  /** Initial active state when uncontrolled. Default: true. */
  defaultEnabled?: boolean;
  /** Callback fired when active state changes. */
  onEnabledChange?: (enabled: boolean) => void;
  /** Optional localStorage key to remember and sync the user's preference across components & tabs. */
  storageKey?: string;
}

export interface UseWinterSnowReturn {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
  toggle: () => void;
  reset: () => void;
  controllerRef: RefObject<WinterSnowController | null>;
}

export function useWinterSnow({
  containerRef,
  enabled: controlledEnabled,
  defaultEnabled = true,
  onEnabledChange,
  storageKey,
  preset,
  activeWindow,
  density,
  speed,
  wind = 1,
  maxPileHeight,
  cornerInset = 18,
  frostIntensity,
  seedInitialPile = true,
  pileSelector = '[data-snow-pile], [data-season-surface]',
  frostSelector = '[data-snow-frost]',
  theme = 'auto',
  respectReducedMotion = true,
  zIndex = 40,
}: UseWinterSnowOptions = {}): UseWinterSnowReturn {
  const [uncontrolledEnabled, setUncontrolledEnabled] = useState<boolean>(defaultEnabled);
  const controllerRef = useRef<WinterSnowController | null>(null);
  const isSelfWritingRef = useRef(false);
  const onEnabledChangeRef = useRef(onEnabledChange);
  onEnabledChangeRef.current = onEnabledChange;

  const enabled = controlledEnabled ?? uncontrolledEnabled;

  const activeWindowFrom = activeWindow?.from;
  const activeWindowTo = activeWindow?.to;
  const normalizedWindow = useMemo<SeasonalDateWindow | null>(
    () =>
      activeWindowFrom !== undefined && activeWindowTo !== undefined
        ? { from: activeWindowFrom, to: activeWindowTo }
        : null,
    [activeWindowFrom, activeWindowTo],
  );

  // Hydrate persisted user preference and keep same-tab / cross-tab toggles in sync
  useEffect(() => {
    if (!storageKey) return;
    if (controlledEnabled === undefined) {
      const stored = readStoredBoolean(storageKey);
      if (stored !== null) {
        setUncontrolledEnabled(stored);
      }
    }
    return subscribeStoredBoolean(storageKey, (nextValue) => {
      if (isSelfWritingRef.current) return;
      if (controlledEnabled === undefined) {
        setUncontrolledEnabled(nextValue);
      }
      onEnabledChangeRef.current?.(nextValue);
    });
  }, [storageKey, controlledEnabled]);

  const setEnabled = useCallback(
    (next: boolean) => {
      if (controlledEnabled === undefined) {
        setUncontrolledEnabled(next);
      }
      if (storageKey) {
        isSelfWritingRef.current = true;
        writeStoredBoolean(storageKey, next);
        isSelfWritingRef.current = false;
      }
      onEnabledChangeRef.current?.(next);
    },
    [controlledEnabled, storageKey],
  );

  const toggle = useCallback(() => {
    setEnabled(!enabled);
  }, [enabled, setEnabled]);

  const reset = useCallback(() => {
    controllerRef.current?.reset();
  }, []);

  const latestConfigRef = useRef({
    preset,
    activeWindow: normalizedWindow,
    density,
    speed,
    wind,
    maxPileHeight,
    cornerInset,
    frostIntensity,
    theme,
    zIndex,
    enabled,
    controlledEnabled,
    storageKey,
  });
  latestConfigRef.current = {
    preset,
    activeWindow: normalizedWindow,
    density,
    speed,
    wind,
    maxPileHeight,
    cornerInset,
    frostIntensity,
    theme,
    zIndex,
    enabled,
    controlledEnabled,
    storageKey,
  };

  // Mount / unmount the underlying zero-dependency engine
  useEffect(() => {
    const initial = latestConfigRef.current;
    const controller = createWinterSnow({
      container: containerRef?.current ?? null,
      preset: initial.preset,
      activeWindow: initial.activeWindow,
      density: initial.density,
      speed: initial.speed,
      wind: initial.wind,
      maxPileHeight: initial.maxPileHeight,
      cornerInset: initial.cornerInset,
      frostIntensity: initial.frostIntensity,
      seedInitialPile,
      pileSelector,
      frostSelector,
      theme: initial.theme,
      respectReducedMotion,
      zIndex: initial.zIndex,
    });

    controllerRef.current = controller;
    const storedInitial =
      initial.controlledEnabled === undefined ? readStoredBoolean(initial.storageKey) : null;
    if (storedInitial ?? initial.enabled) {
      controller.start();
    }

    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, [containerRef, pileSelector, frostSelector, seedInitialPile, respectReducedMotion]);

  // Sync live reactive options without recreating the canvas
  useEffect(() => {
    controllerRef.current?.updateOptions({
      preset,
      activeWindow: normalizedWindow,
      density,
      speed,
      wind,
      maxPileHeight,
      cornerInset,
      frostIntensity,
      theme,
      zIndex,
    });
  }, [
    preset,
    normalizedWindow,
    density,
    speed,
    wind,
    maxPileHeight,
    cornerInset,
    frostIntensity,
    theme,
    zIndex,
  ]);

  // Sync active play/pause state
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (enabled) {
      controller.start();
    } else {
      controller.stop();
    }
  }, [enabled]);

  return { enabled, setEnabled, toggle, reset, controllerRef };
}

export interface WinterSnowProps extends UseWinterSnowOptions {
  /** Render the floating "Hide snow" / "Show snow" capsule toggle. Default: true. */
  showToggle?: boolean;
  /** Custom labels for the floating toggle button. */
  toggleLabel?: {
    hide?: string;
    show?: string;
  };
  /** Extra classes merged onto the floating toggle button. */
  toggleClassName?: string;
  /** Incrementing number that triggers snowdrift reset from a parent control. */
  resetSignal?: number;
}

export function WinterSnow({
  showToggle = true,
  toggleLabel,
  toggleClassName,
  resetSignal,
  ...options
}: WinterSnowProps) {
  const { enabled, toggle, reset } = useWinterSnow(options);
  const lastResetRef = useRef(resetSignal);

  useEffect(() => {
    if (resetSignal !== undefined && resetSignal !== lastResetRef.current) {
      lastResetRef.current = resetSignal;
      reset();
    }
  }, [resetSignal, reset]);

  if (!showToggle || !isWithinDateWindow(options.activeWindow)) return null;

  const hideText = toggleLabel?.hide ?? 'Hide snow';
  const showText = toggleLabel?.show ?? 'Show snow';
  const positionClass = options.containerRef ? 'absolute top-4 right-4' : 'fixed top-5 right-5';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      className={[
        'solstice-snow-toggle solstice-seasonal-toggle z-50 inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-white/90 px-3.5 py-1.5 text-[13px] font-medium text-slate-900 shadow-sm backdrop-blur-md transition hover:bg-white hover:shadow active:scale-[0.97] dark:border-sky-100/15 dark:bg-slate-900/85 dark:text-slate-100 dark:hover:bg-slate-900',
        positionClass,
        toggleClassName ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span>{enabled ? hideText : showText}</span>
      <span aria-hidden="true" className="text-sm leading-none opacity-65">
        {enabled ? '×' : '❄'}
      </span>
    </button>
  );
}
