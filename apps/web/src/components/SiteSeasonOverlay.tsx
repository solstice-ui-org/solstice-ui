import { AutumnLeaves } from '@solstice-ui/react/autumn-leaves';
import { SpringPetals } from '@solstice-ui/react/spring-petals';
import { SummerFireflies } from '@solstice-ui/react/summer-fireflies';
import { WinterSnow } from '@solstice-ui/react/winter-snow';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

export type SeasonId = 'winter-snow' | 'spring-petals' | 'summer-fireflies' | 'autumn-leaves';

interface SeasonMeta {
  id: SeasonId;
  shortLabel: string;
  title: string;
  dotColor: string;
  windowLabel: string;
  stageHint: string;
  href: string;
}

const SEASONS: readonly SeasonMeta[] = [
  {
    id: 'winter-snow',
    shortLabel: '冬雪',
    title: 'Winter Snow',
    dotColor: '#6EA8E5',
    windowLabel: '12-01 ~ 01-01',
    stageHint:
      '正在当前页面运行冬日飘雪：标记 data-snow-pile 与 data-snow-frost 即可沿圆角积雪结霜',
    href: '/ui/winter-snow',
  },
  {
    id: 'spring-petals',
    shortLabel: '春樱',
    title: 'Spring Petals',
    dotColor: '#E88EB0',
    windowLabel: '03-15 ~ 04-20',
    stageHint:
      '正在当前页面运行春日落樱：标记 data-petal-rest 与 data-petal-glow 即可沿圆角栖落与微光',
    href: '/ui/spring-petals',
  },
  {
    id: 'summer-fireflies',
    shortLabel: '夏萤',
    title: 'Summer Fireflies',
    dotColor: '#C9A83B',
    windowLabel: '06-15 ~ 08-31',
    stageHint: '正在当前页面运行夏夜萤火：标记 data-firefly-attract 即可吸引萤火环绕并轻柔避让指针',
    href: '/ui/summer-fireflies',
  },
  {
    id: 'autumn-leaves',
    shortLabel: '秋叶',
    title: 'Autumn Leaves',
    dotColor: '#D9822B',
    windowLabel: '09-22 ~ 11-25',
    stageHint: '正在当前页面运行秋风落叶：标记 data-leaf-pile 即可沿圆角肩部切线方向自然贴合停驻',
    href: '/ui/autumn-leaves',
  },
] as const;

export interface SiteSeasonOverlayProps {
  siteUrl: string;
  reactVersion: string;
}

