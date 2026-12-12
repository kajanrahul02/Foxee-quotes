import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyQuote } from './server/classifier.ts';
import { QuoteDatabase } from './server/db.ts';
import type { ApiErrorResponse, NewQuoteResponse } from './src/types/quote.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const QUOTES_API_URL = process.env.QUOTES_API_URL || 'https://dummyjson.com/quotes/random';
const QUOTES_API_TIMEOUT_MS = Number(process.env.QUOTES_API_TIMEOUT_MS) || 5000;
const SQLITE_DB_PATH = process.env.SQLITE_DB_PATH || path.join(__dirname, 'data', 'quotes.db');

interface UpstreamQuotePayload {
  id?: number;
  quote?: string;
  author?: string;
}

class UpstreamQuoteError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 502, code = 'UPSTREAM_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

async function fetchQuoteFromProvider(
  apiUrl: string,
  timeoutMs: number,
): Promise<{ externalId: number | null; text: string; author: string }> {
  let response: Response;
  try {
    response = await fetch(apiUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err: unknown) {
    const isTimeout =
      err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    throw new UpstreamQuoteError(
      isTimeout
        ? 'The quote service took too long to respond. Your saved history remains available below.'
        : 'Unable to reach the quote provider right now. Your saved history remains available below.',
      isTimeout ? 504 : 502,
      isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNREACHABLE',
    );
  }

  if (!response.ok) {
    throw new UpstreamQuoteError(
      `The quote service returned status ${response.status}. Your saved history remains available below.`,
      502,
      'UPSTREAM_BAD_STATUS',
    );
  }

  let payload: UpstreamQuotePayload;
  try {
    payload = (await response.json()) as UpstreamQuotePayload;
  } catch {
    throw new UpstreamQuoteError(
      'Received an unreadable response from the quote provider. Your saved history remains available below.',
      502,
      'UPSTREAM_INVALID_JSON',
    );
  }

  const text = typeof payload.quote === 'string' ? payload.quote.trim() : '';
  const author =
    typeof payload.author === 'string' && payload.author.trim().length > 0
      ? payload.author.trim()
      : 'Unknown';

  if (!text) {
    throw new UpstreamQuoteError(
      'The quote provider returned an empty quote. Please try again in a moment.',
      502,
      'UPSTREAM_EMPTY_QUOTE',
    );
  }

  return {
    externalId: typeof payload.id === 'number' ? payload.id : null,
    text,
    author,
  };
}

export function createApp(dbPath = SQLITE_DB_PATH) {
  const db = new QuoteDatabase(dbPath);
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: 'sqlite',
      totalQuotes: db.getTotalCount(),
    });
  });

  app.get('/api/quotes/history', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const tag = typeof req.query.tag === 'string' ? req.query.tag : undefined;
    const search = typeof req.query.q === 'string' ? req.query.q : undefined;
    const rawLimit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 10;
    const limit = Number.isFinite(rawLimit) ? rawLimit : 10;

    const history = db.getHistory({ category, tag, search, limit });
    res.json(history);
  });

  app.post('/api/quotes/new', async (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      simulateFailure?: boolean;
    };
    const simulateFailure =
      body.simulateFailure === true || req.query.simulateFailure === 'true';

    if (simulateFailure) {
      const errorBody: ApiErrorResponse = {
        error:
          'Simulated provider outage: could not reach the upstream quotes API within the timeout window. Your saved quote archive continues working normally.',
        code: 'SIMULATED_OUTAGE',
      };
      res.status(503).json(errorBody);
      return;
    }

    const maxAttempts = 3;
    let lastExistingQuote = null;

    try {
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const fetched = await fetchQuoteFromProvider(QUOTES_API_URL, QUOTES_API_TIMEOUT_MS);
        const existing = db.findDuplicateQuote(fetched.text, fetched.author);

        if (existing) {
          lastExistingQuote = existing;
          continue;
        }

        const { category, tags } = classifyQuote(fetched.text, fetched.author);
        const { inserted, quote } = db.insertQuote({
          externalId: fetched.externalId,
          text: fetched.text,
          author: fetched.author,
          category,
          tags,
          fetchedAt: new Date().toISOString(),
        });

        const payload: NewQuoteResponse = {
          quote,
          isNew: inserted,
          duplicateSkipped: !inserted,
          ...(inserted
            ? {}
            : {
                message:
                  'This quote was already saved in the archive, so no duplicate row was created.',
              }),
        };

        res.status(inserted ? 201 : 200).json(payload);
        return;
      }

      // All random attempts happened to return already-archived quotes
      if (lastExistingQuote) {
        const payload: NewQuoteResponse = {
          quote: lastExistingQuote,
          isNew: false,
          duplicateSkipped: true,
          message:
            'The quote provider returned an already-archived quote; duplicate saving was prevented.',
        };
        res.status(200).json(payload);
        return;
      }

      throw new UpstreamQuoteError(
        'Could not retrieve a quote right now. Please try again.',
        502,
        'UPSTREAM_ERROR',
      );
    } catch (err: unknown) {
      if (err instanceof UpstreamQuoteError) {
        const errorBody: ApiErrorResponse = {
          error: err.message,
          code: err.code,
        };
        res.status(err.statusCode).json(errorBody);
        return;
      }

      console.error('Unexpected error fetching quote:', err);
      const errorBody: ApiErrorResponse = {
        error:
          'An unexpected issue occurred while fetching a new quote. Your saved history remains intact.',
        code: 'INTERNAL_ERROR',
      };
      res.status(500).json(errorBody);
    }
  });

  // Ensure unmatched /api/* endpoints return structured JSON rather than HTML fallback
  app.use('/api', (_req, res) => {
    const errorBody: ApiErrorResponse = {
      error: 'API endpoint not found.',
      code: 'NOT_FOUND',
    };
    res.status(404).json(errorBody);
  });

  return { app, db };
}

async function startServer() {
  const { app, db } = createApp();
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Folio Quotes server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
