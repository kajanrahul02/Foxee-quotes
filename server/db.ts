import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { QUOTE_CATEGORIES } from '../src/types/quote.ts';
import type {
  HistoryResponse,
  QuoteCategory,
  QuoteRecord,
  TagSummary,
} from '../src/types/quote.ts';

interface RawHistoryRow {
  id: number;
  external_id: number | null;
  text: string;
  author: string;
  category: string;
  tags: string;
  fetched_at: string;
}

const VALID_CATEGORIES = new Set<string>(QUOTE_CATEGORIES.map((c) => c.id));

function parseTags(rawTags: string): string[] {
  try {
    const parsed: unknown = JSON.parse(rawTags);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim().toLowerCase());
    }
  } catch {
    // Fallback for comma-separated tags if ever encountered
  }
  return rawTags
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function normalizeCategory(raw: string): QuoteCategory {
  const lower = raw.trim().toLowerCase();
  return VALID_CATEGORIES.has(lower) ? (lower as QuoteCategory) : 'wisdom';
}

function mapRowToQuote(row: RawHistoryRow): QuoteRecord {
  return {
    id: row.id,
    externalId: row.external_id ?? null,
    text: row.text,
    author: row.author,
    category: normalizeCategory(row.category),
    tags: parseTags(row.tags),
    fetchedAt: row.fetched_at,
  };
}

export class QuoteDatabase {
  private readonly db: DatabaseSync;

