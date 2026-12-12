import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FeaturedQuoteCard } from './components/FeaturedQuoteCard.tsx';
import { Header } from './components/Header.tsx';
import { HistorySection } from './components/HistorySection.tsx';
import { ReliabilitySection } from './components/ReliabilitySection.tsx';
import type {
  ApiErrorResponse,
  HistoryResponse,
  NewQuoteResponse,
  QuoteCategory,
  QuoteRecord,
} from './types/quote.ts';

const EMPTY_COUNTS: Record<'all' | QuoteCategory, number> = {
  all: 0,
  inspiration: 0,
  wisdom: 0,
  humor: 0,
  philosophy: 0,
  leadership: 0,
  perseverance: 0,
};

export default function App() {
  const [featuredQuote, setFeaturedQuote] = useState<QuoteRecord | null>(null);
  const [historyData, setHistoryData] = useState<HistoryResponse>({
    quotes: [],
    totalCount: 0,
    filteredCount: 0,
    categoryCounts: EMPTY_COUNTS,
    availableTags: [],
  });

  const [selectedCategory, setSelectedCategory] = useState<'all' | QuoteCategory>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isFetchingQuote, setIsFetchingQuote] = useState(false);
  const [isSimulatingFailure, setIsSimulatingFailure] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fetchNote, setFetchNote] = useState<{
    type: 'saved' | 'duplicate';
    message: string;
  } | null>(null);

  const initializedRef = useRef(false);

  const loadHistory = useCallback(
    async (options?: {
      category?: 'all' | QuoteCategory;
      tag?: string | null;
      search?: string;
    }) => {
      const cat = options?.category ?? selectedCategory;
      const tag = options?.tag !== undefined ? options.tag : selectedTag;
      const q = options?.search !== undefined ? options.search : searchQuery;

      const params = new URLSearchParams({ limit: '10' });
      if (cat && cat !== 'all') params.set('category', cat);
      if (tag) params.set('tag', tag);
      if (q.trim()) params.set('q', q.trim());

      setIsLoadingHistory(true);
      try {
        const res = await fetch(`/api/quotes/history?${params.toString()}`);
        if (!res.ok) {
          throw new Error('Could not read saved quote history.');
        }
        const data = (await res.json()) as HistoryResponse;
        setHistoryData(data);
        return data;
      } catch {
        setErrorMessage(
          'Unable to load quote history from the server right now. Please try refreshing in a moment.',
        );
        return null;
      } finally {
        setIsLoadingHistory(false);
      }
    },
    [selectedCategory, selectedTag, searchQuery],
  );

  const fetchNewQuote = useCallback(
    async (simulateFailure = false) => {
      if (simulateFailure) {
        setIsSimulatingFailure(true);
      } else {
        setIsFetchingQuote(true);
      }
      setErrorMessage(null);

      try {
        const res = await fetch('/api/quotes/new', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ simulateFailure }),
        });

        const data = (await res.json()) as NewQuoteResponse | ApiErrorResponse;

        if (!res.ok) {
          const errData = data as ApiErrorResponse;
          setErrorMessage(
            errData.error ||
              'The external quote provider is unavailable right now. Your saved archive remains ready below.',
          );
          return;
        }

        const successData = data as NewQuoteResponse;
        setFeaturedQuote(successData.quote);
        setFetchNote(
          successData.duplicateSkipped
            ? {
                type: 'duplicate',
                message:
                  successData.message ||
                  'Already in archive — duplicate entry prevented.',
              }
            : {
                type: 'saved',
                message: 'Saved to SQLite history',
              },
        );

        await loadHistory();
      } catch {
        setErrorMessage(
          'Could not reach the backend quote service. Your saved history below remains available.',
        );
      } finally {
        setIsFetchingQuote(false);
        setIsSimulatingFailure(false);
      }
    },
    [loadHistory],
  );

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const bootstrap = async () => {
      const initialHistory = await loadHistory({ category: 'all', tag: null, search: '' });
      if (initialHistory && initialHistory.quotes.length > 0) {
        setFeaturedQuote(initialHistory.quotes[0]);
        setIsLoadingInitial(false);
      } else {
        await fetchNewQuote(false);
        setIsLoadingInitial(false);
      }
    };

    void bootstrap();
  }, [fetchNewQuote, loadHistory]);

  useEffect(() => {
    if (!initializedRef.current || isLoadingInitial) return;
    const timer = window.setTimeout(() => {
      void loadHistory({
        category: selectedCategory,
        tag: selectedTag,
        search: searchQuery,
      });
    }, 150);

    return () => window.clearTimeout(timer);
  }, [selectedCategory, selectedTag, searchQuery, isLoadingInitial, loadHistory]);

  const handleCategoryChange = (category: 'all' | QuoteCategory) => {
    setSelectedCategory(category);
  };

  const handleTagChange = (tag: string | null) => {
    setSelectedTag(tag);
  };

  const handleClearFilters = () => {
    setSelectedCategory('all');
    setSelectedTag(null);
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111110]">
      <Header onFetchNew={() => void fetchNewQuote(false)} isFetching={isFetchingQuote} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 sm:px-8">
        {errorMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-amber-50 border border-amber-200 text-amber-950 rounded-lg px-5 py-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium">Quote Service Notice</p>
                <p className="mt-0.5 text-sm text-amber-900">{errorMessage}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void fetchNewQuote(false)}
                disabled={isFetchingQuote}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium bg-white border border-amber-300 text-amber-950 rounded-md hover:border-amber-500 transition-colors whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isFetchingQuote ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                aria-label="Dismiss notice"
                className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] text-amber-800 hover:text-amber-950 rounded-md"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <FeaturedQuoteCard
          quote={featuredQuote}
          isLoadingInitial={isLoadingInitial}
          isFetching={isFetchingQuote}
          fetchNote={fetchNote}
          onFetchNew={() => void fetchNewQuote(false)}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            document.getElementById('topics')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onSelectTag={(tag) => {
            setSelectedTag(tag);
            document.getElementById('topics')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <HistorySection
          quotes={historyData.quotes}
          totalCount={historyData.totalCount}
          filteredCount={historyData.filteredCount}
          categoryCounts={historyData.categoryCounts}
          availableTags={historyData.availableTags}
          selectedCategory={selectedCategory}
          selectedTag={selectedTag}
          searchQuery={searchQuery}
          isLoading={isLoadingHistory && !isLoadingInitial}
          onCategoryChange={handleCategoryChange}
          onTagChange={handleTagChange}
          onSearchChange={setSearchQuery}
          onClearFilters={handleClearFilters}
          onSelectFeaturedQuote={(quote) => {
            setFeaturedQuote(quote);
            setFetchNote(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        <ReliabilitySection
          totalCount={historyData.totalCount}
          isSimulatingFailure={isSimulatingFailure}
          onSimulateFailure={() => void fetchNewQuote(true)}
        />
      </main>

      <footer className="border-t border-neutral-200 bg-white mt-8">
        <div className="max-w-6xl mx-auto px-6 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>Folio Quotes — Commonplace Quote Generator &amp; SQLite Archive</p>
          <p>Quotes via DummyJSON · Backend proxy with timeout &amp; deduplication</p>
        </div>
      </footer>
    </div>
  );
}
