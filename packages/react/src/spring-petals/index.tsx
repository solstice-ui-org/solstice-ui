'use client';

import {
  createSpringPetals,
  type PetalGlowIntensity,
  readStoredBoolean,
  type SeasonalDateWindow,
  type SeasonalPreset,
  SPRING_PETAL_PRESETS,
  type SpringPetalsController,
  type SpringPetalsOptions,
  type SpringPetalsTheme,
  subscribeStoredBoolean,
  writeStoredBoolean,
} from '@solstice-ui/core/spring-petals';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

export type {
  PetalGlowIntensity,
  SeasonalDateWindow,
  SeasonalPreset,
  SpringPetalsController,
  SpringPetalsOptions,
  SpringPetalsTheme,
};
export { SPRING_PETAL_PRESETS };

export interface UseSpringPetalsOptions extends Omit<SpringPetalsOptions, 'container'> {
  /** Ref to a bounding container. Omit for full-viewport petals overlay. */
  containerRef?: RefObject<HTMLElement | null>;
  /** Controlled active state. */
  enabled?: boolean;
  /** Initial active state when uncontrolled. Default: true. */
  defaultEnabled?: boolean;
  /** Callback fired when active state changes. */
  onEnabledChange?: (enabled: boolean) => void;
  /** Optional localStorage key to remember and sync preference across components & tabs. */
  storageKey?: string;
}

export interface UseSpringPetalsReturn {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
  toggle: () => void;
  reset: () => void;
  controllerRef: RefObject<SpringPetalsController | null>;
}

export function useSpringPetals({
  containerRef,
  enabled: controlledEnabled,
  defaultEnabled = true,
  onEnabledChange,
  storageKey,
  preset = 'balanced',
  activeWindow,
  density,
  speed,
  wind,
  restingPetals,
  glowIntensity,
  cornerInset = 18,
  seedInitialResting = true,
  restSelector = '[data-petal-rest], [data-season-surface]',
  glowSelector = '[data-petal-glow]',
  theme = 'auto',
  respectReducedMotion = true,
  zIndex = 40,
}: UseSpringPetalsOptions = {}): UseSpringPetalsReturn {
  const [uncontrolledEnabled, setUncontrolledEnabled] = useState<boolean>(defaultEnabled);
  const controllerRef = useRef<SpringPetalsController | null>(null);
  const isWritingStorageRef = useRef(false);
  const onEnabledChangeRef = useRef(onEnabledChange);
  onEnabledChangeRef.current = onEnabledChange;

  const enabled = controlledEnabled ?? uncontrolledEnabled;
  const activeWindowFrom = activeWindow?.from;
  const activeWindowTo = activeWindow?.to;

  // Hydrate persisted user preference and subscribe to cross-tab / same-tab updates
  useEffect(() => {
    if (!storageKey) return;
    if (controlledEnabled === undefined) {
      const stored = readStoredBoolean(storageKey);
      if (stored !== null) {
        setUncontrolledEnabled(stored);
      }
    }

    return subscribeStoredBoolean(storageKey, (nextValue) => {
      if (isWritingStorageRef.current) return;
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
        isWritingStorageRef.current = true;
        try {
          writeStoredBoolean(storageKey, next);
        } finally {
          isWritingStorageRef.current = false;
        }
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
    activeWindow,
    density,
    speed,
    wind,
    restingPetals,
    glowIntensity,
    cornerInset,
    theme,
    zIndex,
    enabled,
  });
  latestConfigRef.current = {
    preset,
    activeWindow,
    density,
    speed,
    wind,
    restingPetals,
    glowIntensity,
    cornerInset,
    theme,
    zIndex,
    enabled,
  };

  // Mount / unmount the underlying zero-dependency engine
  useEffect(() => {
    const initial = latestConfigRef.current;
    const controller = createSpringPetals({
      container: containerRef?.current ?? null,
      preset: initial.preset,
      activeWindow: initial.activeWindow,
      density: initial.density,
      speed: initial.speed,
      wind: initial.wind,
      restingPetals: initial.restingPetals,
      glowIntensity: initial.glowIntensity,
      cornerInset: initial.cornerInset,
      seedInitialResting,
      restSelector,
      glowSelector,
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
  }, [containerRef, restSelector, glowSelector, seedInitialResting, respectReducedMotion]);

  // Sync live reactive options without recreating the canvas
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    const nextWindow =
      activeWindowFrom && activeWindowTo ? { from: activeWindowFrom, to: activeWindowTo } : null;

    controller.updateOptions({
      preset,
      activeWindow: nextWindow,
      density,
      speed,
      wind,
      restingPetals,
      glowIntensity,
      cornerInset,
      theme,
      zIndex,
    });

    if (latestConfigRef.current.enabled && !controller.isRunning()) {
      controller.start();
    }
  }, [
    preset,
    activeWindowFrom,
    activeWindowTo,
    density,
    speed,
    wind,
    restingPetals,
    glowIntensity,
    cornerInset,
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

export interface SpringPetalsProps extends UseSpringPetalsOptions {
  /** Render the floating "隐藏落樱" / "开启落樱" capsule toggle. Default: true. */
  showToggle?: boolean;
  /** Custom labels for the floating toggle button. */
  toggleLabel?: {
    hide?: string;
    show?: string;
  };
  /** Extra classes merged onto the floating toggle button. */
  toggleClassName?: string;
  /** Incrementing number that triggers resting-petal reset from a parent control. */
  resetSignal?: number;
}

export function SpringPetals({
  showToggle = true,
  toggleLabel,
  toggleClassName,
  resetSignal,
  ...options
}: SpringPetalsProps) {
  const { enabled, toggle, reset } = useSpringPetals(options);
  const lastResetRef = useRef(resetSignal);

  useEffect(() => {
    if (resetSignal !== undefined && resetSignal !== lastResetRef.current) {
      lastResetRef.current = resetSignal;
      reset();
    }
  }, [resetSignal, reset]);

  if (!showToggle) return null;

  const hideText = toggleLabel?.hide ?? '隐藏落樱';
  const showText = toggleLabel?.show ?? '开启落樱';
  const positionClass = options.containerRef ? 'absolute top-4 right-4' : 'fixed top-5 right-5';

  const themeSurfaceClass =
    options.theme === 'dark'
      ? 'border-rose-100/15 bg-slate-900/85 text-slate-100 hover:bg-slate-900'
      : options.theme === 'light'
        ? 'border-slate-900/10 bg-white/90 text-slate-900 hover:bg-white'
        : 'border-slate-900/10 bg-white/90 text-slate-900 hover:bg-white dark:border-rose-100/15 dark:bg-slate-900/85 dark:text-slate-100 dark:hover:bg-slate-900';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      className={[
        'solstice-seasonal-toggle solstice-snow-toggle z-50 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-medium shadow-sm backdrop-blur-md transition hover:shadow active:scale-[0.97]',
        themeSurfaceClass,
        positionClass,
        toggleClassName ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span>{enabled ? hideText : showText}</span>
      <span aria-hidden="true" className="text-sm leading-none opacity-70">
        {enabled ? '×' : '✿'}
      </span>
    </button>
  );
}
