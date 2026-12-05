import { AutumnLeaves, type SeasonalPreset } from '@solstice-ui/react/autumn-leaves';
import type { UiPreviewComponentProps } from '@solstice-ui/registry-schema';
import { useRef } from 'react';

export interface AutumnLeavesPreviewProps extends UiPreviewComponentProps {
  preset?: SeasonalPreset;
  density?: number;
  speed?: number;
  wind?: number;
  maxRestingLeaves?: number;
  showToggle?: boolean;
}

export default function AutumnLeavesPreview({
  preset = 'balanced',
  density,
  speed,
  wind,
  maxRestingLeaves,
  showToggle = true,
  theme = 'light',
  active = true,
  surface = 'stage',
  resetSignal = 0,
}: AutumnLeavesPreviewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isDark = theme === 'dark';
  const isCard = surface === 'card';

  return (
    <div
      ref={stageRef}
      data-theme={theme}
      className={[
        'relative flex w-full flex-col items-center justify-end overflow-hidden transition-colors',
        isCard ? 'h-full px-5 pt-10 pb-5' : 'min-h-[360px] px-5 pt-20 pb-8 sm:px-10',
        isDark
          ? 'bg-gradient-to-br from-[#151415] via-[#201A16] to-[#281F18] text-[#ECF2FA]'
          : 'bg-gradient-to-br from-[#FFFBF5] via-[#FDF1E2] to-[#F7E2C9] text-[#142033]',
      ].join(' ')}
    >
      <AutumnLeaves
        containerRef={stageRef}
        enabled={isCard ? active : active ? undefined : false}
        preset={preset}
        density={density ?? (isCard ? 20 : undefined)}
        speed={speed}
        wind={wind}
        maxRestingLeaves={maxRestingLeaves ?? (isCard ? 8 : undefined)}
        showToggle={isCard ? false : showToggle}
        toggleLabel={{ hide: '隐藏落叶', show: '开启落叶' }}
        theme={theme}
        respectReducedMotion={false}
        resetSignal={resetSignal}
      />

      {!isCard && (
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
      )}

      <div
        data-leaf-pile=""
        className={[
          'relative z-10 w-full rounded-[22px] border p-2 transition-colors',
          isCard ? 'max-w-[440px]' : 'max-w-[600px]',
          isDark
            ? 'border-[#3A2E24] bg-[#1E1815]/92 shadow-[0_8px_28px_rgba(0,0,0,0.4)]'
            : 'border-[#EAD8C3] bg-[#FFFDF9]/92 shadow-[0_6px_22px_rgba(166,94,38,0.08)]',
        ].join(' ')}
      >
        <div
          className={[
            'flex items-center justify-between gap-4 px-3 pb-2 pt-0.5 text-xs',
            isDark ? 'text-[#B5A292]' : 'text-[#7A634D]',
          ].join(' ')}
        >
          <div className="flex items-center gap-3">
            <span>节气窗口</span>
            <span className="font-mono opacity-80">09-22 → 11-25</span>
          </div>
          <span
            className={[
              'rounded-full px-2 py-0.5 text-[11px] font-medium',
              isDark ? 'bg-[#30241A] text-[#E6B25E]' : 'bg-[#FDF0DE] text-[#B36023]',
            ].join(' ')}
          >
            秋分 · 立冬
          </span>
        </div>

        <div
          className={[
            'relative overflow-hidden rounded-[16px] border px-4 pb-3 pt-3.5 transition-colors',
            isDark ? 'border-[#423429] bg-[#161210]/95' : 'border-[#F0E1CE] bg-white',
          ].join(' ')}
        >
          <p
            className={[
              'relative z-10 leading-relaxed',
              isCard ? 'line-clamp-1 text-[13px]' : 'text-sm',
              isDark ? 'text-[#B0A195]' : 'text-[#736455]',
            ].join(' ')}
          >
            写下这一季的随记，观察银杏与枫叶沿着圆角肩部自然停靠与轻扬离去
          </p>
          <div
            className={[
              'relative z-10 flex items-center justify-between text-xs',
              isCard ? 'mt-3.5' : 'mt-5',
            ].join(' ')}
          >
            <span
              className={['font-medium', isDark ? 'text-[#F0DFCE]' : 'text-[#2C221A]'].join(' ')}
            >
              Autumn Leaves (@solstice-ui/react)
            </span>
            <span
              className={[
                'inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold',
                isDark ? 'bg-[#F0DFCE] text-[#18120E]' : 'bg-[#2C221A] text-white',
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
