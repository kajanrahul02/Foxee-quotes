export type QuoteCategory =
  | 'inspiration'
  | 'wisdom'
  | 'humor'
  | 'philosophy'
  | 'leadership'
  | 'perseverance';

export const QUOTE_CATEGORIES: ReadonlyArray<{
  id: QuoteCategory;
  label: string;
}> = [
  { id: 'inspiration', label: 'Inspiration' },
  { id: 'wisdom', label: 'Wisdom' },
  { id: 'humor', label: 'Humor' },
  { id: 'philosophy', label: 'Philosophy' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'perseverance', label: 'Perseverance' },
];

export interface QuoteRecord {
  id: number;
  externalId: number | null;
  text: string;
  author: string;
  category: QuoteCategory;
  tags: string[];
  fetchedAt: string;
}

export interface TagSummary {
  tag: string;
  count: number;
}

export interface HistoryResponse {
  quotes: QuoteRecord[];
  totalCount: number;
  filteredCount: number;
  categoryCounts: Record<'all' | QuoteCategory, number>;
  availableTags: TagSummary[];
}

export interface NewQuoteResponse {
  quote: QuoteRecord;
  isNew: boolean;
  duplicateSkipped: boolean;
  message?: string;
}

export interface ApiErrorResponse {
  error: string;
  code: string;
}
