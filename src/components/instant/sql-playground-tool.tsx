'use client'

// SQL Playground — a genuine SQLite database (sql.js compiled to WebAssembly)
// running in this browser tab. The ~1 MB engine is fetched once from a CDN at
// runtime instead of shipping inside the main bundle; every query, schema
// change, sample dataset and export happens locally. The database itself is
// memory-only by design — download the file to keep it — but the schema and
// query editor text autosaves to this browser's localStorage (key
// sow-sql-playground-v1), so a reload brings your SQL back; Clear all wipes it.

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Database, Eraser, FileDown, Loader2, Play, RotateCcw, Table2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useDraft } from '@/hooks/use-draft'

// ------------------------------------------------------------- engine types

/** One cell of a SQLite result: number, text, a BLOB, or NULL. */
type SqlCell = number | string | Uint8Array | null

interface SqlQueryResult {
  columns: string[]
  values: SqlCell[][]
}

/** The narrow slice of the sql.js engine this tool actually touches. */
interface SqlJsDatabase {
  exec(sql: string): SqlQueryResult[]
  run(sql: string): SqlJsDatabase
  export(): Uint8Array
  getRowsModified(): number
  close(): void
}

interface SqlJsStatic {
  Database: new (data?: ArrayLike<number> | null) => SqlJsDatabase
}

/** The one global the CDN build of sql.js installs on window. */
interface SqlJsWindow {
  initSqlJs?: (config?: { locateFile?: (file: string) => string }) => Promise<SqlJsStatic>
}

const SQLJS_CDN = 'https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/'

let enginePromise: Promise<SqlJsStatic> | null = null

function injectEngineScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const w = window as Window & SqlJsWindow
    const existing = document.querySelector<HTMLScriptElement>('script[data-sqljs]')
    if (existing) {
      if (typeof w.initSqlJs === 'function') {
        resolve()
        return
      }
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener(
        'error',
        () => reject(new Error('Could not download the SQLite engine from the CDN — check the connection and reload.')),
        { once: true },
      )
      return
    }
    const script = document.createElement('script')
    script.src = `${SQLJS_CDN}sql-wasm.js`
    script.async = true
    script.dataset.sqljs = 'true'
    script.onload = () => resolve()
    script.onerror = () =>
      reject(new Error('Could not download the SQLite engine from the CDN — check the connection and reload.'))
    document.head.appendChild(script)
  })
}

/** Load the engine once per page: inject the CDN script if needed, then init. */
function loadSqlJs(): Promise<SqlJsStatic> {
  if (!enginePromise) {
    enginePromise = (async () => {
      const w = window as Window & SqlJsWindow
      if (typeof w.initSqlJs !== 'function') await injectEngineScript()
      if (typeof w.initSqlJs !== 'function') throw new Error('The SQLite engine loaded but did not initialise.')
      return w.initSqlJs({ locateFile: (file) => `${SQLJS_CDN}${file}` })
    })()
    // A failed load clears the cached promise so the next action can retry.
    enginePromise.catch(() => {
      enginePromise = null
    })
  }
  return enginePromise
}

// ------------------------------------------------------------ sample dataset

const SAMPLE_DDL = `-- E-commerce sample: customers buy products; orders record each sale.
CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  joined_at TEXT NOT NULL
);

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price REAL NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL,
  ordered_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  shipped_at TEXT
);

CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_product ON orders(product_id);`

