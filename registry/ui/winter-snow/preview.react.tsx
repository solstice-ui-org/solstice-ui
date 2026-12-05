import {
  type FrostIntensity,
  WinterSnow,
  type WinterSnowTheme,
} from '@solstice-ui/react/winter-snow';
import { useRef } from 'react';

export interface WinterSnowPreviewProps {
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
  density = 90,
  speed = 1.1,
  wind = 1,
  maxPileHeight = 9.5,
  frostIntensity = 'medium',
  showToggle = true,
  theme = 'light',
  resetSignal = 0,
}: WinterSnowPreviewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isDark = theme === 'dark';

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
        density={density}
        speed={speed}
        wind={wind}
        maxPileHeight={maxPileHeight}
        frostIntensity={frostIntensity}
        showToggle={showToggle}
        theme={theme}
        respectReducedMotion={false}
        resetSignal={resetSignal}
      />

      {/* Ambient prompt suggestions mirroring a calm AI composer */}
      <div className="relative z-10 mb-7 w-full max-w-[600px] space-y-2.5 pl-2 text-[14px]">
        <div className="flex items-center gap-2.5 opacity-80">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#2463A6]" />
          <span>Accumulates smoothly along any [data-snow-pile] surface</span>
        </div>
        <div className="flex items-center gap-2.5 opacity-75">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#7BB4ED]" />
          <span>Grows deterministic frost crystals on [data-snow-frost] edges</span>
        </div>
      </div>

      {/* Outer composer shell: accumulates snow along top rim */}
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
          <span>This Computer</span>
          <span>solstice-ui</span>
        </div>

        {/* Inner input surface: receives procedural edge frost */}
        <div
          data-snow-frost={frostIntensity}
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
            Ask anything, @ to mention, / for actions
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
