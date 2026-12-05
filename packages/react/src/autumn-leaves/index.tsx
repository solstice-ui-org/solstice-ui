'use client';

import {
  type AutumnLeavesController,
  type AutumnLeavesOptions,
  type AutumnLeavesTheme,
  createAutumnLeaves,
  readStoredBoolean,
  type SeasonalDateWindow,
  type SeasonalPreset,
  subscribeStoredBoolean,
  writeStoredBoolean,
} from '@solstice-ui/core/autumn-leaves';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

export type {
  AutumnLeavesController,
  AutumnLeavesOptions,
  AutumnLeavesTheme,
  SeasonalDateWindow,
  SeasonalPreset,
};

export interface UseAutumnLeavesOptions extends Omit<AutumnLeavesOptions, 'container'> {
  /** Ref to a bounding container. Omit for full-viewport drifting autumn leaves. */
  containerRef?: RefObject<HTMLElement | null>;
  /** Controlled active state. */
  enabled?: boolean;
  /** Initial active state when uncontrolled. Default: true. */
  defaultEnabled?: boolean;
  /** Callback fired when active state changes. */
  onEnabledChange?: (enabled: boolean) => void;
  /** Optional localStorage key to persist and sync preference across tabs & components. */
  storageKey?: string;
}

export interface UseAutumnLeavesReturn {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
  toggle: () => void;
  reset: () => void;
  controllerRef: RefObject<AutumnLeavesController | null>;
}

export function useAutumnLeaves({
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
  maxRestingLeaves,
  cornerInset = 18,
  seedInitialLeaves = true,
  pileSelector = '[data-leaf-pile], [data-season-surface]',
  theme = 'auto',
  respectReducedMotion = true,
  zIndex = 40,
}: UseAutumnLeavesOptions = {}): UseAutumnLeavesReturn {
  const [uncontrolledEnabled, setUncontrolledEnabled] = useState<boolean>(defaultEnabled);
  const controllerRef = useRef<AutumnLeavesController | null>(null);
  const isSelfWriteRef = useRef(false);
  const onEnabledChangeRef = useRef(onEnabledChange);
  onEnabledChangeRef.current = onEnabledChange;

  const enabled = controlledEnabled ?? uncontrolledEnabled;
  const activeWindowFrom = activeWindow?.from;
  const activeWindowTo = activeWindow?.to;

  // Hydrate persisted preference and keep cross-tab / same-tab toggles in sync
  useEffect(() => {
    if (!storageKey) return;
    if (controlledEnabled === undefined) {
      const stored = readStoredBoolean(storageKey);
      if (stored !== null) {
        setUncontrolledEnabled(stored);
      }
    }
    return subscribeStoredBoolean(storageKey, (next) => {
      if (isSelfWriteRef.current) return;
      if (controlledEnabled === undefined) {
        setUncontrolledEnabled(next);
      }
      onEnabledChangeRef.current?.(next);
    });
  }, [storageKey, controlledEnabled]);

  const setEnabled = useCallback(
    (next: boolean) => {
      if (controlledEnabled === undefined) {
        setUncontrolledEnabled(next);
      }
      isSelfWriteRef.current = true;
      try {
        writeStoredBoolean(storageKey, next);
      } finally {
        isSelfWriteRef.current = false;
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
    activeWindowFrom,
    activeWindowTo,
    density,
    speed,
    wind,
    maxRestingLeaves,
    cornerInset,
    theme,
    zIndex,
    enabled,
  });
  latestConfigRef.current = {
    preset,
    activeWindowFrom,
    activeWindowTo,
    density,
    speed,
    wind,
    maxRestingLeaves,
    cornerInset,
    theme,
    zIndex,
    enabled,
  };

  // Mount / unmount the underlying zero-dependency Canvas engine
  useEffect(() => {
    const initial = latestConfigRef.current;
    const initialWindow =
      initial.activeWindowFrom && initial.activeWindowTo
        ? { from: initial.activeWindowFrom, to: initial.activeWindowTo }
        : null;

    const controller = createAutumnLeaves({
      container: containerRef?.current ?? null,
      preset: initial.preset,
      activeWindow: initialWindow,
      density: initial.density,
      speed: initial.speed,
      wind: initial.wind,
      maxRestingLeaves: initial.maxRestingLeaves,
      cornerInset: initial.cornerInset,
      seedInitialLeaves,
      pileSelector,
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
  }, [containerRef, pileSelector, seedInitialLeaves, respectReducedMotion]);

  // Sync live reactive options without recreating the canvas
  useEffect(() => {
    const nextWindow =
      activeWindowFrom && activeWindowTo ? { from: activeWindowFrom, to: activeWindowTo } : null;

    controllerRef.current?.updateOptions({
      preset,
      activeWindow: nextWindow,
      density,
      speed,
      wind,
      maxRestingLeaves,
      cornerInset,
      theme,
      zIndex,
    });
  }, [
    preset,
    activeWindowFrom,
    activeWindowTo,
    density,
    speed,
    wind,
    maxRestingLeaves,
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

export interface AutumnLeavesProps extends UseAutumnLeavesOptions {
  /** Render the floating toggle pill. Default: true. */
  showToggle?: boolean;
  /** Custom labels for the floating toggle button. Default: { hide: '隐藏落叶', show: '开启落叶' }. */
  toggleLabel?: {
    hide?: string;
    show?: string;
  };
  /** Extra classes merged onto the floating toggle button. */
  toggleClassName?: string;
  /** Incrementing number that triggers resting leaf reset from a parent control. */
  resetSignal?: number;
}

export function AutumnLeaves({
  showToggle = true,
  toggleLabel,
  toggleClassName,
  resetSignal,
  ...options
}: AutumnLeavesProps) {
  const { enabled, toggle, reset } = useAutumnLeaves(options);
  const lastResetRef = useRef(resetSignal);

  useEffect(() => {
    if (resetSignal !== undefined && resetSignal !== lastResetRef.current) {
      lastResetRef.current = resetSignal;
      reset();
    }
  }, [resetSignal, reset]);

  if (!showToggle) return null;

  const hideText = toggleLabel?.hide ?? '隐藏落叶';
  const showText = toggleLabel?.show ?? '开启落叶';
  const positionClass = options.containerRef ? 'absolute top-4 right-4' : 'fixed top-5 right-5';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      className={[
        'solstice-seasonal-toggle solstice-snow-toggle z-50 inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-white/90 px-3.5 py-1.5 text-[13px] font-medium text-slate-900 shadow-sm backdrop-blur-md transition hover:bg-white hover:shadow active:scale-[0.97] dark:border-amber-100/15 dark:bg-slate-900/85 dark:text-slate-100 dark:hover:bg-slate-900',
        positionClass,
        toggleClassName ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span>{enabled ? hideText : showText}</span>
      {enabled ? (
        <span aria-hidden="true" className="text-sm leading-none opacity-65">
          ×
        </span>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          className="h-3.5 w-3.5 text-[#D9822B]"
        >
          <path
            d="M8 13.5V9.5M8 9.5C5 8.8 3 6.8 3.2 4.3C3.4 2.7 5.1 2 6.8 3.1C7.3 3.4 7.7 4 8 4.8C8.3 4 8.7 3.4 9.2 3.1C10.9 2 12.6 2.7 12.8 4.3C13 6.8 11 8.8 8 9.5Z"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
