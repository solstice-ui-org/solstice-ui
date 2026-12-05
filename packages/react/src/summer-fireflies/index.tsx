'use client';

import {
  createSummerFireflies,
  FIREFLY_PRESETS,
  type FireflyPresetProfile,
  isWithinDateWindow,
  readStoredBoolean,
  type SeasonalDateWindow,
  type SeasonalPreset,
  type SummerFirefliesController,
  type SummerFirefliesOptions,
  type SummerFirefliesTheme,
  subscribeStoredBoolean,
  writeStoredBoolean,
} from '@solstice-ui/core/summer-fireflies';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type {
  FireflyPresetProfile,
  SeasonalDateWindow,
  SeasonalPreset,
  SummerFirefliesController,
  SummerFirefliesOptions,
  SummerFirefliesTheme,
};
export { FIREFLY_PRESETS, isWithinDateWindow };

export interface UseSummerFirefliesOptions extends Omit<SummerFirefliesOptions, 'container'> {
  /** Ref to a bounding container. Omit for full-viewport fireflies. */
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

export interface UseSummerFirefliesReturn {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
  toggle: () => void;
  reset: () => void;
  controllerRef: RefObject<SummerFirefliesController | null>;
}

export function useSummerFireflies({
  containerRef,
  enabled: controlledEnabled,
  defaultEnabled = true,
  onEnabledChange,
  storageKey,
  preset = 'balanced',
  activeWindow,
  density,
  speed,
  glowRadius,
  interactive = true,
  attractSelector = '[data-firefly-attract], [data-season-surface]',
  theme = 'auto',
  respectReducedMotion = true,
  zIndex = 40,
}: UseSummerFirefliesOptions = {}): UseSummerFirefliesReturn {
  const [uncontrolledEnabled, setUncontrolledEnabled] = useState<boolean>(defaultEnabled);
  const controllerRef = useRef<SummerFirefliesController | null>(null);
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
    glowRadius,
    interactive,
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
    glowRadius,
    interactive,
    theme,
    zIndex,
    enabled,
    controlledEnabled,
    storageKey,
  };

  // Mount / unmount the underlying zero-dependency engine
  useEffect(() => {
    const initial = latestConfigRef.current;
    const controller = createSummerFireflies({
      container: containerRef?.current ?? null,
      preset: initial.preset,
      activeWindow: initial.activeWindow,
      density: initial.density,
      speed: initial.speed,
      glowRadius: initial.glowRadius,
      interactive: initial.interactive,
      attractSelector,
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
  }, [containerRef, attractSelector, respectReducedMotion]);

  // Sync live reactive options without recreating the canvas
  useEffect(() => {
    controllerRef.current?.updateOptions({
      preset,
      activeWindow: normalizedWindow,
      density,
      speed,
      glowRadius,
      interactive,
      theme,
      zIndex,
    });
  }, [preset, normalizedWindow, density, speed, glowRadius, interactive, theme, zIndex]);

  // Sync active play/pause state (and resume if activeWindow enters range)
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (enabled && isWithinDateWindow(normalizedWindow)) {
      controller.start();
    } else {
      controller.stop();
    }
  }, [enabled, normalizedWindow]);

  return { enabled, setEnabled, toggle, reset, controllerRef };
}

export interface SummerFirefliesProps extends UseSummerFirefliesOptions {
  /** Render the floating "隐藏萤火" / "开启萤火" capsule toggle. Default: true. */
  showToggle?: boolean;
  /** Custom labels for the floating toggle button. */
  toggleLabel?: {
    hide?: string;
    show?: string;
  };
  /** Extra classes merged onto the floating toggle button. */
  toggleClassName?: string;
  /** Incrementing number that triggers firefly swarm reset from a parent control. */
  resetSignal?: number;
}

export function SummerFireflies({
  showToggle = true,
  toggleLabel,
  toggleClassName,
  resetSignal,
  ...options
}: SummerFirefliesProps) {
  const { enabled, toggle, reset } = useSummerFireflies(options);
  const lastResetRef = useRef(resetSignal);

  useEffect(() => {
    if (resetSignal !== undefined && resetSignal !== lastResetRef.current) {
      lastResetRef.current = resetSignal;
      reset();
    }
  }, [resetSignal, reset]);

  if (!showToggle || !isWithinDateWindow(options.activeWindow)) return null;

  const hideText = toggleLabel?.hide ?? '隐藏萤火';
  const showText = toggleLabel?.show ?? '开启萤火';
  const positionClass = options.containerRef ? 'absolute top-4 right-4' : 'fixed top-5 right-5';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      className={[
        'solstice-seasonal-toggle z-50 inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-white/90 px-3.5 py-1.5 text-[13px] font-medium text-slate-900 shadow-sm backdrop-blur-md transition hover:bg-white hover:shadow active:scale-[0.97] dark:border-lime-200/15 dark:bg-slate-900/85 dark:text-slate-100 dark:hover:bg-slate-900',
        positionClass,
        toggleClassName ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span>{enabled ? hideText : showText}</span>
      <span aria-hidden="true" className="text-sm leading-none opacity-65">
        {enabled ? '×' : '✦'}
      </span>
    </button>
  );
}
