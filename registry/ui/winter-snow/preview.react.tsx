import {
  type FrostIntensity,
  type SeasonalPreset,
  WINTER_SNOW_PRESETS,
  WinterSnow,
  type WinterSnowPresetConfig,
  type WinterSnowTheme,
} from '@solstice-ui/react/winter-snow';
import { useEffect, useRef, useState } from 'react';

export interface WinterSnowPreviewProps {
  preset?: SeasonalPreset;
  density?: number;
  speed?: number;
  wind?: number;
  maxPileHeight?: number;
  frostIntensity?: FrostIntensity;
  showToggle?: boolean;
  theme?: WinterSnowTheme;
  resetSignal?: number;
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
  resetSignal = 0,
}: WinterSnowPreviewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isDark = theme === 'dark';

  // Switching `preset` applies the preset profile cleanly, while subsequent
  // manual slider/select edits override only the adjusted field.
  const [overrides, setOverrides] = useState<Partial<WinterSnowPresetConfig>>(() => {
    const base = WINTER_SNOW_PRESETS[preset];
    const initial: Partial<WinterSnowPresetConfig> = {};
    if (density !== undefined && density !== base.density) initial.density = density;
    if (speed !== undefined && speed !== base.speed) initial.speed = speed;
    if (maxPileHeight !== undefined && maxPileHeight !== base.maxPileHeight) {
      initial.maxPileHeight = maxPileHeight;
    }
    if (frostIntensity !== undefined && frostIntensity !== base.frostIntensity) {
      initial.frostIntensity = frostIntensity;
    }
    return initial;
  });

  const prevPropsRef = useRef({
    preset,
    density,
    speed,
    maxPileHeight,
    frostIntensity,
    resetSignal,
  });

  useEffect(() => {
    const prev = prevPropsRef.current;
    if (prev.preset !== preset || prev.resetSignal !== resetSignal) {
      setOverrides({});
    } else {
      const nextPatch: Partial<WinterSnowPresetConfig> = {};
      let changed = false;
      if (prev.density !== density && density !== undefined) {
        nextPatch.density = density;
        changed = true;
      }
      if (prev.speed !== speed && speed !== undefined) {
        nextPatch.speed = speed;
        changed = true;
      }
      if (prev.maxPileHeight !== maxPileHeight && maxPileHeight !== undefined) {
        nextPatch.maxPileHeight = maxPileHeight;
        changed = true;
      }
      if (prev.frostIntensity !== frostIntensity && frostIntensity !== undefined) {
        nextPatch.frostIntensity = frostIntensity;
        changed = true;
      }
      if (changed) {
        setOverrides((curr) => ({ ...curr, ...nextPatch }));
      }
    }

    prevPropsRef.current = {
      preset,
      density,
      speed,
      maxPileHeight,
      frostIntensity,
      resetSignal,
    };
  }, [preset, density, speed, maxPileHeight, frostIntensity, resetSignal]);

  const effectiveFrost = overrides.frostIntensity ?? WINTER_SNOW_PRESETS[preset].frostIntensity;

  return (
    <div
      ref={stageRef}
      data-theme={theme}
      className={[
        'relative flex min-h-[340px] w-full flex-col items-center justify-end overflow-hidden px-5 pt-20 pb-8 transition-colors sm:px-10',
        isDark ? 'bg-[#0D1520] text-[#ECF2FA]' : 'bg-[#FFFFFF] text-[#142033]',
      ].join(' ')}
    >
      <WinterSnow
        containerRef={stageRef}
        preset={preset}
        density={overrides.density}
        speed={overrides.speed}
        wind={wind}
        maxPileHeight={overrides.maxPileHeight}
        frostIntensity={overrides.frostIntensity}
        showToggle={showToggle}
        toggleLabel={{ hide: '隐藏下雪', show: '开启下雪' }}
        theme={theme}
        respectReducedMotion={false}
        resetSignal={resetSignal}
      />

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

      <div
        data-snow-pile=""
        className={[
          'relative z-10 w-full max-w-[600px] rounded-[22px] border p-2 transition-colors',
          isDark
            ? 'border-[#25364E] bg-[#131E2E]/95 shadow-[0_6px_28px_rgba(0,0,0,0.35)]'
            : 'border-[#E1E7F0] bg-[#F7F9FC] shadow-[0_4px_20px_rgba(20,32,51,0.05)]',
        ].join(' ')}
      >
        <div
          className={[
            'flex items-center gap-4 px-3 pb-2 pt-0.5 text-xs',
            isDark ? 'text-[#91A4BD]' : 'text-[#53657D]',
          ].join(' ')}
        >
          <span>当前设备</span>
          <span>solstice-ui</span>
        </div>

        <div
          data-snow-frost={effectiveFrost}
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
            输入任何内容，@ 提及文件，/ 触发快捷操作
          </p>
          <div className="relative z-10 mt-5 flex items-center justify-between text-xs">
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
