import type { SearchIndexItem } from '@solstice-ui/registry-schema';
import { CornerDownLeft, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

const KIND_LABELS: Record<SearchIndexItem['kind'], string> = {
  ui: '组件',
  design: '设计',
  lab: '实验室',
  work: '作品',
  doc: '文档',
};

export default function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchIndexItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    window.setTimeout(() => inputRef.current?.focus(), 10);

    if (items !== null || loading) return;
    setLoading(true);
    fetch('/search-index.json')
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SearchIndexItem[]) => {
        setItems(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        setItems([]);
      })
      .finally(() => setLoading(false));
  }, [open, items, loading]);

  const results = useMemo(() => {
    const list = items ?? [];
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return list.slice(0, 10);
    return list
      .filter((item) => {
        const text = [item.title, item.description, item.categoryLabel, ...item.tags]
          .join(' ')
          .toLowerCase();
        return text.includes(trimmed);
      })
      .slice(0, 12);
  }, [items, query]);

  const navigate = (href: string) => {
    setOpen(false);
    window.location.href = href;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setActiveIndex(0);
          setOpen(true);
        }}
        aria-label="搜索全站组件、设计与文档"
        title="搜索全站（⌘K / Ctrl+K）"
        className="inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
      >
        <Search size={14} aria-hidden="true" />
        <span className="hidden md:inline">搜索...</span>
        <kbd className="hidden rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)] sm:inline">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="全站命令搜索"
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20"
        >
          <button
            type="button"
            aria-label="关闭搜索背景遮罩"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-0 cursor-default bg-slate-950/45 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl">
            <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
              <Search size={16} aria-hidden="true" className="shrink-0 text-[var(--ink-muted)]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex((prev) =>
                      results.length ? (prev - 1 + results.length) % results.length : 0,
                    );
                  } else if (e.key === 'Enter' && results[activeIndex]) {
                    e.preventDefault();
                    navigate(results[activeIndex].href);
                  }
                }}
                placeholder="搜索组件、网页设计、实验室、案例或文档..."
                className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="关闭搜索面板"
                className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <X size={15} />
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2">
              {loading ? (
                <p className="px-3 py-8 text-center text-xs text-[var(--ink-muted)]">
                  正在加载全站索引...
                </p>
              ) : results.length > 0 ? (
                <ul className="space-y-1">
                  {results.map((item, idx) => {
                    const selected = idx === activeIndex;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => navigate(item.href)}
                          className={[
                            'flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                            selected
                              ? 'bg-[var(--accent-soft)] text-[var(--ink)]'
                              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]',
                          ].join(' ')}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="shrink-0 rounded bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)] ring-1 ring-[var(--border)]">
                                {KIND_LABELS[item.kind]}
                              </span>
                              <span className="truncate text-sm font-medium text-[var(--ink)]">
                                {item.title}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-1 text-xs text-[var(--ink-muted)]">
                              {item.description}
                            </p>
                          </div>
                          <CornerDownLeft
                            size={14}
                            aria-hidden="true"
                            className={[
                              'mt-1 shrink-0',
                              selected ? 'text-[var(--accent)]' : 'opacity-0',
                            ].join(' ')}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="px-3 py-8 text-center text-xs text-[var(--ink-muted)]">
                  没有找到与「{query}」匹配的内容。
                </p>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg)]/60 px-4 py-2 text-[11px] text-[var(--ink-muted)]">
              <span>↑↓ 选择 · Enter 打开 · Esc 关闭</span>
              <span>Solstice UI 全站索引</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
