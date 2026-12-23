'use client'

// Schema Studio — design a database on a draggable board and export what it
// draws: SQL create statements in one of three dialects, an SVG diagram, and
// the JSON model. The board IS the model — dragging a table moves the table,
// positions persist with the data, and the foreign-key lines redraw from the
// same geometry that positions the boxes, so the drawing cannot drift from
// the structure. Nothing uploads, nothing syncs; the schema is this browser
// only, under one localStorage key. The neighbors are named: JSON Schema
// Tool validates payloads, SQL Playground runs queries, SQL Formatter tidies
// text — this one draws the database those all assume.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Copy,
  Download,
  GripVertical,
  Image as ImageIcon,
  KeyRound,
  Plus,
  Table2,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface Fk {
  tableId: string
  columnId: string
}

interface Column {
  id: string
  name: string
  type: string
  pk: boolean
  nn: boolean
  ai: boolean
  unique: boolean
  default: string
  fk: Fk | null
}

interface Table {
  id: string
  name: string
  x: number
  y: number
  columns: Column[]
}

type Dialect = 'sqlite' | 'postgres' | 'mysql'

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-schema-v1'
const MAX_TABLES = 24
const MAX_COLUMNS = 24

// The board: a fixed canvas the boxes live on, in pixels, scrolled by the
// panel. The SVG overlay is the same size, so one coordinate space feeds
// both.
const BOARD_W = 2000
const BOARD_H = 1400
const BOX_W = 200
const HEADER_H = 34
const ROW_H = 26
const EMPTY_BOX_H = HEADER_H + 10

// The generic SQL types the picker suggests; anything else can be typed —
// types pass through as written, and the page says to verify against the
// engine before running.
const TYPE_SUGGESTIONS = [
  'INTEGER',
  'BIGINT',
  'TEXT',
  'VARCHAR(255)',
  'REAL',
  'DECIMAL(10,2)',
  'BOOLEAN',
  'DATE',
  'TIMESTAMP',
  'JSON',
  'BLOB',
  'UUID',
]

const DIALECTS: ReadonlyArray<{ key: Dialect; name: string }> = [
  { key: 'sqlite', name: 'SQLite' },
  { key: 'postgres', name: 'PostgreSQL' },
  { key: 'mysql', name: 'MySQL' },
]

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Sanitize an identifier to what SQL accepts: word characters and
 *  underscores, letter-first. Returns what changed so the page can say it. */
function sanitizeIdent(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_]/g, '_')
  if (/^[0-9]/.test(cleaned)) return `t_${cleaned}`
  return cleaned === '' ? 'unnamed' : cleaned
}

function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

/** The default clause: numbers and identifiers pass through as written,
 *  everything else is quoted as a string — stated on the page. */
function defaultClause(raw: string): string {
  const v = raw.trim()
  if (v === '') return ''
  if (/^-?\d+(\.\d+)?$/.test(v) || v.toUpperCase() === 'NULL' || v.toUpperCase() === 'CURRENT_TIMESTAMP') return v
  return sqlString(v)
}

function newColumn(): Column {
  return { id: mkId(), name: '', type: 'TEXT', pk: false, nn: false, ai: false, unique: false, default: '', fk: null }
}

function newTable(x: number, y: number): Table {
  return { id: mkId(), name: '', x, y, columns: [newColumn()] }
}

// A three-table sample whose content doubles as the tool's own
// documentation: users, posts, comments, two foreign keys, laid out.
function sampleSchema(): Table[] {
  const users: Table = {
    id: mkId(),
    name: 'users',
    x: 60,
    y: 80,
    columns: [
      { ...newColumn(), name: 'id', type: 'INTEGER', pk: true, nn: true, ai: true },
      { ...newColumn(), name: 'email', type: 'VARCHAR(255)', nn: true, unique: true },
      { ...newColumn(), name: 'name', type: 'TEXT', nn: true },
      { ...newColumn(), name: 'created_at', type: 'TIMESTAMP', default: 'CURRENT_TIMESTAMP' },
    ],
  }
  const posts: Table = {
    id: mkId(),
    name: 'posts',
    x: 380,
    y: 60,
    columns: [
      { ...newColumn(), name: 'id', type: 'INTEGER', pk: true, nn: true, ai: true },
      {
        ...newColumn(),
        name: 'user_id',
        type: 'INTEGER',
        nn: true,
        fk: { tableId: users.id, columnId: users.columns[0].id },
      },
      { ...newColumn(), name: 'title', type: 'TEXT', nn: true },
      { ...newColumn(), name: 'body', type: 'TEXT' },
    ],
  }
  const comments: Table = {
    id: mkId(),
    name: 'comments',
    x: 700,
    y: 120,
    columns: [
      { ...newColumn(), name: 'id', type: 'INTEGER', pk: true, nn: true, ai: true },
      {
        ...newColumn(),
        name: 'post_id',
        type: 'INTEGER',
        nn: true,
        fk: { tableId: posts.id, columnId: posts.columns[0].id },
      },
      {
        ...newColumn(),
        name: 'user_id',
        type: 'INTEGER',
        nn: true,
        fk: { tableId: users.id, columnId: users.columns[0].id },
      },
      { ...newColumn(), name: 'body', type: 'TEXT', nn: true },
    ],
  }
  return [users, posts, comments]
}