const SAMPLE_DATA = `INSERT INTO customers (id, name, email, city, joined_at) VALUES
  (1, 'Asha Verma', 'asha@example.com', 'Bengaluru', '2024-01-14'),
  (2, 'Ben Okafor', 'ben@example.com', 'Lagos', '2024-02-03'),
  (3, 'Chen Wei', 'chen@example.com', 'Singapore', '2024-02-21'),
  (4, 'Dana Katz', 'dana@example.com', 'Tel Aviv', '2024-03-08'),
  (5, 'Elif Demir', 'elif@example.com', 'Izmir', '2024-04-19'),
  (6, 'Farid Nouri', 'farid@example.com', 'Tehran', '2024-05-27');

INSERT INTO products (id, name, category, price, stock) VALUES
  (1, 'Field Notebook A5', 'stationery', 12.5, 140),
  (2, 'Mechanical Pencil 0.5', 'stationery', 4.25, 300),
  (3, 'Ceramic Mug 350ml', 'kitchen', 18.0, 80),
  (4, 'Pour-over Kettle', 'kitchen', 46.0, 25),
  (5, 'Walnut Desk Pad', 'desk', 32.0, 42),
  (6, 'Cable Organizer', 'desk', 9.5, 210),
  (7, 'Sticky Note Cube', 'stationery', 6.0, 175);

INSERT INTO orders (id, customer_id, product_id, quantity, ordered_at, status, shipped_at) VALUES
  (1, 1, 1, 3, '2024-06-02', 'shipped', '2024-06-04'),
  (2, 2, 4, 1, '2024-06-05', 'shipped', '2024-06-07'),
  (3, 3, 7, 5, '2024-06-09', 'delivered', '2024-06-11'),
  (4, 1, 3, 2, '2024-06-18', 'delivered', '2024-06-20'),
  (5, 4, 6, 4, '2024-07-01', 'pending', NULL),
  (6, 5, 2, 10, '2024-07-03', 'shipped', '2024-07-05'),
  (7, 6, 5, 1, '2024-07-11', 'cancelled', NULL),
  (8, 3, 5, 2, '2024-07-14', 'pending', NULL);`

/** What "Load sample dataset" actually runs (drops any tables it is about to create). */
const SAMPLE_SCRIPT = `DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS customers;

${SAMPLE_DDL};

${SAMPLE_DATA}`

const SAMPLE_QUERY = `-- Orders joined with customers and products:
SELECT o.id, c.name AS customer, p.name AS product, o.quantity, o.ordered_at, o.status
FROM orders o
JOIN customers c ON c.id = o.customer_id
JOIN products p ON p.id = o.product_id
ORDER BY o.id;`

/** The schema and query editors on first visit — a tiny, self-contained demo:
 *  apply the schema (it creates two tables and fills them), then run the
 *  query to see each member's workload. */
const SAMPLE_SCHEMA = `-- Apply runs every statement below as one transaction:
-- if anything fails, nothing is applied.
CREATE TABLE members (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL
);

CREATE TABLE tasks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  member_id INTEGER REFERENCES members(id),
  points INTEGER NOT NULL,
  done INTEGER NOT NULL DEFAULT 0
);

INSERT INTO members (id, name, role) VALUES
  (1, 'Aisha Sharma', 'designer'),
  (2, 'Ben Okafor', 'engineer'),
  (3, 'Chen Wei', 'engineer');

INSERT INTO tasks (id, title, member_id, points, done) VALUES
  (1, 'Onboarding illustrations', 1, 5, 1),
  (2, 'Search index rebuild', 2, 8, 0),
  (3, 'CSV export fix', 2, 3, 1),
  (4, 'Empty-state copy pass', 3, 2, 0);`

const SAMPLE_STARTER_QUERY = `-- Ctrl/Cmd + Enter runs every statement below.
-- Apply the schema first, then run this to see each member's workload.
SELECT m.name, m.role, COUNT(t.id) AS tasks, SUM(t.points) AS points
FROM members m
LEFT JOIN tasks t ON t.member_id = m.id
GROUP BY m.id
ORDER BY points DESC;`

/** The authored editor text — the only part of this tool that persists. */
interface SqlDraft {
  schema: string
  query: string
}

const DRAFT_KEY = 'sow-sql-playground-v1'

const DEFAULT_SQL_DRAFT: SqlDraft = { schema: SAMPLE_SCHEMA, query: SAMPLE_STARTER_QUERY }

const EMPTY_SQL_DRAFT: SqlDraft = { schema: '', query: '' }

