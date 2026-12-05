import { type FrostIntensity, WinterSnow } from '@solstice-ui/react/winter-snow';
import { CornerDownLeft, Snowflake, Sparkles } from 'lucide-react';
import { type FormEvent, useRef, useState } from 'react';

const QUICK_PROMPTS = [
  '帮我给顶部导航和对话框叠加冬日轻霜',
  '把季节自动窗口调整为 12-01 至 01-01',
  '切换为克制点缀 preset 保持表单清爽',
] as const;

export default function SeasonalCommandBarDemo() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [frost, setFrost] = useState<FrostIntensity>('medium');
  const [snowEnabled, setSnowEnabled] = useState(true);
  const nextHistoryIdRef = useRef(2);
  const [history, setHistory] = useState<Array<{ id: number; text: string }>>([
    { id: 1, text: '已挂载 WinterSnow（pointer-events: none），输入和快捷键零拦截' },
  ]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const entryId = nextHistoryIdRef.current++;
    setHistory((prev) => [
      { id: entryId, text: `已接收指令：「${trimmed}」` },
      ...prev.slice(0, 2),
    ]);
    setQuery('');
  };

  return (
    <div
      ref={stageRef}
      className="not-prose relative my-8 overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-b from-[#F8FBFF] via-[#F1F6FC] to-[#E9F1FA] px-5 pt-16 pb-8 dark:from-[#0C141F] dark:via-[#101C2C] dark:to-[#132236]"
    >
      <WinterSnow
        containerRef={stageRef}
        enabled={snowEnabled}
        density={72}
        speed={0.95}
        wind={0.85}
        maxPileHeight={9}
        frostIntensity={frost}
        showToggle={false}
        theme="auto"
        respectReducedMotion={false}
      />

      <div className="relative z-10 mx-auto max-w-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
            真实可交互案例预览（可直接输入或切换结霜档位）
          </span>
          <div className="flex items-center gap-1.5">
            {(['none', 'light', 'medium', 'heavy'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setFrost(level)}
                className={[
                  'rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
                  frost === level
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                ].join(' ')}
              >
                {level === 'none'
                  ? '无霜'
                  : level === 'light'
                    ? '轻霜'
                    : level === 'medium'
                      ? '中霜'
                      : '浓霜'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSnowEnabled((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
            >
              <Snowflake className="h-3 w-3" />
              <span>{snowEnabled ? '暂停' : '开启'}</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          data-snow-pile=""
          className="rounded-[22px] border border-[var(--border)] bg-[var(--surface-subtle)]/90 p-2 shadow-[0_8px_28px_rgba(20,32,51,0.08)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.42)]"
        >
          <div
            data-snow-frost={frost}
            className="relative overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-3.5"
          >
            <div className="relative z-10 flex items-center gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="输入指令按回车测试，积雪与结霜层完全不阻断输入..."
                className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="提交测试指令"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--ink)] text-[var(--surface)] transition-opacity hover:opacity-90"
              >
                <CornerDownLeft className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="relative z-10 mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-2.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setQuery(prompt)}
                  className="rounded-md bg-[var(--surface-subtle)] px-2 py-1 text-[11px] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </form>

        <ul className="mt-3 space-y-1 px-1 text-xs text-[var(--ink-secondary)]">
          {history.map((item) => (
            <li key={item.id} className="font-mono">
              · {item.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