  constructor(dbPath: string) {
    const resolvedPath = path.resolve(dbPath);
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });

    this.db = new DatabaseSync(resolvedPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA busy_timeout = 5000;');
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        external_id INTEGER,
        text TEXT NOT NULL,
        author TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'wisdom',
        tags TEXT NOT NULL DEFAULT '[]',
        fetched_at TEXT NOT NULL,
        UNIQUE(text, author)
      );
    `);

    // Ensure columns exist if migrating from a simpler schema
    const columns = this.db
      .prepare('PRAGMA table_info(history)')
      .all() as Array<{ name: string }>;
    const columnNames = new Set(columns.map((c) => c.name));

    if (!columnNames.has('external_id')) {
      this.db.exec('ALTER TABLE history ADD COLUMN external_id INTEGER;');
    }
    if (!columnNames.has('category')) {
      this.db.exec("ALTER TABLE history ADD COLUMN category TEXT NOT NULL DEFAULT 'wisdom';");
    }
    if (!columnNames.has('tags')) {
      this.db.exec("ALTER TABLE history ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';");
    }

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_history_category ON history(category);
      CREATE INDEX IF NOT EXISTS idx_history_id_desc ON history(id DESC);
    `);
  }

  public findDuplicateQuote(text: string, author: string): QuoteRecord | null {
    const trimmedText = text.trim();
    const trimmedAuthor = author.trim();

    const row = this.db
      .prepare(
        `
        SELECT id, external_id, text, author, category, tags, fetched_at
        FROM history
        WHERE LOWER(TRIM(text)) = LOWER(?) AND LOWER(TRIM(author)) = LOWER(?)
        LIMIT 1
        `,
      )
      .get(trimmedText, trimmedAuthor) as RawHistoryRow | undefined;

    return row ? mapRowToQuote(row) : null;
  }

  public insertQuote(input: {
    externalId: number | null;
    text: string;
    author: string;
    category: QuoteCategory;
    tags: string[];
    fetchedAt: string;
  }): { inserted: boolean; quote: QuoteRecord } {
    const cleanText = input.text.trim();
    const cleanAuthor = input.author.trim();
    const cleanTags = Array.from(
      new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)),
    );

    const existing = this.findDuplicateQuote(cleanText, cleanAuthor);
    if (existing) {
      return { inserted: false, quote: existing };
    }

    const result = this.db
      .prepare(
        `
        INSERT OR IGNORE INTO history (external_id, text, author, category, tags, fetched_at)
        VALUES (?, ?, ?, ?, ?, ?)
        `,
      )
      .run(
        input.externalId,
        cleanText,
        cleanAuthor,
        input.category,
        JSON.stringify(cleanTags),
        input.fetchedAt,
      );

    if (result.changes === 0) {
      const fallback = this.findDuplicateQuote(cleanText, cleanAuthor);
      if (fallback) {
        return { inserted: false, quote: fallback };
      }
    }

    const insertedRow = this.db
      .prepare(
        `
        SELECT id, external_id, text, author, category, tags, fetched_at
        FROM history
        WHERE id = ?
        `,
      )
      .get(Number(result.lastInsertRowid)) as unknown as RawHistoryRow;

    return { inserted: true, quote: mapRowToQuote(insertedRow) };
  }

  public getTotalCount(): number {
    const row = this.db
      .prepare('SELECT COUNT(*) as count FROM history')
      .get() as { count: number };
    return row.count;
  }

  public getHistory(options: {
    category?: string;
    tag?: string;
    search?: string;
    limit?: number;
  }): HistoryResponse {
    const limit = Math.min(Math.max(options.limit ?? 10, 1), 50);
    const categoryFilter =
      options.category && options.category !== 'all' && VALID_CATEGORIES.has(options.category)
        ? options.category
        : null;
    const tagFilter = options.tag?.trim().toLowerCase() || null;
    const searchFilter = options.search?.trim().toLowerCase() || null;

    const whereClauses: string[] = [];
    const params: Array<string | number> = [];

    if (categoryFilter) {
      whereClauses.push('h.category = ?');
      params.push(categoryFilter);
    }

    if (tagFilter) {
      whereClauses.push(
        `EXISTS (SELECT 1 FROM json_each(h.tags) WHERE LOWER(value) = ?)`,
      );
      params.push(tagFilter);
    }

    if (searchFilter) {
      whereClauses.push(
        '(LOWER(h.text) LIKE ? OR LOWER(h.author) LIKE ? OR LOWER(h.tags) LIKE ?)',
      );
      const pattern = `%${searchFilter}%`;
      params.push(pattern, pattern, pattern);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const rows = this.db
      .prepare(
        `
        SELECT h.id, h.external_id, h.text, h.author, h.category, h.tags, h.fetched_at
        FROM history h
        ${whereSql}
        ORDER BY h.id DESC
        LIMIT ?
        `,
      )
      .all(...params, limit) as unknown as RawHistoryRow[];

    const filteredCountRow = this.db
      .prepare(
        `
        SELECT COUNT(*) as count
        FROM history h
        ${whereSql}
        `,
      )
      .get(...params) as { count: number };

    const totalCount = this.getTotalCount();

    const categoryRows = this.db
      .prepare(
        `
        SELECT category, COUNT(*) as count
        FROM history
        GROUP BY category
        `,
      )
      .all() as Array<{ category: string; count: number }>;

    const categoryCounts: Record<'all' | QuoteCategory, number> = {
      all: totalCount,
      inspiration: 0,
      wisdom: 0,
      humor: 0,
      philosophy: 0,
      leadership: 0,
      perseverance: 0,
    };

    for (const row of categoryRows) {
      const cat = normalizeCategory(row.category);
      categoryCounts[cat] = (categoryCounts[cat] || 0) + row.count;
    }

    const tagRows = this.db
      .prepare(
        `
        SELECT LOWER(j.value) as tag, COUNT(*) as count
        FROM history h, json_each(h.tags) j
        GROUP BY LOWER(j.value)
        ORDER BY count DESC, tag ASC
        LIMIT 18
        `,
      )
      .all() as unknown as TagSummary[];

    return {
      quotes: rows.map(mapRowToQuote),
      totalCount,
      filteredCount: filteredCountRow.count,
      categoryCounts,
      availableTags: tagRows,
    };
  }

  public close(): void {
    this.db.close();
  }
}
