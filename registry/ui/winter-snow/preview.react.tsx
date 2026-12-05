import {
  type FrostIntensity,
  type SeasonalPreset,
  WinterSnow,
} from '@solstice-ui/react/winter-snow';
import type { UiPreviewComponentProps } from '@solstice-ui/registry-schema';
import { useRef } from 'react';

export interface WinterSnowPreviewProps extends UiPreviewComponentProps {
  preset?: SeasonalPreset;
  density?: number;
  speed?: number;
  wind?: number;
  maxPileHeight?: number;
  frostIntensity?: FrostIntensity;
  showToggle?: boolean;
}

export default function WinterSnowPreview({
  preset = 'balanced',
  density,
  speed,
  wind = 1,
  maxPileHeight,
  frostIntensity,
  showToggle = true,
  theme = 'light',
  active = true,
  surface = 'stage',
  resetSignal = 0,
}: WinterSnowPreviewProps) {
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
          ? 'bg-gradient-to-br from-[#0A131E] via-[#101C2C] to-[#15253A] text-[#ECF2FA]'
          : 'bg-gradient-to-br from-[#F8FBFF] via-[#EBF3FC] to-[#DFECF9] text-[#142033]',
      ].join(' ')}
    >
      <WinterSnow
        containerRef={stageRef}
        enabled={isCard ? active : active ? undefined : false}
        preset={preset}
        density={density ?? (isCard ? 60 : undefined)}
        speed={speed}
        wind={wind}
        maxPileHeight={maxPileHeight ?? (isCard ? 8 : undefined)}
        frostIntensity={frostIntensity}
        showToggle={isCard ? false : showToggle}
        toggleLabel={{ hide: '隐藏下雪', show: '开启下雪' }}
        theme={theme}
        respectReducedMotion={false}
        resetSignal={resetSignal}
      />

      {!isCard && (
        <div className="relative z-10 mb-7 w-full max-w-[600px] space-y-2.5 pl-2 text-[14px]">
          <div className="flex items-center gap-2.5 opacity-80">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#2463A6]" />
            <span>任意添加 [data-snow-pile] 的元素顶部都会实时积雪</span>
          </div>
          <div className="flex items-center gap-2.5 opacity-75">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#7BB4ED]" />
            <span>任意添加 [data-snow-frost] 的容器边缘都会自动结霜</span>
          </div>
        </div>
      )}

      <div
        data-snow-pile=""
        className={[
          'relative z-10 w-full rounded-[22px] border p-2 transition-colors',
          isCard ? 'max-w-[440px]' : 'max-w-[600px]',
          isDark
            ? 'border-[#263952] bg-[#131F30]/92 shadow-[0_8px_28px_rgba(0,0,0,0.4)]'
            : 'border-[#D9E5F4] bg-[#F8FBFE]/92 shadow-[0_6px_22px_rgba(36,99,166,0.08)]',
        ].join(' ')}
      >
        <div
          className={[
            'flex items-center justify-between gap-4 px-3 pb-2 pt-0.5 text-xs',
            isDark ? 'text-[#91A4BD]' : 'text-[#53657D]',
          ].join(' ')}
        >
          <div className="flex items-center gap-3">
            <span>冬日雪季 · 12-01 — 01-01</span>
            <span className="hidden opacity-70 sm:inline">solstice-ui</span>
          </div>
          <span
            className={[
              'rounded-full px-2 py-0.5 text-[11px] font-medium',
              isDark ? 'bg-[#192D46] text-[#9CC7F5]' : 'bg-[#EAF3FC] text-[#2463A6]',
            ].join(' ')}
          >
            data-snow-pile
          </span>
        </div>

        <div
          data-snow-frost={frostIntensity ?? 'medium'}
          className={[
            'relative overflow-hidden rounded-[16px] border px-4 pb-3 pt-3.5 transition-colors',
            isDark ? 'border-[#2D4361] bg-[#0F1927]/95' : 'border-[#DCE7F5] bg-white',
          ].join(' ')}
        >
          <p
            className={[
              'relative z-10 leading-relaxed',
              isCard ? 'line-clamp-1 text-[13px]' : 'text-sm',
              isDark ? 'text-[#91A4BD]' : 'text-[#73849A]',
            ].join(' ')}
          >
            输入任何内容，@ 提及文件，/ 触发快捷操作
          </p>
          <div
            className={[
              'relative z-10 flex items-center justify-between text-xs',
              isCard ? 'mt-3.5' : 'mt-5',
            ].join(' ')}
          >
            <span
              className={['font-medium', isDark ? 'text-[#DCE8F8]' : 'text-[#203047]'].join(' ')}
            >
              Winter Snow (@solstice-ui/react)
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