function tableHeight(t: Table): number {
  return t.columns.length === 0 ? EMPTY_BOX_H : HEADER_H + t.columns.length * ROW_H + 6
}

// ---------- the SQL builder ----------

/** CREATE TABLE statements in the chosen dialect. Identifiers are sanitized
 *  (the changes are reported by the caller); auto-increment maps to each
 *  engine's own syntax; defaults are numbers and keywords as written, other
 *  strings quoted. The output is a starting point, not a migration tool. */
function buildSql(tables: Table[], dialect: Dialect): string {
  const stmts: string[] = []
  for (const t of tables) {
    const name = sanitizeIdent(t.name || 'untitled_table')
    const lines: string[] = []
    for (const c of t.columns) {
      const cname = sanitizeIdent(c.name || 'unnamed_column')
      let piece = `  ${cname}`
      if (c.pk && c.ai) {
        piece += dialect === 'sqlite' ? ' INTEGER PRIMARY KEY AUTOINCREMENT' : dialect === 'postgres' ? ' INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY' : ' INTEGER PRIMARY KEY AUTO_INCREMENT'
      } else {
        piece += ` ${c.type.trim() || 'TEXT'}`
        if (c.pk) piece += ' PRIMARY KEY'
        if (c.ai) piece += dialect === 'postgres' ? ' GENERATED ALWAYS AS IDENTITY' : dialect === 'mysql' ? ' AUTO_INCREMENT' : ''
      }
      if (c.nn && !(c.pk && c.ai)) piece += ' NOT NULL'
      if (c.unique && !c.pk) piece += ' UNIQUE'
      const d = defaultClause(c.default)
      if (d !== '') piece += ` DEFAULT ${d}`
      lines.push(piece)
    }
    const fks: string[] = []
    for (const c of t.columns) {
      if (!c.fk) continue
      const target = tables.find((tt) => tt.id === c.fk?.tableId)
      const tcol = target?.columns.find((cc) => cc.id === c.fk?.columnId)
      if (!target || !tcol) continue
      fks.push(
        `  FOREIGN KEY (${sanitizeIdent(c.name || 'unnamed_column')}) REFERENCES ${sanitizeIdent(target.name || 'untitled_table')}(${sanitizeIdent(tcol.name || 'unnamed_column')})`,
      )
    }
    if (lines.length === 0) lines.push('  -- no columns yet')
    stmts.push(`CREATE TABLE ${name} (\n${[...lines, ...fks].join(',\n')}\n);`)
  }
  return stmts.join('\n\n')
}

// ---------- the SVG diagram ----------
// Serialized from the same geometry the screen draws: boxes at their stored
// positions, column rows, foreign-key lines from column row to column row.