export default function SiteSeasonOverlay({ siteUrl, reactVersion }: SiteSeasonOverlayProps) {
  const [seasonId, setSeasonId] = useState<SeasonId>('winter-snow');
  const [installChannel, setInstallChannel] = useState<'shadcn' | 'npm'>('shadcn');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeSeason = SEASONS.find((item) => item.id === seasonId) ?? SEASONS[0];
  const shadcnCmd = `npx shadcn@latest add ${siteUrl}/r/${activeSeason.id}.json`;

  const handleCopy = async (id: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <>
      {seasonId === 'winter-snow' && (
        <WinterSnow
          storageKey="solstice-home-winter-snow"
          density={112}
          speed={1}
          maxPileHeight={9.5}
          frostIntensity="medium"
          theme="auto"
          respectReducedMotion={true}
          toggleLabel={{ hide: '隐藏下雪', show: '开启下雪' }}
          toggleClassName="!top-[76px] !right-5 sm:!right-8"
        />
      )}

      {seasonId === 'spring-petals' && (
        <SpringPetals
          storageKey="solstice-home-spring-petals"
          density={52}
          speed={1}
          wind={1}
          restingPetals={12}
          glowIntensity="light"
          theme="auto"
          respectReducedMotion={true}
          toggleLabel={{ hide: '隐藏落樱', show: '开启落樱' }}
          toggleClassName="!top-[76px] !right-5 sm:!right-8"
        />
      )}

      {seasonId === 'summer-fireflies' && (
        <SummerFireflies
          storageKey="solstice-home-summer-fireflies"
          density={46}
          speed={1}
          glowRadius={16}
          interactive={true}
          theme="auto"
          respectReducedMotion={true}
          toggleLabel={{ hide: '隐藏萤火', show: '开启萤火' }}
          toggleClassName="!top-[76px] !right-5 sm:!right-8"
        />
      )}

      {seasonId === 'autumn-leaves' && (
        <AutumnLeaves
          storageKey="solstice-home-autumn-leaves"
          density={36}
          speed={1}
          wind={1}
          maxRestingLeaves={12}
          theme="auto"
          respectReducedMotion={true}
          toggleLabel={{ hide: '隐藏落叶', show: '开启落叶' }}
          toggleClassName="!top-[76px] !right-5 sm:!right-8"
        />
      )}

      {/* 实时四季切换栏 + 演示舞台 */}
      <div className="mt-12 max-w-3xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="切换首页四季实时氛围"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-[0_2px_10px_rgba(20,32,51,0.04)] dark:shadow-none"
          >
            {SEASONS.map((season) => {
              const active = season.id === seasonId;
              return (
                <button
                  key={season.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSeasonId(season.id)}
                  className={[
                    'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: season.dotColor, opacity: active ? 1 : 0.65 }}
                  />
                  <span>{season.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 text-xs text-[var(--ink-muted)]">
            <span>
              推荐季节窗口{' '}
              <code className="text-[var(--ink-secondary)]">{activeSeason.windowLabel}</code>
            </span>
          </div>
        </div>

        <div
          data-snow-pile=""
          data-petal-rest=""
          data-firefly-attract=""
          data-leaf-pile=""
          data-season-surface=""
          className="rounded-[24px] border border-[var(--border)] bg-[var(--surface-subtle)]/80 p-2.5 shadow-[0_10px_34px_rgba(20,32,51,0.06)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.38)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1 text-xs text-[var(--ink-secondary)]">
            <span>{activeSeason.stageHint}</span>
            <a
              href={activeSeason.href}
              className="shrink-0 font-medium text-[var(--accent)] hover:underline"
            >
              在线调参体验
            </a>
          </div>

          <div
            data-snow-frost="medium"
            data-petal-glow="light"
            className="relative overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
          >
            <div className="relative z-10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setInstallChannel('shadcn')}
                    className={[
                      'rounded-md px-2.5 py-1 font-medium transition-colors',
                      installChannel === 'shadcn'
                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                    ].join(' ')}
                  >
                    shadcn CLI（同步 main）
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstallChannel('npm')}
                    className={[
                      'rounded-md px-2.5 py-1 font-medium transition-colors',
                      installChannel === 'npm'
                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                    ].join(' ')}
                  >
                    npm 包（v{reactVersion}）
                  </button>
                </div>

                <span className="text-xs text-[var(--ink-muted)]">
                  {installChannel === 'shadcn'
                    ? `一键拷贝 ${activeSeason.title} 自包含源码`
                    : '按需安装 React 封装或零依赖纯 TS 核心'}
                </span>
              </div>

              {installChannel === 'shadcn' ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5">
                  <code className="overflow-x-auto whitespace-nowrap text-xs text-[var(--ink)]">
                    {shadcnCmd}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy('shadcn', shadcnCmd)}
                    aria-label="复制 shadcn 安装命令"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                  >
                    {copiedId === 'shadcn' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedId === 'shadcn' ? '已复制' : '复制'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {[
                    { id: 'npm-react', badge: 'React', cmd: 'pnpm add @solstice-ui/react' },
                    { id: 'npm-core', badge: 'Core（纯 TS）', cmd: 'pnpm add @solstice-ui/core' },
                  ].map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="shrink-0 rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                          {item.badge}
                        </span>
                        <code className="overflow-x-auto whitespace-nowrap text-xs text-[var(--ink)]">
                          {item.cmd}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.cmd)}
                        aria-label={`复制 ${item.badge} 安装命令`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                      >
                        {copiedId === item.id ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedId === item.id ? '已复制' : '复制'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--ink-muted)]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {SEASONS.map((season) => (
                    <a
                      key={season.id}
                      href={season.href}
                      className={[
                        'rounded-md border px-2 py-0.5 transition-colors',
                        season.id === seasonId
                          ? 'border-[var(--border-strong)] bg-[var(--surface-subtle)] font-medium text-[var(--ink)]'
                          : 'border-[var(--border)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]',
                      ].join(' ')}
                    >
                      {season.title}
                    </a>
                  ))}
                </div>
                <span>统一支持 preset 强度预设与 activeWindow 自动启停</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