// ---------------------------------------------------------- script machinery

interface SplitStatement {
  sql: string
  /** 1-based line in the original text where this statement's code starts. */
  line: number
}

/**
 * Split a script into statements on top-level semicolons. Understands '',
 * "", `` and [] quoting plus -- and slash-star comments, so semicolons inside
 * strings or comments never split a statement. Comment-only chunks are
 * dropped; each kept statement remembers its first code line for honest
 * error messages.
 */
function splitStatements(src: string): SplitStatement[] {
  type State = 'normal' | 'single' | 'double' | 'backtick' | 'bracket' | 'line' | 'block'
  const out: SplitStatement[] = []
  let state: State = 'normal'
  let buf = ''
  let hasCode = false
  let stmtLine = 1
  let line = 1
  let i = 0

  while (i < src.length) {
    const c = src[i]
    const next = i + 1 < src.length ? src[i + 1] : ''

    if (c === '\n') {
      line += 1
      buf += c
      if (state === 'line') state = 'normal'
      i += 1
      continue
    }

    if (state === 'line') {
      buf += c
      i += 1
      continue
    }
    if (state === 'block') {
      if (c === '*' && next === '/') {
        buf += '*/'
        state = 'normal'
        i += 2
      } else {
        buf += c
        i += 1
      }
      continue
    }
    if (state === 'single' || state === 'double' || state === 'backtick') {
      const quote = state === 'single' ? "'" : state === 'double' ? '"' : '`'
      if (c === quote && next === quote) {
        buf += quote + quote
        i += 2
      } else if (c === quote) {
        buf += c
        state = 'normal'
        i += 1
      } else {
        buf += c
        i += 1
      }
      continue
    }
    if (state === 'bracket') {
      buf += c
      if (c === ']') state = 'normal'
      i += 1
      continue
    }

    // normal state
    if (c === '-' && next === '-') {
      buf += '--'
      state = 'line'
      i += 2
      continue
    }
    if (c === '/' && next === '*') {
      buf += '/*'
      state = 'block'
      i += 2
      continue
    }
    if (c === ';') {
      if (hasCode) out.push({ sql: buf.trim(), line: stmtLine })
      buf = ''
      hasCode = false
      stmtLine = line
      i += 1
      continue
    }
    if (!hasCode && !/\s/.test(c)) {
      stmtLine = line
      hasCode = true
    }
    if (c === "'" || c === '"' || c === '`' || c === '[') {
      state = c === "'" ? 'single' : c === '"' ? 'double' : c === '`' ? 'backtick' : 'bracket'
    }
    buf += c
    i += 1
  }
  if (hasCode) out.push({ sql: buf.trim(), line: stmtLine })
  return out
}

/** First SQL keyword of a statement, skipping leading comments and space. */
function leadingKeyword(sql: string): string {
  let i = 0
  while (i < sql.length) {
    const c = sql[i]
    if (/\s/.test(c)) {
      i += 1
      continue
    }
    if (c === '-' && sql[i + 1] === '-') {
      const nl = sql.indexOf('\n', i)
      i = nl === -1 ? sql.length : nl + 1
      continue
    }
    if (c === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2)
      i = end === -1 ? sql.length : end + 2
      continue
    }
    break
  }
  const m = /^[a-zA-Z]+/.exec(sql.slice(i))
  return m ? m[0].toLowerCase() : ''
}

