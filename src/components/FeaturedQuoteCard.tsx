import { CheckCircle2, Info, RefreshCw } from 'lucide-react';
import type { QuoteCategory, QuoteRecord } from '../types/quote.ts';
import {
  formatAccessionId,
  formatCategoryLabel,
  formatTimestamp,
} from '../utils/share.ts';
import { ShareActions } from './ShareActions.tsx';

interface FeaturedQuoteCardProps {
  quote: QuoteRecord | null;
  isLoadingInitial: boolean;
  isFetching: boolean;
  fetchNote: { type: 'saved' | 'duplicate'; message: string } | null;
  onFetchNew: () => void;
  onSelectCategory: (category: QuoteCategory) => void;
  onSelectTag: (tag: string) => void;
}

export function FeaturedQuoteCard({
  quote,
  isLoadingInitial,
  isFetching,
  fetchNote,
  onFetchNew,
  onSelectCategory,
  onSelectTag,
}: FeaturedQuoteCardProps) {
  return (
    <section id="featured" aria-labelledby="featured-heading" className="pt-10 pb-12">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-neutral-500">
            Commonplace Edition · Curated Archive
          </p>
          <h1
            id="featured-heading"
            className="mt-2 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-neutral-950 text-balance"
          >
            Quote Generator &amp; History
          </h1>
        </div>
        <p className="text-sm text-neutral-600 max-w-md leading-relaxed">
          Every quote is fetched through the backend service with timeout protection, classified by
          topic, and stored in SQLite without duplicates.
        </p>
      </div>

      <article className="bg-[#F7F7F6] border border-neutral-200 rounded-lg p-6 sm:p-10">
        {isLoadingInitial ? (
          <div className="py-10 space-y-5" aria-busy="true" aria-label="Loading quote">
            <div className="h-3.5 w-48 bg-neutral-200 rounded animate-pulse" />
            <div className="h-8 w-full max-w-3xl bg-neutral-200 rounded animate-pulse" />
            <div className="h-8 w-4/5 max-w-2xl bg-neutral-200 rounded animate-pulse" />
            <div className="h-4 w-36 bg-neutral-200 rounded animate-pulse" />
          </div>
        ) : quote ? (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-200">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                <span className="font-mono tabular-nums text-neutral-800 font-medium">
                  {formatAccessionId(quote.id)}
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onSelectCategory(quote.category)}
                  className="font-medium text-[#1E3A8A] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[#1E3A8A]"
                >
                  {formatCategoryLabel(quote.category)}
                </button>
                {quote.tags.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      {quote.tags.map((tag, index) => (
                        <span key={tag} className="inline-flex items-center gap-1.5">
                          {index > 0 && (
                            <span aria-hidden="true" className="text-neutral-400">
                              /
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectTag(tag)}
                            className="hover:text-neutral-950 hover:underline underline-offset-4 transition-colors"
                          >
                            #{tag}
                          </button>
                        </span>
                      ))}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <time
                  dateTime={quote.fetchedAt}
                  className="font-mono tabular-nums text-neutral-500"
                >
                  {formatTimestamp(quote.fetchedAt)}
                </time>
              </div>

              {fetchNote && (
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    fetchNote.type === 'saved' ? 'text-[#14532D]' : 'text-neutral-700'
                  }`}
                >
                  {fetchNote.type === 'saved' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{fetchNote.message}</span>
                </div>
              )}
            </div>

            <blockquote className="py-8 sm:py-10">
              <p className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.22] font-medium text-neutral-950 text-balance max-w-4xl">
                “{quote.text}”
              </p>
              <footer className="mt-6 text-base font-medium text-neutral-700">
                — {quote.author}
              </footer>
            </blockquote>

            <div className="pt-6 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <button
                type="button"
                onClick={onFetchNew}
                disabled={isFetching}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172D6E] disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isFetching ? 'Fetching Quote…' : 'Fetch New Quote'}</span>
              </button>

              <ShareActions quote={quote} />
            </div>
          </div>
        ) : (
          <div className="py-10 text-center sm:text-left">
            <p className="font-serif text-2xl text-neutral-900">
              Your commonplace archive is ready for its first entry.
            </p>
            <p className="mt-2 text-sm text-neutral-600">
              Fetch a quote from the backend service to display it here and record it in SQLite.
            </p>
            <button
              type="button"
              onClick={onFetchNew}
              disabled={isFetching}
              className="mt-6 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172D6E] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <RefreshCw
                className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isFetching ? 'Fetching Quote…' : 'Fetch First Quote'}</span>
            </button>
          </div>
        )}
      </article>
    </section>
  );
}
