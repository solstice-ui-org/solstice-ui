import {
  type PetalGlowIntensity,
  type SeasonalPreset,
  SpringPetals,
} from '@solstice-ui/react/spring-petals';
import type { UiPreviewComponentProps } from '@solstice-ui/registry-schema';
import { useRef } from 'react';

export interface SpringPetalsPreviewProps extends UiPreviewComponentProps {
  preset?: SeasonalPreset;
  density?: number;
  speed?: number;
  wind?: number;
  restingPetals?: number;
  glowIntensity?: PetalGlowIntensity;
  showToggle?: boolean;
}

export default function SpringPetalsPreview({
  preset = 'balanced',
  density,
  speed,
  wind,
  restingPetals,
  glowIntensity,
  showToggle = true,
  theme = 'light',
  active = true,
  surface = 'stage',
  resetSignal = 0,
}: SpringPetalsPreviewProps) {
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
          ? 'bg-gradient-to-br from-[#111725] via-[#1C1725] to-[#241928] text-[#ECF2FA]'
          : 'bg-gradient-to-br from-[#FFF9FB] via-[#FDEFF4] to-[#F8E2EC] text-[#142033]',
      ].join(' ')}
    >
      <SpringPetals
        containerRef={stageRef}
        enabled={isCard ? active : active ? undefined : false}
        preset={preset}
        density={density ?? (isCard ? 30 : undefined)}
        speed={speed}
        wind={wind}
        restingPetals={restingPetals ?? (isCard ? 8 : undefined)}
        glowIntensity={glowIntensity}
        showToggle={isCard ? false : showToggle}
        toggleLabel={{ hide: '隐藏落樱', show: '开启落樱' }}
        theme={theme}
        respectReducedMotion={false}
        resetSignal={resetSignal}
      />

      {!isCard && (
        <div className="relative z-10 mb-7 w-full max-w-[600px] space-y-2.5 pl-2 text-[14px]">
          <div className="flex items-center gap-2.5 opacity-85">
            <span
              className={[
                'inline-block h-2.5 w-2.5 rounded-full',
                isDark ? 'bg-[#FFD8E6]' : 'bg-[#EC8EB0]',
              ].join(' ')}
            />
            <span>添加 [data-petal-rest] 的卡片圆角顶边会让花瓣顺着弧度轻落停驻</span>
          </div>
          <div className="flex items-center gap-2.5 opacity-75">
            <span
              className={[
                'inline-block h-2.5 w-2.5 rounded-full',
                isDark ? 'bg-[#F5A9C4]' : 'bg-[#F6B8CC]',
              ].join(' ')}
            />
            <span>添加 [data-petal-glow] 的容器边角会透出克制的春日樱晕</span>
          </div>
        </div>
      )}

      <div
        data-petal-rest=""
        className={[
          'relative z-10 w-full rounded-[22px] border p-2 transition-colors',
          isCard ? 'max-w-[440px]' : 'max-w-[600px]',
          isDark
            ? 'border-[#352C40] bg-[#161826]/92 shadow-[0_8px_28px_rgba(0,0,0,0.38)]'
            : 'border-[#EDD9E3] bg-[#FFFDFE]/92 shadow-[0_6px_22px_rgba(143,66,99,0.08)]',
        ].join(' ')}
      >
        <div
          className={[
            'flex items-center justify-between gap-4 px-3 pb-2 pt-0.5 text-xs',
            isDark ? 'text-[#A8B1C6]' : 'text-[#736475]',
          ].join(' ')}
        >
          <div className="flex items-center gap-3">
            <span>春日花期 · 03-15 — 04-20</span>
            <span className="hidden opacity-70 sm:inline">solstice-ui</span>
          </div>
          <span
            className={[
              'rounded-full px-2 py-0.5 text-[11px] font-medium',
              isDark ? 'bg-[#2B1F30] text-[#FFD8E6]' : 'bg-[#FCEBF1] text-[#B8577A]',
            ].join(' ')}
          >
            {preset === 'subtle' ? '克制点缀' : preset === 'festive' ? '氛围感' : '均衡'}
          </span>
        </div>

        <div
          data-petal-glow={glowIntensity ?? 'light'}
          className={[
            'relative overflow-hidden rounded-[16px] border px-4 pb-3 pt-3.5 transition-colors',
            isDark ? 'border-[#3A2F46] bg-[#101420]/95' : 'border-[#F0DCE5] bg-white',
          ].join(' ')}
        >
          <p
            className={[
              'relative z-10 leading-relaxed',
              isCard ? 'line-clamp-1 text-[13px]' : 'text-sm',
              isDark ? 'text-[#A6B3C9]' : 'text-[#6C7A8F]',
            ].join(' ')}
          >
            记录此刻灵感，或输入 / 切换季节氛围与日期窗口……
          </p>
          <div
            className={[
              'relative z-10 flex items-center justify-between text-xs',
              isCard ? 'mt-3.5' : 'mt-5',
            ].join(' ')}
          >
            <span
              className={['font-medium', isDark ? 'text-[#F3DCE6]' : 'text-[#282433]'].join(' ')}
            >
              Spring Petals (@solstice-ui/react)
            </span>
            <span
              className={[
                'inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold',
                isDark ? 'bg-[#FFD8E6] text-[#1A1320]' : 'bg-[#1F2433] text-white',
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