function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`
}

// ------------------------------------------------------------- outcome types

interface RowsOutcome {
  kind: 'rows'
  stmt: number
  line: number
  columns: string[]
  values: SqlCell[][]
}
interface MutatedOutcome {
  kind: 'mutated'
  stmt: number
  line: number
  affected: number
}
interface AppliedOutcome {
  kind: 'applied'
  stmt: number
  line: number
}
type Outcome = RowsOutcome | MutatedOutcome | AppliedOutcome

interface FailInfo {
  message: string
  line: number
  statement: number
}

interface ScriptRun {
  outcomes: Outcome[]
  failed: FailInfo | null
  /** True when a wrapped transaction was rolled back after the failure. */
  rolledBack: boolean
}

const TXN_KEYWORDS = new Set(['begin', 'commit', 'rollback', 'end'])
const RENDER_CAP = 200

/**
 * Run a whole script statement by statement. With wrapInTransaction the
 * script is enclosed in BEGIN/COMMIT and any failure rolls everything back;
 * the first error stops the run and reports the statement and its line.
 */
function runScript(db: SqlJsDatabase, src: string, wrapInTransaction: boolean): ScriptRun {
  const stmts = splitStatements(src)
  if (stmts.length === 0) return { outcomes: [], failed: null, rolledBack: false }

  const managesOwnTxn = stmts.some((s) => TXN_KEYWORDS.has(leadingKeyword(s.sql)))
  const useTxn = wrapInTransaction && !managesOwnTxn
  const outcomes: Outcome[] = []
  let failed: FailInfo | null = null
  let rolledBack = false

  if (useTxn) db.run('BEGIN')
  try {
    stmts.forEach((s, idx) => {
      if (failed) return
      const results = db.exec(s.sql)
      if (results.length > 0) {
        outcomes.push({
          kind: 'rows',
          stmt: idx + 1,
          line: s.line,
          columns: results[0].columns,
          values: results[0].values,
        })
      } else {
        const kw = leadingKeyword(s.sql)
        if (kw === 'insert' || kw === 'update' || kw === 'delete' || kw === 'replace') {
          outcomes.push({ kind: 'mutated', stmt: idx + 1, line: s.line, affected: db.getRowsModified() })
        } else {
          outcomes.push({ kind: 'applied', stmt: idx + 1, line: s.line })
        }
      }
    })
  } catch (e) {
    if (useTxn) {
      try {
        db.run('ROLLBACK')
        rolledBack = true
      } catch {
        // the engine already ended the transaction
      }
    }
    const idx = Math.min(outcomes.length, stmts.length - 1)
    failed = {
      message: e instanceof Error ? e.message : String(e),
      line: stmts[idx].line,
      statement: outcomes.length + 1,
    }
    return { outcomes, failed, rolledBack }
  }
  if (useTxn) db.run('COMMIT')
  return { outcomes, failed: null, rolledBack: false }
}

/** Plain text for a cell — used by both the CSV download and nothing else. */
function csvField(v: SqlCell): string {
  const s = v === null ? '' : v instanceof Uint8Array ? `<blob ${v.byteLength} bytes>` : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

interface TableInfo {
  name: string
  columns: string[]
  rowCount: number
}

// ---------------------------------------------------------------- component

export function SqlPlaygroundTool() {
  const dbRef = useRef<SqlJsDatabase | null>(null)
  const [ready, setReady] = useState(false)
  const [engineError, setEngineError] = useState<string | null>(null)
  const [tables, setTables] = useState<TableInfo[]>([])
  const [draft, setDraft, { reset: resetDraft }] = useDraft<SqlDraft>(DRAFT_KEY, DEFAULT_SQL_DRAFT)
  const { schema: schemaText, query } = draft
  const [outcomes, setOutcomes] = useState<Outcome[]>([])
  const [queryFail, setQueryFail] = useState<FailInfo | null>(null)
  const [schemaFail, setSchemaFail] = useState<string | null>(null)
  const [schemaNotice, setSchemaNotice] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const setSchemaText = (value: string) => setDraft((d) => ({ ...d, schema: value }))
  const setQuery = (value: string) => setDraft((d) => ({ ...d, query: value }))

  const refreshTables = useCallback((db: SqlJsDatabase): TableInfo[] => {
    const infos: TableInfo[] = []
    try {
      const listed = db.exec(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`,
      )
      for (const row of listed[0]?.values ?? []) {
        const name = String(row[0])
        const cols = db.exec(`PRAGMA table_info(${quoteIdent(name)})`)
        const columns = (cols[0]?.values ?? []).map((r) => String(r[1]))
        const count = db.exec(`SELECT COUNT(*) FROM ${quoteIdent(name)}`)
        infos.push({ name, columns, rowCount: Number(count[0]?.values[0]?.[0] ?? 0) })
      }
    } catch {
      // a database we cannot introspect still renders, just without the list
    }
    setTables(infos)
    return infos
  }, [])

  const ensureEngine = useCallback(
    async (): Promise<{ SQL: SqlJsStatic; db: SqlJsDatabase } | null> => {
      try {
        const SQL = await loadSqlJs()
        if (!dbRef.current) dbRef.current = new SQL.Database()
        setReady(true)
        setEngineError(null)
        return { SQL, db: dbRef.current }
      } catch (e) {
        setEngineError(e instanceof Error ? e.message : 'The SQLite engine could not be loaded.')
        return null
      }
    },
    [],
  )

  useEffect(() => {
    void ensureEngine().then((eng) => {
      if (eng) refreshTables(eng.db)
    })
  }, [ensureEngine, refreshTables])

  // The engine's Database is a WASM handle: close it on unmount, exactly like
  // the replaced databases are closed in openFiles.
  useEffect(() => {
    return () => {
      try {
        dbRef.current?.close()
      } catch {
        // the engine may already be gone
      }
      dbRef.current = null
    }
  }, [])

  const runQuery = async () => {
    const eng = await ensureEngine()
    if (!eng || busy) return
    if (query.trim() === '') {
      setOutcomes([])
      setQueryFail({ message: 'There is no statement to run — the editor is empty.', line: 0, statement: 0 })
      return
    }
    setBusy(true)
    try {
      const run = runScript(eng.db, query, false)
      setOutcomes(run.outcomes)
      setQueryFail(run.failed)
      refreshTables(eng.db)
    } catch (e) {
      setQueryFail({
        message: e instanceof Error ? e.message : 'Unknown engine error.',
        line: 0,
        statement: 0,
      })
    } finally {
      setBusy(false)
    }
  }

  const applySchema = async () => {
    const eng = await ensureEngine()
    if (!eng || busy) return
    setBusy(true)
    try {
      const run = runScript(eng.db, schemaText, true)
      refreshTables(eng.db)
      if (run.failed) {
        setSchemaFail(
          `Line ${run.failed.line}, statement ${run.failed.statement}: ${run.failed.message}` +
            (run.rolledBack ? ' — rolled back, so no part of this schema was applied.' : ''),
        )
        setSchemaNotice(null)
      } else if (run.outcomes.length === 0) {
        setSchemaFail('Nothing to apply — the editor holds no statements, only comments.')
        setSchemaNotice(null)
      } else {
        setSchemaFail(null)
        setSchemaNotice(`Applied ${run.outcomes.length} statement${run.outcomes.length === 1 ? '' : 's'}.`)
      }
    } catch (e) {
      setSchemaFail(e instanceof Error ? e.message : 'Unknown engine error.')
    } finally {
      setBusy(false)
    }
  }

  const loadSample = async () => {
    const eng = await ensureEngine()
    if (!eng || busy) return
    setBusy(true)
    setFileError(null)
    try {
      const run = runScript(eng.db, SAMPLE_SCRIPT, true)
      const infos = refreshTables(eng.db)
      if (run.failed) {
        setFileError(`The sample dataset failed — line ${run.failed.line}: ${run.failed.message}`)
        return
      }
      setDraft((d) => ({ ...d, schema: SAMPLE_DDL, query: d.query === DEFAULT_SQL_DRAFT.query ? SAMPLE_QUERY : d.query }))
      const total = infos.reduce((acc, t) => acc + t.rowCount, 0)
      setNotice(`Sample dataset loaded — ${infos.length} tables, ${total.toLocaleString('en-US')} rows (any earlier customers, products or orders tables were replaced).`)
    } catch (e) {
      setFileError(e instanceof Error ? e.message : 'Unknown engine error.')
    } finally {
      setBusy(false)
    }
  }

  const openFiles = async (files: File[]) => {
    const file = files[0]
    if (!file || busy) return
    setFileError(null)
    const eng = await ensureEngine()
    if (!eng) return
    try {
      const next = new eng.SQL.Database(new Uint8Array(await file.arrayBuffer()))
      const previous = dbRef.current
      dbRef.current = next
      if (previous) previous.close()
      const infos = refreshTables(next)
      setDraft((d) => ({ ...d, schema: dumpDdl(next) }))
      setOutcomes([])
      setQueryFail(null)
      setNotice(`Opened ${file.name} — ${infos.length} table${infos.length === 1 ? '' : 's'}. The previous database was replaced.`)
    } catch (e) {
      setFileError(
        `Could not open ${file.name} — ${e instanceof Error ? e.message : 'unknown error'}. ` +
          'This tool reads .sqlite, .db and .sqlite3 database files.',
      )
    }
  }

  const exportDb = () => {
    const db = dbRef.current
    if (!db) return
    const bytes = new Uint8Array(db.export())
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/vnd.sqlite3' }), 'sql-playground.sqlite')
    setNotice(`Downloaded sql-playground.sqlite (${formatBytes(bytes.byteLength)}).`)
  }

  const downloadCsv = (o: RowsOutcome) => {
    const lines = [o.columns.map((c) => csvField(c)).join(',')]
    for (const row of o.values) lines.push(row.map((v) => csvField(v)).join(','))
    // BOM first so Excel reads the file as UTF-8 instead of the system codepage
    downloadBlob(new Blob([`\uFEFF${lines.join('\r\n')}\r\n`], { type: 'text/csv;charset=utf-8' }), `query-result-${o.stmt}.csv`)
  }

  const clearResults = () => {
    setOutcomes([])
    setQueryFail(null)
  }

  const insertTableQuery = (name: string) => {
    setQuery(`SELECT * FROM ${quoteIdent(name)} LIMIT 50;`)
  }
  const onQueryKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      void runQuery()
    }
  }

  // ---------------------------------------------------------------- render

  return (
    <div className="space-y-4">
      {/* ------------------------------------- data in / out: actions first */}
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
          A real SQLite database — sql.js compiled to WebAssembly — running in this tab. Write schemas, run queries,
          load a database file, download one back out.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => void loadSample()} disabled={busy || !ready} className="h-13">
            <Database className="size-4" aria-hidden="true" />
            Load sample dataset
          </Button>
          <Button type="button" variant="outline" onClick={exportDb} disabled={!ready || busy} className="h-13">
            <FileDown className="size-4" aria-hidden="true" />
            Download .sqlite
          </Button>
          {!ready && !engineError && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Loading engine (~1 MB, once)…
            </span>
          )}
          {ready && <span className="text-xs text-muted-foreground">Engine ready — everything runs in this tab.</span>}
        </div>
        <div aria-live="polite" className="mt-3 space-y-1">
          {engineError && (
            <p role="alert" className="text-sm text-destructive">
              {engineError}
            </p>
          )}
          {notice && <p role="status" className="text-xs text-muted-foreground">{notice}</p>}
          {fileError && (
            <p role="alert" className="text-xs text-destructive">
              {fileError}
            </p>
          )}
        </div>
        <div className="mt-4">
          <DropZone
            compact
            accept=".sqlite,.db,.sqlite3"
            multiple={false}
            onFiles={(files) => void openFiles(files)}
            title="Load a .sqlite file"
            hint="Drop a database file here or choose one — it opens in this tab and replaces the current database."
          />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          This database lives in this tab only; closing the tab clears it. Download the file to keep it. Your schema
          and query text do autosave to this browser, so the editors survive a reload.
        </p>
        <PrivacyStrip detail="SQLite runs on WebAssembly inside this browser — your queries and data never leave the device, and the database itself is memory-only: download the file to keep it. The schema and query editor text autosaves to this browser's localStorage (key sow-sql-playground-v1): it survives a reload, stays on this device, and Clear all wipes it; Load sample restores the demo. Nothing is uploaded." />
      </div>

      {/* --------------------------------------------- schema editor card */}
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-sm font-semibold">Schema editor</h2>
          <span className="min-w-0 text-xs text-muted-foreground">
            CREATE TABLE statements, semicolon-separated. Applied as one transaction — a failure rolls the whole batch back.
          </span>
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetDraft}
              aria-label="Restore the sample schema and query"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" /> Load sample
            </Button>
            <TwoStepClear
              question="Erase the schema and all tabs?"
              onErase={() => setDraft(EMPTY_SQL_DRAFT)}
              testId="sql-playground-clear"
              trigger={
                <>
                  <Eraser className="size-3.5" aria-hidden="true" /> Clear all
                </>
              }
            />
          </div>
        </div>
        <Label htmlFor="sql-schema" className="sr-only">
          Schema editor — CREATE TABLE statements
        </Label>
        <Textarea
          id="sql-schema"
          value={schemaText}
          onChange={(e) => setSchemaText(e.target.value)}
          rows={9}
          spellCheck={false}
          placeholder="-- CREATE TABLE statements go here, semicolon-separated — or press Load sample."
          className="mt-2 font-mono text-xs leading-relaxed"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => void applySchema()} disabled={busy || !ready} className="h-13">
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Table2 className="size-4" aria-hidden="true" />
            )}
            Apply schema
          </Button>
        </div>
        <div aria-live="polite" className="mt-2">
          {schemaNotice && <p className="text-xs text-muted-foreground">{schemaNotice}</p>}
          {schemaFail && (
            <p role="alert" className="text-xs text-destructive">
              {schemaFail}
            </p>
          )}
        </div>
      </div>

      {/* ---------------------------- query editor + results + tables rail */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4 sm:p-6">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-sm font-semibold">Query editor</h2>
              <span className="text-xs text-muted-foreground">Multiple statements allowed — Ctrl/Cmd + Enter runs them all.</span>
            </div>
            <Label htmlFor="sql-query" className="sr-only">
              SQL query editor
            </Label>
            <Textarea
              id="sql-query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onQueryKeyDown}
              rows={8}
              spellCheck={false}
              placeholder="-- SELECT statements run here with Ctrl/Cmd + Enter — or press Load sample."
              className="mt-2 font-mono text-xs leading-relaxed"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" onClick={() => void runQuery()} disabled={busy || !ready} className="h-13">
                {busy ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="size-4" aria-hidden="true" />
                )}
                {busy ? 'Running…' : 'Run query'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={clearResults}
                disabled={outcomes.length === 0 && !queryFail}
              >
                <X className="size-4" aria-hidden="true" />
                Clear results
              </Button>
            </div>
          </div>

          {/* per-statement results */}
          {queryFail && (
            <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3">
              <p className="text-sm font-medium text-destructive">
                SQLite error
                {queryFail.statement > 0
                  ? ` — statement ${queryFail.statement}${queryFail.line > 0 ? `, line ${queryFail.line}` : ''}`
                  : ''}
              </p>
              <p className="mt-1 font-mono text-xs leading-relaxed text-destructive">{queryFail.message}</p>
              {queryFail.statement > 0 && (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Statements after this one were not run; the results below are from the statements that did run.
                </p>
              )}
            </div>
          )}

          {outcomes.map((o) =>
            o.kind === 'rows' ? (
              <div key={o.stmt} className="overflow-hidden rounded-xl border bg-card">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2.5">
                  <h3 className="text-sm font-semibold">Statement {o.stmt}</h3>
                  <span className="text-xs text-muted-foreground">
                    {o.values.length.toLocaleString('en-US')} row{o.values.length === 1 ? '' : 's'} ×{' '}
                    {o.columns.length} column{o.columns.length === 1 ? '' : 's'} · line {o.line}
                  </span>
                  <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => downloadCsv(o)}>
                    <FileDown className="size-3.5" aria-hidden="true" />
                    CSV
                  </Button>
                </div>
                <div tabIndex={0} aria-label={`Statement ${o.stmt} result table, scrollable`} className="max-h-96 overflow-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 z-10 bg-card">
                      <tr>
                        <th scope="col" className="border-b px-3 py-2 text-left text-xs font-medium text-muted-foreground">#</th>
                        {o.columns.map((c, ci) => (
                          <th key={ci} scope="col" className="whitespace-nowrap border-b px-3 py-2 text-left text-xs font-semibold">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {o.values.slice(0, RENDER_CAP).map((row, ri) => (
                        <tr key={ri} className="hover:bg-muted/40">
                          <td className="border-b px-3 py-1.5 text-xs text-muted-foreground tabular-nums">{ri + 1}</td>
                          {o.columns.map((_, ci) => {
                            const v = row[ci] ?? null
                            return (
                              <td key={ci} className="max-w-[280px] truncate border-b px-3 py-1.5 font-mono text-xs">
                                {v === null ? (
                                  <span className="italic text-muted-foreground">NULL</span>
                                ) : v instanceof Uint8Array ? (
                                  <span className="text-muted-foreground">blob · {formatBytes(v.byteLength)}</span>
                                ) : (
                                  String(v)
                                )}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {o.values.length > RENDER_CAP && (
                  <p className="border-t px-4 py-2 text-xs text-muted-foreground">
                    Showing the first {RENDER_CAP.toLocaleString('en-US')} of {o.values.length.toLocaleString('en-US')} rows —
                    download the CSV for the full result.
                  </p>
                )}
              </div>
            ) : o.kind === 'mutated' ? (
              <p
                key={o.stmt}
                className="rounded-xl border bg-card px-4 py-2.5 text-sm"
              >
                Statement {o.stmt} —{' '}
                <span className="font-medium">
                  {o.affected.toLocaleString('en-US')} row{o.affected === 1 ? '' : 's'} affected
                </span>{' '}
                <span className="text-xs text-muted-foreground">· line {o.line}</span>
              </p>
            ) : (
              <p key={o.stmt} className="rounded-xl border bg-card px-4 py-2.5 text-sm">
                Statement {o.stmt} — <span className="font-medium">applied</span>{' '}
                <span className="text-xs text-muted-foreground">· line {o.line}</span>
              </p>
            ),
          )}

          {outcomes.length === 0 && !queryFail && (
            <p className="text-xs text-muted-foreground">
              No results yet — apply the schema, then run a query to see rows here. Load the sample dataset above, or
              click a table in the Tables panel to start.
            </p>
          )}
        </div>

        {/* ----------------------------------------------- tables sidebar */}
        <aside
          aria-label="Tables in this database"
          className="rounded-xl border bg-card p-4 lg:self-start"
        >
          <div className="flex items-center gap-2">
            <Table2 className="size-4 text-muted-foreground" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Tables</h2>
            <span className="ml-auto text-xs text-muted-foreground">{tables.length}</span>
          </div>
          {tables.length === 0 ? (
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              No tables yet. Load the sample dataset or apply a schema — then every table appears here with its
              columns and row count.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {tables.map((t) => (
                <li key={t.name}>
                  <button
                    type="button"
                    onClick={() => insertTableQuery(t.name)}
                    title={`Insert SELECT * FROM ${t.name} LIMIT 50 into the query editor`}
                    className="w-full rounded-lg border px-3 py-2 text-left transition-colors hover:bg-muted/50"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-xs font-semibold">{t.name}</span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {t.rowCount.toLocaleString('en-US')} rows
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {t.columns.join(', ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  )
}

/** Every CREATE statement in the current database, in creation order. */
function dumpDdl(db: SqlJsDatabase): string {
  try {
    const res = db.exec(`SELECT sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY rowid`)
    return (res[0]?.values ?? []).map((r) => `${String(r[0])};`).join('\n\n')
  } catch {
    return ''
  }
}