function buildSvg(tables: Table[]): string {
  const parts: string[] = []
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${BOARD_W}" height="${BOARD_H}" viewBox="0 0 ${BOARD_W} ${BOARD_H}" font-family="ui-monospace, 'Courier New', monospace" font-size="12">`,
  )
  parts.push(`<rect width="${BOARD_W}" height="${BOARD_H}" fill="#ffffff"/>`)
  // Foreign-key lines first, so the boxes sit on top.
  for (const t of tables) {
    const srcName = sanitizeIdent(t.name || 'untitled_table')
    for (let ci = 0; ci < t.columns.length; ci++) {
      const c = t.columns[ci]
      if (!c.fk) continue
      const target = tables.find((tt) => tt.id === c.fk?.tableId)
      const tci = target ? target.columns.findIndex((cc) => cc.id === c.fk?.columnId) : -1
      if (!target || tci < 0) continue
      const x1 = t.x + BOX_W
      const y1 = t.y + HEADER_H + ci * ROW_H + ROW_H / 2
      const x2 = target.x
      const y2 = target.y + HEADER_H + tci * ROW_H + ROW_H / 2
      const dx = Math.max(24, Math.abs(x2 - x1) / 2)
      parts.push(
        `<path d="M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}" fill="none" stroke="#8b5e2a" stroke-width="1.5"/>`,
      )
      parts.push(`<circle cx="${x1}" cy="${y1}" r="3.5" fill="#8b5e2a"/>`)
      parts.push(`<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 5}" text-anchor="middle" fill="#8b5e2a" font-size="10">${srcName}.${escapeXml(sanitizeIdent(c.name || 'unnamed_column'))}</text>`)
    }
  }
  // Boxes.
  for (const t of tables) {
    const h = tableHeight(t)
    parts.push(`<g>`)
    parts.push(`<rect x="${t.x}" y="${t.y}" width="${BOX_W}" height="${h}" rx="6" fill="#fffdf8" stroke="#211a12" stroke-width="1.5"/>`)
    parts.push(`<rect x="${t.x}" y="${t.y}" width="${BOX_W}" height="${HEADER_H}" rx="6" fill="#211a12"/>`)
    parts.push(
      `<rect x="${t.x}" y="${t.y + HEADER_H - 6}" width="${BOX_W}" height="6" fill="#211a12"/>`,
    )
    parts.push(
      `<text x="${t.x + 10}" y="${t.y + 22}" fill="#fbf7ee" font-weight="bold">${escapeXml(sanitizeIdent(t.name || 'untitled_table'))}</text>`,
    )
    for (let ci = 0; ci < t.columns.length; ci++) {
      const c = t.columns[ci]
      const y = t.y + HEADER_H + ci * ROW_H
      if (c.pk) parts.push(`<circle cx="${t.x + 12}" cy="${y + ROW_H / 2}" r="3.5" fill="#8b5e2a"/>`)
      const label = `${sanitizeIdent(c.name || 'unnamed_column')} : ${c.type.trim() || 'TEXT'}`
      parts.push(
        `<text x="${t.x + 22}" y="${y + ROW_H / 2 + 4}" fill="#211a12">${escapeXml(label.length > 24 ? `${label.slice(0, 23)}\u2026` : label)}</text>`,
      )
    }
    parts.push(`</g>`)
  }
  parts.push('</svg>')
  return parts.join('\n')
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, and fall back to the sample — a corrupt or half-written key
 *  never becomes a broken page. */
function loadStored(): Table[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const isObj = (v: unknown): v is Record<string, unknown> =>
      typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
    const bool = (v: unknown): boolean => v === true
    const tables: Table[] = (parsed as unknown[])
      .filter(isObj)
      .slice(0, MAX_TABLES)
      .map((r) => {
        const cols: Column[] = (Array.isArray(r.columns) ? (r.columns as unknown[]) : [])
          .filter(isObj)
          .slice(0, MAX_COLUMNS)
          .map((cr) => {
            const fkObj = isObj(cr.fk) ? cr.fk : null
            return {
              id: str(cr.id) || mkId(),
              name: str(cr.name).slice(0, 60),
              type: str(cr.type).slice(0, 40) || 'TEXT',
              pk: bool(cr.pk),
              nn: bool(cr.nn),
              ai: bool(cr.ai),
              unique: bool(cr.unique),
              default: str(cr.default).slice(0, 80),
              fk: fkObj && typeof fkObj.tableId === 'string' && typeof fkObj.columnId === 'string'
                ? { tableId: fkObj.tableId, columnId: fkObj.columnId }
                : null,
            }
          })
        return {
          id: str(r.id) || mkId(),
          name: str(r.name).slice(0, 60),
          x: Math.max(0, Math.min(BOARD_W - BOX_W, num(r.x))),
          y: Math.max(0, Math.min(BOARD_H - 200, num(r.y))),
          columns: cols,
        }
      })
    return tables
  } catch {
    return null
  }
}

// ---------- the tool ----------

