import { Search, X } from 'lucide-react';
import { QUOTE_CATEGORIES } from '../types/quote.ts';
import type { QuoteCategory, QuoteRecord, TagSummary } from '../types/quote.ts';
import {
  formatAccessionId,
  formatCategoryLabel,
  formatTimestamp,
} from '../utils/share.ts';
import { ShareActions } from './ShareActions.tsx';

interface HistorySectionProps {
  quotes: QuoteRecord[];
  totalCount: number;
  filteredCount: number;
  categoryCounts: Record<'all' | QuoteCategory, number>;
  availableTags: TagSummary[];
  selectedCategory: 'all' | QuoteCategory;
  selectedTag: string | null;
  searchQuery: string;
  isLoading: boolean;
  onCategoryChange: (category: 'all' | QuoteCategory) => void;
  onTagChange: (tag: string | null) => void;
  onSearchChange: (query: string) => void;
  onClearFilters: () => void;
  onSelectFeaturedQuote: (quote: QuoteRecord) => void;
}

export function HistorySection({
  quotes,
  totalCount,
  filteredCount,
  categoryCounts,
  availableTags,
  selectedCategory,
  selectedTag,
  searchQuery,
  isLoading,
  onCategoryChange,
  onTagChange,
  onSearchChange,
  onClearFilters,
  onSelectFeaturedQuote,
}: HistorySectionProps) {
  const hasActiveFilter =
    selectedCategory !== 'all' || selectedTag !== null || searchQuery.trim().length > 0;

  return (
    <section id="topics" aria-labelledby="history-heading" className="py-12 border-t border-neutral-200">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-neutral-500">
            SQLite Persistence · Last 10 Entries
          </p>
          <h2
            id="history-heading"
            className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-neutral-950 text-balance"
          >
            Saved Quote History
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-neutral-600">
          <div>
            <span className="text-neutral-500">Showing </span>
            <span className="font-mono tabular-nums font-medium text-neutral-950">
              {quotes.length}
            </span>
            <span className="text-neutral-500"> of </span>
            <span className="font-mono tabular-nums font-medium text-neutral-950">
              {filteredCount}
            </span>
            <span className="text-neutral-500"> matching</span>
          </div>
          <span aria-hidden="true" className="text-neutral-300">
            |
          </span>
          <div>
            <span className="text-neutral-500">Total archived: </span>
            <span className="font-mono tabular-nums font-medium text-neutral-950">
              {totalCount}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Topic Filter Bar */}
      <div className="mt-8 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter quote history by topic"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F7F7F6] border border-neutral-200 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => onCategoryChange('all')}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A8A] ${
                selectedCategory === 'all'
                  ? 'bg-white text-neutral-950 shadow-xs border border-neutral-200'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              All <span className="font-mono tabular-nums ml-1 text-neutral-500">{categoryCounts.all}</span>
            </button>

            {QUOTE_CATEGORIES.map((category) => {
              const active = selectedCategory === category.id;
              const count = categoryCounts[category.id] ?? 0;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onCategoryChange(category.id)}
                  className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A8A] ${
                    active
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {category.label}{' '}
                  <span
                    className={`font-mono tabular-nums ml-1 ${
                      active ? 'text-white/80' : 'text-neutral-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search quote or author…"
              aria-label="Search saved quotes or authors"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-white border border-neutral-200 rounded-md text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        {/* Tag Filter Strip */}
        {availableTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-600 pt-1">
            <span className="font-medium text-neutral-500 uppercase tracking-wider">Tags:</span>
            {availableTags.map((item) => {
              const active = selectedTag === item.tag;
              return (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => onTagChange(active ? null : item.tag)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A8A] ${
                    active
                      ? 'font-semibold text-[#1E3A8A] underline underline-offset-4'
                      : 'text-neutral-600 hover:text-neutral-950 hover:underline underline-offset-4'
                  }`}
                >
                  #{item.tag}{' '}
                  <span className="font-mono tabular-nums text-neutral-400">({item.count})</span>
                </button>
              );
            })}

            {hasActiveFilter && (
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex items-center gap-1 ml-auto font-medium text-neutral-800 hover:text-[#1E3A8A] underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear filters</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* History List / Table */}
      <div id="history" className="mt-8">
        {isLoading ? (
          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {[0, 1, 2].map((skeleton) => (
              <div key={skeleton} className="py-6 space-y-3">
                <div className="h-3 w-40 bg-neutral-200 rounded animate-pulse" />
                <div className="h-6 w-full max-w-2xl bg-neutral-200 rounded animate-pulse" />
                <div className="h-4 w-32 bg-neutral-200 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : quotes.length === 0 ? (
          <div className="border-y border-neutral-200 py-14 text-center">
            <p className="font-serif text-2xl text-neutral-900">
              {hasActiveFilter
                ? 'No saved quotes match this topic filter.'
                : 'No quotes saved in history yet.'}
            </p>
            <p className="mt-2 text-sm text-neutral-600">
              {hasActiveFilter
                ? 'Try clearing your filter or fetch additional quotes to populate this topic.'
                : 'Click Fetch Quote above to pull and archive your first quote.'}
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-5 inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-medium text-neutral-900 bg-[#F7F7F6] border border-neutral-200 rounded-md hover:border-neutral-400 transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Show all saved quotes</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {quotes.map((item) => (
              <article
                key={item.id}
                className="py-6 sm:py-7 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start"
              >
                <div className="lg:col-span-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-neutral-500">
                    <span className="text-neutral-800 font-medium">
                      {formatAccessionId(item.id)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onCategoryChange(item.category)}
                      className="font-sans font-medium text-[#1E3A8A] hover:underline underline-offset-4"
                    >
                      {formatCategoryLabel(item.category)}
                    </button>
                  </div>
                  <time
                    dateTime={item.fetchedAt}
                    className="block text-xs font-mono tabular-nums text-neutral-500"
                  >
                    {formatTimestamp(item.fetchedAt)}
                  </time>
                  {item.tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs text-neutral-500">
                      {item.tags.map((tag, index) => (
                        <span key={tag} className="inline-flex items-center gap-1.5">
                          {index > 0 && <span aria-hidden="true">/</span>}
                          <button
                            type="button"
                            onClick={() => onTagChange(selectedTag === tag ? null : tag)}
                            className={`hover:text-neutral-900 hover:underline underline-offset-4 ${
                              selectedTag === tag ? 'text-[#1E3A8A] font-medium' : ''
                            }`}
                          >
                            #{tag}
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5">
                  <button
                    type="button"
                    onClick={() => onSelectFeaturedQuote(item)}
                    className="text-left group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
                  >
                    <p className="font-serif text-xl sm:text-2xl leading-snug text-neutral-950 group-hover:text-[#1E3A8A] transition-colors">
                      “{item.text}”
                    </p>
                  </button>
                  <p className="mt-2 text-sm font-medium text-neutral-700">— {item.author}</p>
                </div>

                <div className="lg:col-span-4 flex lg:justify-end">
                  <ShareActions quote={item} compact />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
