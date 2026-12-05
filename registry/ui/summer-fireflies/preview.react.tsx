import { type SeasonalPreset, SummerFireflies } from '@solstice-ui/react/summer-fireflies';
import type { UiPreviewComponentProps } from '@solstice-ui/registry-schema';
import { useRef } from 'react';

export interface SummerFirefliesPreviewProps extends UiPreviewComponentProps {
  preset?: SeasonalPreset;
  density?: number;
  speed?: number;
  glowRadius?: number;
  interactive?: boolean;
  showToggle?: boolean;
}

export default function SummerFirefliesPreview({
  preset = 'balanced',
  density,
  speed,
  glowRadius,
  interactive = true,
  showToggle = true,
  theme = 'dark',
  active = true,
  surface = 'stage',
  resetSignal = 0,
}: SummerFirefliesPreviewProps) {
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
          ? 'bg-gradient-to-br from-[#08111B] via-[#0E1E2C] to-[#142A36] text-[#ECF2FA]'
          : 'bg-gradient-to-br from-[#FFFFFF] via-[#FBFDF7] to-[#F1F7F1] text-[#142033]',
      ].join(' ')}
    >
      <div
        aria-hidden="true"
        className={[
          'pointer-events-none absolute inset-x-0 bottom-0 h-36 transition-opacity',
          isDark
            ? 'bg-[radial-gradient(ellipse_at_bottom,rgba(196,238,136,0.13),transparent_72%)]'
            : 'bg-[radial-gradient(ellipse_at_bottom,rgba(212,164,56,0.1),transparent_72%)]',
        ].join(' ')}
      />

      <SummerFireflies
        containerRef={stageRef}
        enabled={isCard ? active : active ? undefined : false}
        preset={preset}
        density={density ?? (isCard ? 24 : undefined)}
        speed={speed}
        glowRadius={glowRadius}
        interactive={interactive}
        showToggle={isCard ? false : showToggle}
        toggleLabel={{ hide: '隐藏萤火', show: '开启萤火' }}
        theme={theme}
        respectReducedMotion={false}
        resetSignal={resetSignal}
      />

      {!isCard && (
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
      )}

      <div
        data-firefly-attract=""
        className={[
          'relative z-10 w-full rounded-[22px] border p-2 transition-colors',
          isCard ? 'max-w-[440px]' : 'max-w-[600px]',
          isDark
            ? 'border-[#24394E] bg-[#0F1D2B]/92 shadow-[0_10px_30px_rgba(0,0,0,0.42)]'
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
            <span className="hidden opacity-70 sm:inline">solstice-ui</span>
          </div>
          <span
            className={[
              'rounded-full px-2 py-0.5 text-[11px] font-medium',
              isDark ? 'bg-[#182B3A] text-[#E6F58E]' : 'bg-[#F4EEDB] text-[#9A6F18]',
            ].join(' ')}
          >
            {isDark ? '暮夜萤光' : '晴昼微尘'}
          </span>
        </div>

        <div
          className={[
            'relative overflow-hidden rounded-[16px] border px-4 pb-3 pt-3.5 transition-colors',
            isDark ? 'border-[#294158] bg-[#0B1622]/95' : 'border-[#D8E2D7] bg-white',
          ].join(' ')}
        >
          <p
            className={[
              'relative z-10 leading-relaxed',
              isCard ? 'line-clamp-1 text-[13px]' : 'text-sm',
              isDark ? 'text-[#9CB0C6]' : 'text-[#5F7286]',
            ].join(' ')}
          >
            微光只停留在卡片冠顶与留白处，中心文字始终清澈易读，适合为夏季站点增添安静的呼吸感。
          </p>
          <div
            className={[
              'relative z-10 flex items-center justify-between text-xs',
              isCard ? 'mt-3.5' : 'mt-5',
            ].join(' ')}
          >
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
