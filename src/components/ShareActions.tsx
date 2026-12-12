import { Check, Copy, Linkedin, Share2 } from 'lucide-react';
import { useState } from 'react';
import type { QuoteRecord } from '../types/quote.ts';
import {
  buildLinkedInShareUrl,
  buildTwitterShareUrl,
  formatQuoteCitation,
} from '../utils/share.ts';

interface ShareActionsProps {
  quote: QuoteRecord;
  compact?: boolean;
}

export function ShareActions({ quote, compact = false }: ShareActionsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const textToCopy = formatQuoteCitation(quote);
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const buttonClasses = compact
    ? 'inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-neutral-700 bg-white border border-neutral-200 rounded-md hover:border-neutral-400 hover:text-neutral-950 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]'
    : 'inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 text-xs font-medium text-neutral-700 bg-white border border-neutral-200 rounded-md hover:border-neutral-400 hover:text-neutral-950 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]';

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Share quote options">
      <a
        href={buildTwitterShareUrl(quote)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClasses}
        aria-label={`Share quote by ${quote.author} on Twitter`}
        title="Share on Twitter / X"
      >
        <Share2 className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
        <span>Twitter</span>
      </a>

      <a
        href={buildLinkedInShareUrl(quote)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClasses}
        aria-label={`Share quote by ${quote.author} on LinkedIn`}
        title="Share on LinkedIn"
      >
        <Linkedin className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
        <span>LinkedIn</span>
      </a>

      <button
        type="button"
        onClick={handleCopy}
        className={`${buttonClasses} ${
          copied ? 'border-[#1E3A8A] text-[#1E3A8A] bg-[#1E3A8A]/5' : ''
        }`}
        aria-label={`Copy quote by ${quote.author} to clipboard`}
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
            <span>Copy</span>
          </>
        )}
      </button>
    </div>
  );
}
