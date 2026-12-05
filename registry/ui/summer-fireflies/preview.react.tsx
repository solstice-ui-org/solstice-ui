import {
  type SeasonalPreset,
  SummerFireflies,
  type SummerFirefliesTheme,
} from '@solstice-ui/react/summer-fireflies';
import { useRef } from 'react';

export interface SummerFirefliesPreviewProps {
  preset?: SeasonalPreset;
  density?: number;
  speed?: number;
  glowRadius?: number;
  interactive?: boolean;
  showToggle?: boolean;
  theme?: SummerFirefliesTheme;
  resetSignal?: number;
}

const DEFAULT_DENSITY = 30;
const DEFAULT_SPEED = 1;
const DEFAULT_GLOW_RADIUS = 18;

export default function SummerFirefliesPreview({
  preset = 'balanced',
  density = DEFAULT_DENSITY,
  speed = DEFAULT_SPEED,
  glowRadius = DEFAULT_GLOW_RADIUS,
  interactive = true,
  showToggle = true,
  theme = 'light',
  resetSignal = 0,
}: SummerFirefliesPreviewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isDark = theme === 'dark';

  // When switching presets without dragging sliders, let the preset's profile drive count/glow/speed
  const effectiveDensity =
    preset !== 'balanced' && density === DEFAULT_DENSITY ? undefined : density;
  const effectiveSpeed = preset !== 'balanced' && speed === DEFAULT_SPEED ? undefined : speed;
  const effectiveGlowRadius =
    preset !== 'balanced' && glowRadius === DEFAULT_GLOW_RADIUS ? undefined : glowRadius;

  return (
    <div
      ref={stageRef}
      data-theme={theme}
      className={[
        'relative flex min-h-[340px] w-full flex-col items-center justify-end overflow-hidden px-5 pt-20 pb-8 transition-colors sm:px-10',
        isDark
          ? 'bg-gradient-to-b from-[#09121B] via-[#0D1824] to-[#11202C] text-[#ECF2FA]'
          : 'bg-gradient-to-b from-[#FFFFFF] via-[#FCFDF9] to-[#F4F8F4] text-[#142033]',
      ].join(' ')}
    >
      <div
        aria-hidden="true"
        className={[
          'pointer-events-none absolute inset-x-0 bottom-0 h-40 transition-opacity',
          isDark
            ? 'bg-[radial-gradient(ellipse_at_bottom,rgba(184,233,134,0.09),transparent_70%)]'
            : 'bg-[radial-gradient(ellipse_at_bottom,rgba(212,164,56,0.08),transparent_70%)]',
        ].join(' ')}
      />

      <SummerFireflies
        containerRef={stageRef}
        preset={preset}
        density={effectiveDensity}
        speed={effectiveSpeed}
        glowRadius={effectiveGlowRadius}
        interactive={interactive}
        showToggle={showToggle}
        toggleLabel={{ hide: '隐藏萤火', show: '开启萤火' }}
        theme={theme}
        respectReducedMotion={false}
        resetSignal={resetSignal}
      />

      <div className="relative z-10 mb-8 w-full max-w-[600px] space-y-2.5 pl-2 text-[14px]">
        <div className="flex items-center gap-2.5 opacity-85">
          <span
            className={[
              'inline-block h-2.5 w-2.5 rounded-full',
              isDark
                ? 'bg-[#E6F58E] shadow-[0_0_8px_rgba(230,245,142,0.75)]'
                : 'bg-[#D4A438] shadow-[0_0_6px_rgba(212,164,56,0.45)]',
            ].join(' ')}
          />
          <span>标记 [data-firefly-attract] 的元素顶边与边角会轻柔聚拢夏萤</span>
        </div>
        <div className="flex items-center gap-2.5 opacity-75">
          <span
            className={[
              'inline-block h-2.5 w-2.5 rounded-full',
              isDark
                ? 'bg-[#B8E986] shadow-[0_0_8px_rgba(184,233,134,0.65)]'
                : 'bg-[#7CB9A8] shadow-[0_0_6px_rgba(124,185,168,0.45)]',
            ].join(' ')}
          />
          <span>移动光标轻拂画布，近处萤火会沿气流优雅避让并微微提亮</span>
        </div>
      </div>

      <div
        data-firefly-attract=""
        className={[
          'relative z-10 w-full max-w-[600px] rounded-[22px] border p-2 transition-colors',
          isDark
            ? 'border-[#24384D] bg-[#111E2C]/92 shadow-[0_8px_30px_rgba(0,0,0,0.4)]'
            : 'border-[#E1E8DF] bg-[#F7FAF5]/95 shadow-[0_4px_20px_rgba(20,32,51,0.05)]',
        ].join(' ')}
      >
        <div
          className={[
            'flex items-center justify-between gap-4 px-3 pb-2 pt-0.5 text-xs',
            isDark ? 'text-[#8FA4BC]' : 'text-[#55687C]',
          ].join(' ')}
        >
          <div className="flex items-center gap-3">
            <span>夏夜时令 · 06-15 至 08-31</span>
            <span className="opacity-70">solstice-ui</span>
          </div>
          <span
            className={[
              'rounded-full px-2 py-0.5 text-[11px] font-medium',
              isDark ? 'bg-[#1A2D3E] text-[#E6F58E]' : 'bg-[#F4EEDB] text-[#9A6F18]',
            ].join(' ')}
          >
            {isDark ? '暮夜萤光' : '晴昼微尘'}
          </span>
        </div>

        <div
          className={[
            'relative overflow-hidden rounded-[16px] border px-4 pb-3 pt-3.5 transition-colors',
            isDark ? 'border-[#2A4158] bg-[#0D1723]/95' : 'border-[#D8E2D7] bg-white',
          ].join(' ')}
        >
          <p
            className={[
              'relative z-10 text-sm leading-relaxed',
              isDark ? 'text-[#9CB0C6]' : 'text-[#5F7286]',
            ].join(' ')}
          >
            微光只停留在卡片冠顶与留白处，中心文字始终清澈易读，适合为夏季站点增添安静的呼吸感。
          </p>
          <div className="relative z-10 mt-5 flex items-center justify-between text-xs">
            <span
              className={['font-medium', isDark ? 'text-[#DFECFA]' : 'text-[#203047]'].join(' ')}
            >
              Summer Fireflies (@solstice-ui/react)
            </span>
            <span
              className={[
                'inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold',
                isDark ? 'bg-[#E6F58E] text-[#0D1824]' : 'bg-[#1D2D3E] text-[#FDFBF5]',
              ].join(' ')}
            >
              ✦
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
