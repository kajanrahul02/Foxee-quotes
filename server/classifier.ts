import type { QuoteCategory } from '../src/types/quote.ts';

interface ClassificationRule {
  category: QuoteCategory;
  keywords: string[];
  authors: string[];
  defaultTags: string[];
}

const CATEGORY_RULES: ClassificationRule[] = [
  {
    category: 'humor',
    keywords: [
      'laugh',
      'laughter',
      'funny',
      'joke',
      'humor',
      'humour',
      'smile',
      'fool',
      'silly',
      'absurd',
      'irony',
      'comedy',
      'wit',
      'nonsense',
      'wine',
      'money',
      'taxes',
      'marriage',
      'politician',
    ],
    authors: [
      'mark twain',
      'oscar wilde',
      'groucho marx',
      'woody allen',
      'george bernard shaw',
      'dorothy parker',
      'albert einstein',
      'yogi berra',
      'will rogers',
    ],
    defaultTags: ['wit', 'perspective', 'levity'],
  },
  {
    category: 'leadership',
    keywords: [
      'lead',
      'leader',
      'leadership',
      'team',
      'serve',
      'service',
      'vision',
      'influence',
      'decision',
      'responsibility',
      'power',
      'command',
      'inspire others',
      'organization',
      'strategy',
      'build',
    ],
    authors: [
      'abraham lincoln',
      'nelson mandela',
      'winston churchill',
      'steve jobs',
      'peter drucker',
      'john quincy adams',
      'dwight d. eisenhower',
      'martin luther king',
    ],
    defaultTags: ['leadership', 'vision', 'stewardship'],
  },
  {
    category: 'perseverance',
    keywords: [
      'fail',
      'failure',
      'try',
      'persist',
      'persevere',
      'endure',
      'struggle',
      'hard',
      'difficult',
      'fall',
      'rise',
      'courage',
      'brave',
      'overcome',
      'patience',
      'effort',
      'work',
      'keep going',
      'never give up',
      'obstacle',
    ],
    authors: [
      'thomas edison',
      'helen keller',
      'theodore roosevelt',
      'muhammad ali',
      'maya angelou',
      'michael jordan',
      'confucius',
    ],
    defaultTags: ['resilience', 'courage', 'grit'],
  },
  {
    category: 'philosophy',
    keywords: [
      'truth',
      'reality',
      'existence',
      'soul',
      'mind',
      'nature',
      'universe',
      'reason',
      'virtue',
      'justice',
      'freedom',
      'consciousness',
      'being',
      'meaning',
      'time',
      'death',
      'eternity',
      'beauty',
    ],
    authors: [
      'aristotle',
      'socrates',
      'plato',
      'marcus aurelius',
      'seneca',
      'epictetus',
      'lao tzu',
      'friedrich nietzsche',
      'rene descartes',
      'immanuel kant',
      'ralph waldo emerson',
      'henry david thoreau',
    ],
    defaultTags: ['inquiry', 'ethics', 'reflection'],
  },
  {
    category: 'inspiration',
    keywords: [
      'dream',
      'believe',
      'hope',
      'future',
      'possible',
      'impossible',
      'create',
      'imagine',
      'imagination',
      'shine',
      'light',
      'love',
      'joy',
      'passion',
      'begin',
      'start',
      'great',
      'wonderful',
      'change',
      'world',
      'heart',
    ],
    authors: [
      'rumi',
      'eleanor roosevelt',
      'walt whitman',
      'oprah winfrey',
      'malala yousafzai',
      'anne frank',
      'mother teresa',
      'pablo picasso',
    ],
    defaultTags: ['purpose', 'optimism', 'creativity'],
  },
  {
    category: 'wisdom',
    keywords: [
      'know',
      'knowledge',
      'wise',
      'wisdom',
      'learn',
      'understand',
      'listen',
      'silence',
      'experience',
      'judge',
      'character',
      'habit',
      'choice',
      'simple',
      'peace',
      'calm',
      'balance',
      'life',
    ],
    authors: [
      'benjamin franklin',
      'buddha',
      'dalai lama',
      'bruce lee',
      'johann wolfgang von goethe',
      'leo tolstoy',
      'william shakespeare',
    ],
    defaultTags: ['clarity', 'mindset', 'craft'],
  },
];

const TAG_LEXICON: ReadonlyArray<{ tag: string; patterns: string[] }> = [
  { tag: 'mindset', patterns: ['mind', 'think', 'thought', 'attitude', 'believe'] },
  { tag: 'action', patterns: ['do', 'action', 'act', 'start', 'begin', 'move', 'make'] },
  { tag: 'courage', patterns: ['courage', 'fear', 'brave', 'risk', 'bold', 'dare'] },
  { tag: 'resilience', patterns: ['fail', 'fall', 'rise', 'struggle', 'hard', 'endure', 'storm'] },
  { tag: 'purpose', patterns: ['purpose', 'meaning', 'goal', 'dream', 'destiny', 'vision'] },
  { tag: 'reflection', patterns: ['reflect', 'silence', 'quiet', 'within', 'soul', 'self'] },
  { tag: 'growth', patterns: ['learn', 'grow', 'change', 'become', 'better', 'habit'] },
  { tag: 'perspective', patterns: ['see', 'look', 'eyes', 'world', 'view', 'truth'] },
  { tag: 'wit', patterns: ['laugh', 'funny', 'fool', 'humor', 'irony', 'smile'] },
  { tag: 'character', patterns: ['character', 'integrity', 'honest', 'kind', 'virtue', 'heart'] },
  { tag: 'time', patterns: ['time', 'today', 'tomorrow', 'yesterday', 'moment', 'now'] },
  { tag: 'creativity', patterns: ['create', 'art', 'imagine', 'beauty', 'write', 'invent'] },
];

export function classifyQuote(
  text: string,
  author: string,
): { category: QuoteCategory; tags: string[] } {
  const normalizedText = text.toLowerCase();
  const normalizedAuthor = author.toLowerCase();

  let bestCategory: QuoteCategory = 'wisdom';
  let bestScore = -1;

  for (const rule of CATEGORY_RULES) {
    let score = 0;

    for (const kw of rule.keywords) {
      if (normalizedText.includes(kw)) {
        score += kw.includes(' ') ? 3 : 2;
      }
    }

    for (const knownAuthor of rule.authors) {
      if (normalizedAuthor.includes(knownAuthor)) {
        score += 4;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategory = rule.category;
    }
  }

  // Deterministic tie-breaker when no explicit keyword/author hit occurs
  if (bestScore <= 0) {
    const categories: QuoteCategory[] = [
      'wisdom',
      'inspiration',
      'philosophy',
      'perseverance',
      'leadership',
      'humor',
    ];
    let hash = 0;
    for (let i = 0; i < normalizedText.length; i++) {
      hash = (hash * 31 + normalizedText.charCodeAt(i)) >>> 0;
    }
    bestCategory = categories[hash % categories.length];
  }

  const matchedTags = new Set<string>();
  for (const entry of TAG_LEXICON) {
    if (entry.patterns.some((pattern) => normalizedText.includes(pattern))) {
      matchedTags.add(entry.tag);
      if (matchedTags.size >= 3) break;
    }
  }

  const rule = CATEGORY_RULES.find((r) => r.category === bestCategory);
  if (rule) {
    for (const fallbackTag of rule.defaultTags) {
      if (matchedTags.size >= 3) break;
      matchedTags.add(fallbackTag);
    }
  }

  return {
    category: bestCategory,
    tags: Array.from(matchedTags).slice(0, 3),
  };
}
