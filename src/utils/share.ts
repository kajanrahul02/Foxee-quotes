import type { QuoteCategory, QuoteRecord } from '../types/quote.ts';

export function formatQuoteCitation(quote: Pick<QuoteRecord, 'text' | 'author'>): string {
  return `"${quote.text}" — ${quote.author}`;
}

export function buildTwitterShareUrl(quote: Pick<QuoteRecord, 'text' | 'author' | 'category'>): string {
  const citation = formatQuoteCitation(quote);
  const hashtag = `#${quote.category}`;
  const fullText = `${citation} ${hashtag}`;
  const params = new URLSearchParams({
    text: fullText,
  });
  return `https://twitter.com/intent/tweet?${params.toString()}`;
}

export function buildLinkedInShareUrl(quote: Pick<QuoteRecord, 'text' | 'author' | 'category'>): string {
  const citation = `${formatQuoteCitation(quote)}\n\nTopic: ${formatCategoryLabel(quote.category)}`;
  const params = new URLSearchParams({
    shareActive: 'true',
    text: citation,
  });
  return `https://www.linkedin.com/feed/?${params.toString()}`;
}

export function formatCategoryLabel(category: QuoteCategory | string): string {
  if (!category) return 'Wisdom';
  return category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatAccessionId(id: number): string {
  return `NO. ${String(id).padStart(4, '0')}`;
}
