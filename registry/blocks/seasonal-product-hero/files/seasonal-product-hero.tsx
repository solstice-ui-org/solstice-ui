'use client';

import { WinterSnow } from '@solstice-ui/react/winter-snow';
import { ArrowUpRight, Check, Command, Snowflake, Sparkles, Terminal } from 'lucide-react';
import { useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PromptScenario {
  id: string;
  command: string;
  label: string;
  summary: string;
  outputLines: string[];
  latency: string;
}

const SCENARIOS: readonly PromptScenario[] = [
  {
    id: 'registry',
    command: 'shadcn add @solstice/winter-snow',
    label: '拉取自包含源码',
    summary: '将零依赖核心引擎与 React 薄封装直接写入当前仓库。',
    outputLines: [
      '✓ 写入 lib/solstice-ui/winter-snow/index.ts (3.1 kB)',
      '✓ 写入 components/solstice-ui/winter-snow.tsx',
      '✓ 零外部运行时依赖，已自动重写路径别名',
    ],
    latency: '380ms',
  },
  {
    id: 'window',
    command: 'activeWindow={{ from: "12-01", to: "01-01" }}',
    label: '按节气自动启停',
    summary: '跨年区间自动感知，窗口外完全静默，无需人工上下线。',
    outputLines: [
      '✓ 当前日期命中冬日窗口 (12-01 → 01-01)',
      '✓ 已绑定 2 处 [data-snow-pile] 圆角承载面',
      '✓ prefers-reduced-motion 降级守卫已就绪',
    ],
    latency: '0ms',
  },
  {
    id: 'theme',
    command: 'data-snow-frost="light" theme="auto"',
    label: '跟随系统明暗主题',
    summary: '自动跟随 shadcn 浅/深色变量切换冰蓝与霜白色阶。',
    outputLines: [
      '✓ 检测到语义 Token (--background / --card / --border)',
      '✓ 边缘结晶仅覆盖容器外缘，中心输入区 100% 通透',
      '✓ 页签切到后台自动暂停 requestAnimationFrame',
    ],
    latency: '16ms',
  },
] as const;

export interface SeasonalProductHeroProps {
  /** 是否默认开启局部冬日飘雪氛围，默认 true */
  defaultAtmosphere?: boolean;
  /** 可选自定义类名 */
  className?: string;
}

export function SeasonalProductHero({
  defaultAtmosphere = true,
  className,
}: SeasonalProductHeroProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [atmosphereOn, setAtmosphereOn] = useState(defaultAtmosphere);
  const [activeId, setActiveId] = useState<string>(SCENARIOS[0]?.id ?? 'registry');
  const [copied, setCopied] = useState(false);

  const activeScenario = SCENARIOS.find((item) => item.id === activeId) ?? SCENARIOS[0];

  const handleCopyCommand = async () => {
    if (!activeScenario) return;
    try {
      await navigator.clipboard.writeText(activeScenario.command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <section
      ref={stageRef}
      className={cn(
        'relative min-h-[700px] w-full overflow-hidden bg-background text-foreground',
        className,
      )}
    >
      <WinterSnow
        containerRef={stageRef}
        enabled={atmosphereOn}
        density={64}
        speed={0.92}
        wind={0.85}
        maxPileHeight={8}
        frostIntensity="light"
        showToggle={false}
        theme="auto"
      />

      {/* 顶栏导航 */}
      <header className="relative z-10 border-b border-border/80 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-6">
            <a
              href="#hero-top"
              className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span>Solstice Studio</span>
            </a>

            <nav className="hidden items-center gap-5 text-sm text-muted-foreground md:flex">
              <a href="#capabilities" className="transition-colors hover:text-foreground">
                设计系统
              </a>
              <a href="#capabilities" className="transition-colors hover:text-foreground">
                动效原语
              </a>
              <a href="#capabilities" className="transition-colors hover:text-foreground">
                发布日志
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              aria-pressed={atmosphereOn}
              onClick={() => setAtmosphereOn((prev) => !prev)}
              className="gap-1.5"
            >
              <Snowflake className="h-3.5 w-3.5" />
              <span>{atmosphereOn ? '关闭飘雪' : '开启飘雪'}</span>
            </Button>
            <Button size="sm" className="hidden sm:inline-flex">
              立即开始
            </Button>
          </div>
        </div>
      </header>

      {/* 主英雄区：非对称双栏 */}
      <div
        id="hero-top"
        className="relative z-10 mx-auto max-w-6xl px-5 pt-14 pb-16 sm:px-8 lg:pt-20 lg:pb-20"
      >
        <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          {/* 左侧编辑风文案区 */}
          <div className="max-w-xl">
            <Badge
              variant="outline"
              className="mb-5 border-border bg-card/80 text-muted-foreground"
            >
              Solstice V2 · 开放注册表与区块体系
            </Badge>

            <h1 className="text-[clamp(2rem,4.4vw,3.35rem)] leading-[1.12] font-semibold tracking-[-0.03em] text-foreground">
              把克制的自然氛围，织进日常工作的软件界面。
            </h1>

            <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-muted-foreground sm:text-[17px]">
              用标准 shadcn 语义变量构建整洁稳定的界面骨架，再通过声明式 HTML
              属性叠加随圆角贴合的季节物理动效。组件与整页设计共享同一份源码，复制即可拥有。
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg">
                <span>探索组件与区块</span>
                <ArrowUpRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="lg" onClick={handleCopyCommand}>
                {copied ? <Check className="h-4 w-4" /> : <Terminal className="h-4 w-4" />}
                <span>{copied ? '已复制命令' : '复制 CLI 命令'}</span>
              </Button>
            </div>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-border pt-6">
              <div>
                <dt className="text-xs text-muted-foreground">核心引擎</dt>
                <dd className="mt-1 text-lg font-semibold tracking-tight text-foreground">
                  0 依赖
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">分发通道</dt>
                <dd className="mt-1 text-lg font-semibold tracking-tight text-foreground">
                  CLI + npm
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">主题适配</dt>
                <dd className="mt-1 text-lg font-semibold tracking-tight text-foreground">
                  shadcn 原生
                </dd>
              </div>
            </dl>
          </div>

          {/* 右侧互动指令舞台（承载真实积雪与轻霜） */}
          <div className="w-full">
            <div
              data-snow-pile=""
              className="rounded-2xl border border-border bg-muted/55 p-2.5 shadow-sm backdrop-blur-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 pb-2.5 pt-1 text-xs text-muted-foreground">
                <div className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Command className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>工作台指令表面</span>
                </div>
                <span className="font-mono text-[11px]">data-snow-pile</span>
              </div>

              <div
                data-snow-frost="light"
                className="relative overflow-hidden rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5"
              >
                {/* 场景切换胶囊 */}
                <div className="relative z-10 flex flex-wrap gap-1.5">
                  {SCENARIOS.map((item) => {
                    const selected = item.id === activeScenario?.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveId(item.id)}
                        className={cn(
                          'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                          selected
                            ? 'border-primary/25 bg-primary text-primary-foreground'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* 选中命令与输出 */}
                {activeScenario && (
                  <div className="relative z-10 mt-4 space-y-3.5">
                    <div className="rounded-lg border border-border bg-muted/60 px-3 py-2.5 font-mono text-xs text-foreground">
                      <span className="mr-2 select-none text-muted-foreground">$</span>
                      <span className="break-all">{activeScenario.command}</span>
                    </div>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {activeScenario.summary}
                    </p>

                    <div className="space-y-1.5 rounded-lg border border-border/80 bg-background/85 p-3 font-mono text-[11.5px] leading-relaxed text-muted-foreground">
                      {activeScenario.outputLines.map((line) => (
                        <div key={line}>{line}</div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
                      <span>响应耗时 {activeScenario.latency}</span>
                      <span>点击上方标签实时切换预览</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 底部三栏建筑感细线能力带 */}
      <div id="capabilities" className="relative z-10 border-t border-border bg-muted/25">
        <div className="mx-auto grid max-w-6xl divide-y divide-border px-5 sm:px-8 md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="py-6 md:pr-8">
            <h2 className="text-sm font-semibold text-foreground">语义 Token 自动换肤</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              完全遵循 shadcn 背景、前景、边框与主色变量，安装进你的项目即自动匹配既有品牌体系。
            </p>
          </div>
          <div className="py-6 md:px-8">
            <h2 className="text-sm font-semibold text-foreground">跨框架零侵入叠加</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              画布层自动忽略指针事件，只在圆角顶边与外缘绘制物理细节，不打断表单输入与键盘焦点。
            </p>
          </div>
          <div className="py-6 md:pl-8">
            <h2 className="text-sm font-semibold text-foreground">响应式断点真机保真</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              从 390px 移动端到宽屏工作台逐级排布，导航、双栏节奏与指令表面均可无痛直接二次定制。
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
