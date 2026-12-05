import {
  type PetalGlowIntensity,
  type SeasonalPreset,
  SpringPetals,
  type SpringPetalsTheme,
} from '@solstice-ui/react/spring-petals';
import { useRef, useState } from 'react';

export interface SpringPetalsPreviewProps {
  preset?: SeasonalPreset;
  density?: number;
  speed?: number;
  wind?: number;
  glowIntensity?: PetalGlowIntensity;
  showToggle?: boolean;
  theme?: SpringPetalsTheme;
  resetSignal?: number;
}

export default function SpringPetalsPreview({
  preset = 'balanced',
  density = 42,
  speed = 1,
  wind = 1,
  glowIntensity = 'light',
  showToggle = true,
  theme = 'light',
  resetSignal = 0,
}: SpringPetalsPreviewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isDark = theme === 'dark';

  // Keep preset switches immediately responsive in the playground while letting
  // individual slider/select adjustments override the active preset cleanly.
  const [prevProps, setPrevProps] = useState({
    preset,
    density,
    speed,
    wind,
    glowIntensity,
    resetSignal,
  });
  const [overrides, setOverrides] = useState<{
    density?: number;
    speed?: number;
    wind?: number;
    glowIntensity?: PetalGlowIntensity;
  }>({});

  if (
    prevProps.preset !== preset ||
    prevProps.density !== density ||
    prevProps.speed !== speed ||
    prevProps.wind !== wind ||
    prevProps.glowIntensity !== glowIntensity ||
    prevProps.resetSignal !== resetSignal
  ) {
    if (prevProps.preset !== preset || prevProps.resetSignal !== resetSignal) {
      setOverrides({});
    } else {
      setOverrides((curr) => ({
        ...curr,
        ...(prevProps.density !== density ? { density } : {}),
        ...(prevProps.speed !== speed ? { speed } : {}),
        ...(prevProps.wind !== wind ? { wind } : {}),
        ...(prevProps.glowIntensity !== glowIntensity ? { glowIntensity } : {}),
      }));
    }
    setPrevProps({ preset, density, speed, wind, glowIntensity, resetSignal });
  }

  return (
    <div
      ref={stageRef}
      data-theme={theme}
      className={[
        'relative flex min-h-[340px] w-full flex-col items-center justify-end overflow-hidden px-5 pt-20 pb-8 transition-colors sm:px-10',
        isDark ? 'bg-[#0D1520] text-[#ECF2FA]' : 'bg-[#FFFFFF] text-[#142033]',
      ].join(' ')}
    >
      <SpringPetals
        containerRef={stageRef}
        preset={preset}
        density={overrides.density}
        speed={overrides.speed}
        wind={overrides.wind}
        glowIntensity={overrides.glowIntensity}
        showToggle={showToggle}
        toggleLabel={{ hide: '隐藏落樱', show: '开启落樱' }}
        theme={theme}
        respectReducedMotion={false}
        resetSignal={resetSignal}
      />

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

      <div
        data-petal-rest=""
        className={[
          'relative z-10 w-full max-w-[600px] rounded-[22px] border p-2 transition-colors',
          isDark
            ? 'border-[#2B374C] bg-[#131E2E]/95 shadow-[0_6px_28px_rgba(0,0,0,0.35)]'
            : 'border-[#EADCE3] bg-[#FDF9FB] shadow-[0_4px_20px_rgba(20,32,51,0.05)]',
        ].join(' ')}
      >
        <div
          className={[
            'flex items-center justify-between gap-4 px-3 pb-2 pt-0.5 text-xs',
            isDark ? 'text-[#98ABC4]' : 'text-[#667185]',
          ].join(' ')}
        >
          <div className="flex items-center gap-3">
            <span>春日花期 · 03-15 — 04-20</span>
            <span className="opacity-70">solstice-ui</span>
          </div>
          <span
            className={[
              'rounded-full px-2 py-0.5 text-[11px] font-medium',
              isDark ? 'bg-[#251D2B] text-[#FFD8E6]' : 'bg-[#FCEBF1] text-[#B8577A]',
            ].join(' ')}
          >
            {preset === 'subtle' ? '克制点缀' : preset === 'festive' ? '氛围感' : '均衡'}
          </span>
        </div>

        <div
          data-petal-glow=""
          className={[
            'relative overflow-hidden rounded-[16px] border px-4 pb-3 pt-3.5 transition-colors',
            isDark ? 'border-[#333B52] bg-[#0F1927]' : 'border-[#EBD9E1] bg-white',
          ].join(' ')}
        >
          <p
            className={['relative z-10 text-sm', isDark ? 'text-[#A0B1C9]' : 'text-[#6C7A8F]'].join(
              ' ',
            )}
          >
            记录此刻灵感，或输入 / 切换季节氛围与日期窗口……
          </p>
          <div className="relative z-10 mt-5 flex items-center justify-between text-xs">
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
