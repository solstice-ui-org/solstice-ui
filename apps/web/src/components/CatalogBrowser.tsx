import {
  ASSET_STATUS_LABELS,
  type AssetBundleMetrics,
  type AssetStatus,
  formatBytesKb,
  type UiPreviewSpec,
} from '@solstice-ui/registry-schema';
import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import BlockCardPreview from './BlockCardPreview';
import LiveCardPreview from './LiveCardPreview';

export interface CatalogItemView {
  slug: string;
  href: string;
  title: string;
  description: string;
  category: string;
  categoryLabel: string;
  status: AssetStatus;
  tags: string[];
  footerMeta: string;
  coverUrl?: string;
  livePreview?: UiPreviewSpec;
  blockPreview?: {
    stageTheme: 'auto' | 'light' | 'dark';
  };
  metrics?: AssetBundleMetrics;
}

export interface CatalogBrowserProps {
  items: CatalogItemView[];
  searchPlaceholder?: string;
  emptyHint?: string;
}

export default function CatalogBrowser({
  items,
  searchPlaceholder = '按名称、特性或标签筛选...',
  emptyHint = '没有匹配的资产，试试清除筛选条件或换个关键词。',
}: CatalogBrowserProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const categories = useMemo(() => {
    const counts = new Map<string, { id: string; label: string; count: number }>();
    for (const item of items) {
      const existing = counts.get(item.category);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(item.category, {
          id: item.category,
          label: item.categoryLabel,
          count: 1,
        });
      }
    }
    return Array.from(counts.values());
  }, [items]);

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const tag of item.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [items]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedTag && !item.tags.includes(selectedTag)) return false;
      if (!normalized) return true;
      const haystack = [item.title, item.slug, item.description, item.categoryLabel, ...item.tags]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [items, query, selectedCategory, selectedTag]);

  const hasFilters = selectedCategory !== 'all' || selectedTag !== null || query.trim() !== '';

  return (
    <div className="space-y-6">
      {/* 筛选控制栏 */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="按分类筛选"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                selectedCategory === 'all'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]',
              ].join(' ')}
            >
              <span>全部</span>
              <span className="font-mono text-[11px] opacity-75">{items.length}</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  selectedCategory === cat.id
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]',
                ].join(' ')}
              >
                <span>{cat.label}</span>
                <span className="font-mono text-[11px] opacity-75">{cat.count}</span>
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--ink-muted)]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] py-1.5 pr-8 pl-8 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="清空搜索词"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {topTags.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] text-[var(--ink-muted)]">标签</span>
              {topTags.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedTag(active ? null : tag)}
                    className={[
                      'rounded-md border px-2 py-0.5 text-[11px] transition-colors',
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]',
                    ].join(' ')}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedTag(null);
                  setQuery('');
                }}
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                重置筛选（显示 {filtered.length}/{items.length}）
              </button>
            )}
          </div>
        )}
      </div>

      {/* 资产卡片网格：统一 16:10 视觉舞台 + 底部元信息 */}
      {filtered.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2">
          {filtered.map((item) => {
            const coreSize = item.metrics?.coreGzipBytes
              ? `Core ${formatBytesKb(item.metrics.coreGzipBytes)}`
              : null;

            return (
              <a
                key={item.slug}
                href={item.href}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--border-strong)]"
              >
                {item.livePreview ? (
                  <LiveCardPreview
                    slug={item.slug}
                    title={item.title}
                    preview={item.livePreview}
                    coverUrl={item.coverUrl}
                  />
                ) : item.blockPreview ? (
                  <BlockCardPreview
                    slug={item.slug}
                    title={item.title}
                    stageTheme={item.blockPreview.stageTheme}
                  />
                ) : item.coverUrl ? (
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-subtle)]">
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                    />
                  </div>
                ) : null}

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base font-semibold tracking-[-0.015em] text-[var(--ink)] group-hover:text-[var(--accent)]">
                        {item.title}
                      </h2>
                      <span className="shrink-0 rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-xs text-[var(--ink-secondary)]">
                        {ASSET_STATUS_LABELS[item.status]}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5 text-xs text-[var(--ink-muted)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-[var(--ink-secondary)]">
                        {item.categoryLabel}
                      </span>
                      {coreSize && (
                        <span className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[11px]">
                          {coreSize}
                        </span>
                      )}
                    </div>
                    <span>{item.footerMeta}</span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-14 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">{emptyHint}</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedTag(null);
              setQuery('');
            }}
            className="mt-4 inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            查看全部资产
          </button>
        </div>
      )}
    </div>
  );
}
