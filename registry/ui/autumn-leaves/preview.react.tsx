import {
  AutumnLeaves,
  type AutumnLeavesTheme,
  type SeasonalPreset,
} from '@solstice-ui/react/autumn-leaves';
import { useEffect, useRef, useState } from 'react';

export interface AutumnLeavesPreviewProps {
  preset?: SeasonalPreset;
  density?: number;
  speed?: number;
  wind?: number;
  maxRestingLeaves?: number;
  showToggle?: boolean;
  theme?: AutumnLeavesTheme;
  resetSignal?: number;
}

export default function AutumnLeavesPreview({
  preset = 'balanced',
  density = 28,
  speed = 1,
  wind = 1,
  maxRestingLeaves = 12,
  showToggle = true,
  theme = 'light',
  resetSignal = 0,
}: AutumnLeavesPreviewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isDark = theme === 'dark';

  // Let preset switches take immediate visual effect while still allowing per-slider overrides
  const [manualKeys, setManualKeys] = useState<Set<string>>(() => new Set());
  const prevPropsRef = useRef({ preset, density, speed, wind, maxRestingLeaves, resetSignal });

  useEffect(() => {
    const prev = prevPropsRef.current;
    if (resetSignal !== prev.resetSignal || preset !== prev.preset) {
      setManualKeys(new Set());
    } else {
      const changed: string[] = [];
      if (density !== prev.density) changed.push('density');
      if (speed !== prev.speed) changed.push('speed');
      if (wind !== prev.wind) changed.push('wind');
      if (maxRestingLeaves !== prev.maxRestingLeaves) changed.push('maxRestingLeaves');
      if (changed.length > 0) {
        setManualKeys((curr) => {
          const next = new Set(curr);
          for (const key of changed) next.add(key);
          return next;
        });
      }
    }
    prevPropsRef.current = { preset, density, speed, wind, maxRestingLeaves, resetSignal };
  }, [preset, density, speed, wind, maxRestingLeaves, resetSignal]);

  return (
    <div
      ref={stageRef}
      data-theme={theme}
      className={[
        'relative flex min-h-[340px] w-full flex-col items-center justify-end overflow-hidden px-5 pt-20 pb-8 transition-colors sm:px-10',
        isDark ? 'bg-[#0D1520] text-[#ECF2FA]' : 'bg-[#FFFFFF] text-[#142033]',
      ].join(' ')}
    >
      <AutumnLeaves
        containerRef={stageRef}
        preset={preset}
        density={manualKeys.has('density') ? density : undefined}
        speed={manualKeys.has('speed') ? speed : undefined}
        wind={manualKeys.has('wind') ? wind : undefined}
        maxRestingLeaves={manualKeys.has('maxRestingLeaves') ? maxRestingLeaves : undefined}
        showToggle={showToggle}
        toggleLabel={{ hide: '隐藏落叶', show: '开启落叶' }}
        theme={theme}
        respectReducedMotion={false}
        resetSignal={resetSignal}
      />

      <div className="relative z-10 mb-7 w-full max-w-[600px] space-y-2.5 pl-2 text-[14px]">
        <div className="flex items-center gap-2.5 opacity-85">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#D9822B]" />
          <span>任意添加 [data-leaf-pile] 的圆角元素顶边都会切线贴合落叶</span>
        </div>
        <div className="flex items-center gap-2.5 opacity-75">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#C95B3C]" />
          <span>支持 [data-season-surface] 通用承载面与 activeWindow 节气自动启停</span>
        </div>
      </div>

      <div
        data-leaf-pile=""
        className={[
          'relative z-10 w-full max-w-[600px] rounded-[22px] border p-2 transition-colors',
          isDark
            ? 'border-[#25364E] bg-[#131E2E]/95 shadow-[0_6px_28px_rgba(0,0,0,0.35)]'
            : 'border-[#E1E7F0] bg-[#F7F9FC] shadow-[0_4px_20px_rgba(20,32,51,0.05)]',
        ].join(' ')}
      >
        <div
          className={[
            'flex items-center justify-between gap-4 px-3 pb-2 pt-0.5 text-xs',
            isDark ? 'text-[#91A4BD]' : 'text-[#53657D]',
          ].join(' ')}
        >
          <div className="flex items-center gap-3">
            <span>节气窗口</span>
            <span className="font-mono opacity-80">09-22 → 11-25</span>
          </div>
          <span
            className={[
              'rounded-full px-2 py-0.5 text-[11px] font-medium',
              isDark ? 'bg-[#2A2218] text-[#DFA837]' : 'bg-[#FDF4E6] text-[#B86B43]',
            ].join(' ')}
          >
            秋分 · 立冬
          </span>
        </div>

        <div
          className={[
            'relative overflow-hidden rounded-[16px] border px-4 pb-3 pt-3.5 transition-colors',
            isDark ? 'border-[#2B3F5B] bg-[#0F1927]' : 'border-[#D7E0EC] bg-white',
          ].join(' ')}
        >
          <p
            className={['relative z-10 text-sm', isDark ? 'text-[#91A4BD]' : 'text-[#73849A]'].join(
              ' ',
            )}
          >
            写下这一季的随记，观察银杏与枫叶沿着圆角肩部自然停靠与轻扬离去
          </p>
          <div className="relative z-10 mt-5 flex items-center justify-between text-xs">
            <span
              className={['font-medium', isDark ? 'text-[#DCE8F8]' : 'text-[#203047]'].join(' ')}
            >
              Autumn Leaves (@solstice-ui/react)
            </span>
            <span
              className={[
                'inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold',
                isDark ? 'bg-[#ECF2FA] text-[#0D1520]' : 'bg-[#142033] text-white',
              ].join(' ')}
            >
              ↑
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
