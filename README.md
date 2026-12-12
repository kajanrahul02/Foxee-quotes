# Folio Quotes — Quote Generator with Persistent History

A full-stack quote generator and literary commonplace archive. Quotes are fetched server-side from an external quotes API with timeout protection, classified by topic category and tags, deduplicated, and persisted in a SQLite `history` table.

## Features

- **Backend API Proxy with Timeout**: All external requests to `https://dummyjson.com/quotes/random` are executed on the Express backend using `AbortSignal.timeout(5000)`—never directly from the browser.
- **Persistent SQLite History (`history` table)**: Saves every unique quote (`text`, `author`, `category`, `tags`, `fetched_at`) to a local SQLite database (`./data/quotes.db`) that survives server restarts.
- **Duplicate Prevention**: Enforces both case/whitespace normalization checks and a database `UNIQUE(text, author)` constraint so the same quote is never saved twice.
- **Topic Categories & Tag Filtering**: Automatically classifies quotes into topics (`inspiration`, `wisdom`, `humor`, `philosophy`, `leadership`, `perseverance`) with descriptive tags, and lets users filter the last 10 history entries by category, tag, or search query.
- **Graceful API Failure Handling**: Upstream timeouts or provider errors return structured JSON error responses (`502`/`503`/`504`) and render a friendly notice banner while keeping the current quote and saved history interactive. Includes a **Simulate API Failure** verification button in the Reliability section.
- **Social Sharing & Copy**: Every quote card (featured and history entries) includes one-click sharing to Twitter/X, LinkedIn, and Copy to Clipboard.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Express, Node.js (`v22+` built-in `node:sqlite`)
- **Database**: SQLite (`./data/quotes.db`)

## Setup & Run Steps

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment (optional)**

   Copy `.env.example` to `.env` if you want to override defaults:

   ```bash
   cp .env.example .env
   ```

   Defaults:
   - `PORT=3000`
   - `QUOTES_API_URL=https://dummyjson.com/quotes/random`
   - `QUOTES_API_TIMEOUT_MS=5000`
   - `SQLITE_DB_PATH=./data/quotes.db`

3. **Run in development**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser.

4. **Build and run in production**

   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Database Schema

```sql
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
```

## API Endpoints

- `GET /api/health` — Health check returning database status and total archived quote count.
- `GET /api/quotes/history?category=wisdom&tag=clarity&q=mind&limit=10` — Returns the latest 10 matching quotes from SQLite along with category counts and available tags.
- `POST /api/quotes/new` — Fetches a random quote from DummyJSON with a 5s timeout, classifies category/tags, prevents duplicates, and stores it in SQLite. Pass `{ "simulateFailure": true }` to test graceful outage handling.

## Verification Checklist

- **Survives Restart**: Stop and restart the server; `GET /api/quotes/history` and the UI still display previously saved quotes from `./data/quotes.db`.
- **Friendly API Failure**: Click **Simulate API Failure** (or point `QUOTES_API_URL` to an unreachable address) to confirm a friendly notice banner appears without breaking the page or losing history.
- **No Duplicate Quotes**: Repeatedly inserting or receiving the same `(text, author)` pair does not create a second row in the `history` table.

## Screenshot

Run the application locally (`npm run dev`) and capture the main view showing the Featured Quote card, Twitter/LinkedIn/Copy share controls, Topic Filter tabs, and Last 10 Saved Quote History list.