export function SchemaStudioTool() {
  // Defaults on both server and client for the first render; the stored
  // schema arrives after mount. Reading storage in the state initializer
  // would render a different first paint on each side, so it doesn't happen
  // here.
  const [tables, setTables] = useState<Table[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [dialect, setDialect] = useState<Dialect>('sqlite')
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [renamed, setRenamed] = useState<string[]>([])
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty
  // schema.
  const skipSaveRef = useRef(false)
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tables))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [tables, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a schema is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && stored.length > 0) {
        setTables(stored)
        setSelectedId(stored[0]?.id ?? null)
      } else {
        const sample = sampleSchema()
        setTables(sample)
        setSelectedId(sample[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const current = tables.find((t) => t.id === selectedId) ?? null

  const updateTable = (id: string, patch: Partial<Omit<Table, 'id' | 'columns'>>) =>
    setTables((cur) => cur.map((t) => (t.id === id ? { ...t, ...patch } : t)))

  const updateColumns = (id: string, cols: Column[]) =>
    setTables((cur) => cur.map((t) => (t.id === id ? { ...t, columns: cols } : t)))

  const updateColumn = (tableId: string, colId: string, patch: Partial<Omit<Column, 'id'>>) => {
    const t = tables.find((tt) => tt.id === tableId)
    if (!t) return
    updateColumns(tableId, t.columns.map((c) => (c.id === colId ? { ...c, ...patch } : c)))
    if (patch.name !== undefined) {
      const clean = sanitizeIdent(patch.name)
      if (clean !== patch.name && patch.name.trim() !== '') {
        setRenamed((r) => (r.includes(clean) ? r : [...r, clean]))
      }
    }
  }

  const addTable = () => {
    if (tables.length >= MAX_TABLES) return
    // A new table lands where the viewport hint says: a simple stagger from
    // the last box, on the board, no auto-layout magic.
    const last = tables[tables.length - 1]
    const x = Math.min(BOARD_W - BOX_W, (last?.x ?? 0) + BOX_W + 60) % (BOARD_W - BOX_W)
    const y = last ? Math.min(BOARD_H - 220, last.y + 40) : 80
    const t = newTable(x, y)
    setTables([...tables, t])
    setSelectedId(t.id)
  }

  const removeTable = (id: string) => {
    // FK references to this table die with it, and the page says so.
    setTables((cur) =>
      cur
        .filter((t) => t.id !== id)
        .map((t) => ({ ...t, columns: t.columns.map((c) => (c.fk?.tableId === id ? { ...c, fk: null } : c)) })),
    )
    setSelectedId((cur) => (cur === id ? null : cur))
  }

  const addColumn = (tableId: string) => {
    const t = tables.find((tt) => tt.id === tableId)
    if (!t || t.columns.length >= MAX_COLUMNS) return
    updateColumns(tableId, [...t.columns, newColumn()])
  }

  const removeColumn = (tableId: string, colId: string) => {
    const t = tables.find((tt) => tt.id === tableId)
    if (!t) return
    updateColumns(tableId, t.columns.filter((c) => c.id !== colId))
    // FKs anywhere pointing at this column die with it.
    setTables((cur) =>
      cur.map((tt) => ({
        ...tt,
        columns: tt.columns.map((c) => (c.fk?.tableId === tableId && c.fk?.columnId === colId ? { ...c, fk: null } : c)),
      })),
    )
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setTables([])
    setSelectedId(null)
    setRenamed([])
  }

  const loadSample = () => {
    const sample = sampleSchema()
    setTables(sample)
    setSelectedId(sample[0]?.id ?? null)
    setRenamed([])
  }

  // ----- dragging: pointer events on the box grip, one geometry model -----
  const onDragStart = (e: React.PointerEvent, t: Table) => {
    const board = document.getElementById('schema-board')
    const rect = board?.getBoundingClientRect()
    if (!rect) return
    const px = (e.clientX - rect.left) / 1 // board is not scaled
    dragRef.current = { id: t.id, dx: px - t.x, dy: e.clientY - rect.top - t.y }
    setSelectedId(t.id)
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onDragMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    const board = document.getElementById('schema-board')
    if (!d || !board) return
    const rect = board.getBoundingClientRect()
    const x = Math.max(0, Math.min(BOARD_W - BOX_W, e.clientX - rect.left - d.dx))
    const y = Math.max(0, Math.min(BOARD_H - 60, e.clientY - rect.top - d.dy))
    setTables((cur) => cur.map((t) => (t.id === d.id ? { ...t, x, y } : t)))
  }
  const onDragEnd = () => {
    dragRef.current = null
  }

  // ----- exports: SQL, SVG, JSON — all from the one model -----
  const sql = useMemo(() => buildSql(tables, dialect), [tables, dialect])
  const svg = useMemo(() => (tables.length > 0 ? buildSvg(tables) : ''), [tables])
  const tableCount = tables.length
  const columnCount = tables.reduce((n, t) => n + t.columns.length, 0)
  const fkCount = tables.reduce((n, t) => n + t.columns.filter((c) => c.fk).length, 0)

  const downloadSql = () => {
    if (tableCount === 0) return
    try {
      downloadBlob(new Blob([sql], { type: 'text/sql;charset=utf-8' }), 'schema.sql')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const downloadSvg = () => {
    if (!svg) return
    try {
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), 'schema.svg')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const downloadJson = () => {
    if (tableCount === 0) return
    try {
      downloadBlob(new Blob([JSON.stringify(tables, null, 2)], { type: 'application/json;charset=utf-8' }), 'schema.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copySql = async () => {
    if (tableCount === 0) return
    const ok = await copyWithFeedback(sql)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
            <Table2 className="size-4" aria-hidden="true" /> Load the sample schema
          </Button>
          {tableCount > 0 && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {tableCount} {tableCount === 1 ? 'table' : 'tables'} &middot; {columnCount} columns &middot; {fkCount}{' '}
              {fkCount === 1 ? 'key' : 'keys'}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tableCount > 0 && (
            <TwoStepClear
              question="Delete every table and the stored schema from this browser?"
              confirmLabel="Delete"
              keepLabel="Keep"
              onErase={wipeAll}
              testId="schema-clear"
              trigger={
                <>
                  <Trash2 className="size-4" aria-hidden="true" /> Clear everything
                </>
              }
            />
          )}
          <Button type="button" variant="outline" size="sm" onClick={addTable} disabled={tableCount >= MAX_TABLES}>
            <Plus className="size-4" aria-hidden="true" /> Add a table
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-5">
        {/* The board */}
        <div className="lg:col-span-3">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The board</p>
              <p className="text-xs text-muted-foreground">Drag a table by its grip; the drawing follows.</p>
            </div>
            <div
              id="schema-board"
              className="relative mt-3 max-h-[30rem] overflow-auto rounded-xl border bg-muted/40"
              style={{ background: 'repeating-linear-gradient(0deg, transparent, transparent 23px, rgba(0,0,0,0.03) 24px), repeating-linear-gradient(90deg, transparent, transparent 23px, rgba(0,0,0,0.03) 24px)' }}
              data-testid="schema-board"
            >
              <div style={{ width: BOARD_W, height: BOARD_H, position: 'relative' }} onPointerMove={onDragMove} onPointerUp={onDragEnd}>
                {/* The FK lines: SVG from the same geometry that positions the boxes. */}
                <svg
                  width={BOARD_W}
                  height={BOARD_H}
                  className="pointer-events-none absolute left-0 top-0"
                  aria-hidden="true"
                >
                  {tables.flatMap((t) =>
                    t.columns.flatMap((c, ci) => {
                      if (!c.fk) return []
                      const target = tables.find((tt) => tt.id === c.fk?.tableId)
                      const tci = target ? target.columns.findIndex((cc) => cc.id === c.fk?.columnId) : -1
                      if (!target || tci < 0) return []
                      const x1 = t.x + BOX_W
                      const y1 = t.y + HEADER_H + ci * ROW_H + ROW_H / 2
                      const x2 = target.x
                      const y2 = target.y + HEADER_H + tci * ROW_H + ROW_H / 2
                      const dx = Math.max(24, Math.abs(x2 - x1) / 2)
                      return [
                        <path
                          key={`${t.id}-${c.id}-line`}
                          d={`M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`}
                          fill="none"
                          stroke="#8b5e2a"
                          strokeWidth="1.5"
                        />,
                        <circle key={`${t.id}-${c.id}-dot`} cx={x1} cy={y1} r="3.5" fill="#8b5e2a" />,
                      ]
                    }),
                  )}
                </svg>
                {tables.map((t) => {
                  const selected = t.id === selectedId
                  return (
                    <div
                      key={t.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Table ${t.name || 'unnamed'}. Press to select.`}
                      aria-current={selected ? 'true' : undefined}
                      onClick={() => setSelectedId(t.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedId(t.id)
                        }
                      }}
                      className={cn(
                        'absolute cursor-grab rounded-lg border select-none active:cursor-grabbing',
                        selected ? 'border-primary ring-2 ring-primary/30' : 'border-foreground/70',
                      )}
                      style={{ left: t.x, top: t.y, width: BOX_W, background: '#fffdf8' }}
                      data-testid={`schema-table-${t.name || t.id}`}
                    >
                      <div
                        className="flex items-center gap-1 rounded-t-lg bg-[#211a12] px-2 text-[#fbf7ee]"
                        style={{ height: HEADER_H }}
                        onPointerDown={(e) => onDragStart(e, t)}
                      >
                        <GripVertical className="size-3.5 shrink-0 text-[#fbf7ee]/60" aria-hidden="true" />
                        <span className="truncate font-mono text-xs font-semibold">{t.name || 'untitled'}</span>
                      </div>
                      <div className="py-0.5">
                        {t.columns.length === 0 ? (
                          <p className="px-3 py-1 font-mono text-[10px] text-muted-foreground">no columns</p>
                        ) : (
                          t.columns.map((c) => (
                            <div key={c.id} className="flex items-center gap-1.5 px-2 font-mono text-[11px]" style={{ height: ROW_H }}>
                              {c.pk && <KeyRound className="size-3 shrink-0 text-[#8b5e2a]" aria-label="primary key" />}
                              <span className="truncate">{c.name || 'unnamed'}</span>
                              <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">{c.type}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              No auto-layout on purpose: the board is the model, and a rearrange you did not ask for is a lie about where
              things are.
            </p>
          </div>
        </div>

        {/* The editor + exports */}
        <div className="space-y-4 lg:col-span-2">
          {current ? (
            <div className="rounded-xl border bg-card p-4" data-testid="schema-table-editor">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">The selected table</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                  onClick={() => removeTable(current.id)}
                >
                  <Trash2 className="size-4" aria-hidden="true" /> Remove table
                </Button>
              </div>
              <div className="mt-3">
                <Label htmlFor="schema-f-name">Table name</Label>
                <Input
                  id="schema-f-name"
                  value={current.name}
                  onChange={(e) => updateTable(current.id, { name: e.target.value })}
                  placeholder="users"
                  maxLength={60}
                  className="mt-1.5 font-mono"
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  SQL identifier: letters, numbers, underscores. Everything else becomes an underscore, and a digit-first
                  name gains a t_ prefix.
                </p>
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">
                    Columns ({current.columns.length} of {MAX_COLUMNS})
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addColumn(current.id)}
                    disabled={current.columns.length >= MAX_COLUMNS}
                  >
                    <Plus className="size-4" aria-hidden="true" /> Column
                  </Button>
                </div>
                <div className="mt-2 max-h-80 space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {current.columns.map((c) => {
                    const i = current.columns.findIndex((x) => x.id === c.id)
                    return (
                      <div key={c.id} className="rounded-lg border bg-background p-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
                          <Input
                            value={c.name}
                            onChange={(e) => updateColumn(current.id, c.id, { name: e.target.value })}
                            placeholder="column_name"
                            maxLength={60}
                            aria-label={`Column ${i + 1} name`}
                            className="h-8 flex-1 font-mono text-xs"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 shrink-0 text-muted-foreground"
                            aria-label={`Remove column ${i + 1}`}
                            onClick={() => removeColumn(current.id, c.id)}
                          >
                            <X className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <Input
                            value={c.type}
                            onChange={(e) => updateColumn(current.id, c.id, { type: e.target.value })}
                            list="schema-type-list"
                            aria-label={`Column ${i + 1} type`}
                            className="h-8 w-36 font-mono text-xs"
                          />
                          <div className="flex flex-wrap gap-1">
                            {(
                              [
                                ['pk', 'PK'],
                                ['nn', 'NN'],
                                ['ai', 'AI'],
                                ['unique', 'UQ'],
                              ] as const
                            ).map(([key, label]) => (
                              <button
                                key={key}
                                type="button"
                                aria-pressed={c[key]}
                                title={{ pk: 'Primary key', nn: 'Not null', ai: 'Auto-increment', unique: 'Unique' }[key]}
                                onClick={() => updateColumn(current.id, c.id, { [key]: !c[key] })}
                                className={cn(
                                  'rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                                  c[key] ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted/60',
                                )}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <Input
                            value={c.default}
                            onChange={(e) => updateColumn(current.id, c.id, { default: e.target.value })}
                            placeholder="default (optional)"
                            aria-label={`Column ${i + 1} default`}
                            className="h-8 font-mono text-xs"
                          />
                          <select
                            value={c.fk ? `${c.fk.tableId}:${c.fk.columnId}` : ''}
                            onChange={(e) => {
                              const v = e.target.value
                              if (v === '') {
                                updateColumn(current.id, c.id, { fk: null })
                                return
                              }
                              const [tid, cid] = v.split(':')
                              updateColumn(current.id, c.id, { fk: { tableId: tid, columnId: cid } })
                            }}
                            aria-label={`Column ${i + 1} foreign key target`}
                            className="h-8 rounded-md border bg-transparent px-2 font-mono text-xs"
                          >
                            <option value="">no foreign key</option>
                            {tables
                              .filter((tt) => tt.id !== current.id)
                              .flatMap((tt) =>
                                tt.columns.map((tc) => (
                                  <option key={`${tt.id}:${tc.id}`} value={`${tt.id}:${tc.id}`}>
                                    {tt.name || 'untitled'}.{tc.name || 'unnamed'}
                                  </option>
                                )),
                              )}
                          </select>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <datalist id="schema-type-list">
                  {TYPE_SUGGESTIONS.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
                <p className="mt-2 text-xs text-muted-foreground">
                  PK primary key &middot; NN not null &middot; AI auto-increment &middot; UQ unique. Removing a column removes
                  any foreign keys pointing at it, everywhere.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border bg-card p-4">
              <p className="text-sm text-muted-foreground">
                {tableCount === 0
                  ? 'No tables yet. Add one, or load the sample schema to see the shape.'
                  : 'Click a table on the board to edit it here.'}
              </p>
            </div>
          )}

          <div className="rounded-xl border bg-card p-4" data-testid="schema-export">
            <p className="text-xs font-medium text-muted-foreground">The exports</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Label htmlFor="schema-f-dialect" className="sr-only">
                SQL dialect
              </Label>
              <select
                id="schema-f-dialect"
                value={dialect}
                onChange={(e) => setDialect(e.target.value as Dialect)}
                aria-label="SQL dialect"
                className="h-9 rounded-md border bg-transparent px-2 text-sm"
              >
                {DIALECTS.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.name}
                  </option>
                ))}
              </select>
              <Button type="button" onClick={downloadSql} disabled={tableCount === 0}>
                <Download className="size-4" aria-hidden="true" /> schema.sql
              </Button>
              <Button type="button" variant="outline" onClick={copySql} disabled={tableCount === 0} aria-label="Copy the SQL">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the SQL'}
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={downloadSvg} disabled={!svg}>
                <ImageIcon className="size-4" aria-hidden="true" /> schema.svg
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={downloadJson} disabled={tableCount === 0}>
                <Download className="size-4" aria-hidden="true" /> schema.json
              </Button>
            </div>
            {tableCount > 0 && (
              <pre
                className="mt-3 max-h-48 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed"
                data-testid="schema-sql-preview"
              >
                {sql}
              </pre>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The SQL carries the keys and constraints as drawn: sanitized identifiers, auto-increment in each engine&rsquo;s
              own words, defaults quoted as strings when they are strings. Types pass through as written &mdash; it is a
              starting point to verify against your engine, not a migration tool.
            </p>
          </div>
        </div>
      </div>

      {renamed.length > 0 && (
        <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground" aria-live="polite">
          Sanitized for SQL: {renamed.map((r) => <code key={r} className="font-mono">{r}</code>).join(', ')} carry the cleaned
          names into the export.
        </p>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_TABLES} tables and {MAX_COLUMNS} columns per table are the caps; positions persist with the
        data under {STORAGE_KEY} in this browser only, one browser, no account, no sync. The neighbors are named: JSON Schema
        Tool validates payloads, SQL Playground runs queries, SQL Formatter tidies text &mdash; this one draws the database
        those all assume, and nothing here touches the network.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the schema is designed, drawn and exported locally, and the only thing stored is the schema itself in this browser under one localStorage key." />
    </div>
  )
}
