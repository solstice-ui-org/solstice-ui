'use client';

import {
  createWinterSnow,
  type FrostIntensity,
  type WinterSnowController,
  type WinterSnowOptions,
  type WinterSnowTheme,
} from '@solstice-ui/core/winter-snow';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

export type { FrostIntensity, WinterSnowController, WinterSnowOptions, WinterSnowTheme };

export interface UseWinterSnowOptions extends Omit<WinterSnowOptions, 'container'> {
  /** Ref to a bounding container. Omit for full-viewport snowfall. */
  containerRef?: RefObject<HTMLElement | null>;
  /** Controlled active state. */
  enabled?: boolean;
  /** Initial active state when uncontrolled. Default: true. */
  defaultEnabled?: boolean;
  /** Callback fired when active state changes. */
  onEnabledChange?: (enabled: boolean) => void;
  /** Optional localStorage key to remember the user's preference. */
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
  density = 85,
  speed = 1,
  wind = 1,
  maxPileHeight = 9.5,
  cornerInset = 18,
  frostIntensity = 'medium',
  seedInitialPile = true,
  pileSelector = '[data-snow-pile]',
  frostSelector = '[data-snow-frost]',
  theme = 'auto',
  respectReducedMotion = true,
  zIndex = 40,
}: UseWinterSnowOptions = {}): UseWinterSnowReturn {
  const [uncontrolledEnabled, setUncontrolledEnabled] = useState<boolean>(defaultEnabled);
  const controllerRef = useRef<WinterSnowController | null>(null);
  const enabled = controlledEnabled ?? uncontrolledEnabled;

  // Hydrate persisted user preference on client mount when uncontrolled
  useEffect(() => {
    if (!storageKey || controlledEnabled !== undefined || typeof window === 'undefined') return;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === '0' || stored === 'false') {
        setUncontrolledEnabled(false);
      } else if (stored === '1' || stored === 'true') {
        setUncontrolledEnabled(true);
      }
    } catch {
      // Ignore storage access errors in private browsing modes
    }
  }, [storageKey, controlledEnabled]);

  const setEnabled = useCallback(
    (next: boolean) => {
      if (controlledEnabled === undefined) {
        setUncontrolledEnabled(next);
      }
      if (storageKey && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(storageKey, next ? '1' : '0');
        } catch {
          // Ignore storage write errors
        }
      }
      onEnabledChange?.(next);
    },
    [controlledEnabled, onEnabledChange, storageKey],
  );

  const toggle = useCallback(() => {
    setEnabled(!enabled);
  }, [enabled, setEnabled]);

  const reset = useCallback(() => {
    controllerRef.current?.reset();
  }, []);

  const latestConfigRef = useRef({
    density,
    speed,
    wind,
    maxPileHeight,
    cornerInset,
    frostIntensity,
    theme,
    zIndex,
    enabled,
  });
  latestConfigRef.current = {
    density,
    speed,
    wind,
    maxPileHeight,
    cornerInset,
    frostIntensity,
    theme,
    zIndex,
    enabled,
  };

  // Mount / unmount the underlying zero-dependency engine
  useEffect(() => {
    const initial = latestConfigRef.current;
    const controller = createWinterSnow({
      container: containerRef?.current ?? null,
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
    if (initial.enabled) {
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
      density,
      speed,
      wind,
      maxPileHeight,
      cornerInset,
      frostIntensity,
      theme,
      zIndex,
    });
  }, [density, speed, wind, maxPileHeight, cornerInset, frostIntensity, theme, zIndex]);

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

  if (!showToggle) return null;

  const hideText = toggleLabel?.hide ?? 'Hide snow';
  const showText = toggleLabel?.show ?? 'Show snow';
  const positionClass = options.containerRef ? 'absolute top-4 right-4' : 'fixed top-5 right-5';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      className={[
        'solstice-snow-toggle z-50 inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-white/90 px-3.5 py-1.5 text-[13px] font-medium text-slate-900 shadow-sm backdrop-blur-md transition hover:bg-white hover:shadow active:scale-[0.97] dark:border-sky-100/15 dark:bg-slate-900/85 dark:text-slate-100 dark:hover:bg-slate-900',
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
