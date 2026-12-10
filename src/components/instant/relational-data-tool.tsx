'use client'

// Relational Data — a deterministic dataset generator for shop and org
// schemas. The seed text is hashed with FNV-1a and feeds a mulberry32 PRNG,
// so the same seed always yields the exact same rows — regenerate as often
// as you like. Foreign keys are real: every order references a generated
// customer, every line item a generated order, every employee a department,
// every project a department and an employee lead. Three export shapes:
// one relational JSON object, SQL (CREATE TABLEs + escaped INSERTs), or one
// CSV per table packed by the shared ZIP button. Everything is generated in
// this tab — nothing is uploaded.

import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, DownloadAllButton, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

// --------------------------------------------------------------- settings ----

type Dataset = 'shop' | 'org'
type ExportMode = 'json' | 'sql' | 'csv'

interface RelationalSettings {
  dataset: Dataset
  rootCount: number
  children: number
  exportMode: ExportMode
}

const DEFAULTS: RelationalSettings = {
  dataset: 'shop',
  rootCount: 20,
  children: 2,
  exportMode: 'json',
}

/** Totals beyond this many rows are refused with an honest notice instead of
 *  freezing the tab while it stringifies. */
const MAX_TOTAL_ROWS = 20_000
const PREVIEW_ROWS = 5

// ------------------------------------------------------------ prng (module) --

/** FNV-1a, 32-bit — turns any seed text into a stable number. */
function fnv1a(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** mulberry32 — tiny, fast, deterministic; the same seed always yields the
 *  same sequence, which is the whole point of this tool. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ------------------------------------------------------------- word lists ----

const FIRST_NAMES = ['ada', 'ben', 'chen', 'divya', 'elif', 'farid', 'gonca', 'hana', 'ida', 'jonas', 'kira', 'liam', 'mara', 'nadia', 'oskar', 'priya', 'quinn', 'rosa', 'sana', 'tomas', 'uma', 'viktor', 'wen', 'yara']
const LAST_NAMES = ['alvarez', 'bauer', 'cetin', 'diaz', 'einarsen', 'fischer', 'garza', 'hoffman', 'ibarra', 'jensen', 'kaya', 'lindqvist', 'moreau', 'novak', 'okafor', 'petrov', 'quintero', 'rossi', 'silva', 'takahashi', 'ubbe', 'vargas', 'weber', 'zhang']
const CITIES = ['berlin', 'lisbon', 'osaka', 'toronto', 'nairobi', 'oslo', 'lima', 'dublin', 'taipei', 'zagreb']
const PRODUCTS: Array<{ name: string; base: number }> = [
  { name: 'mechanical keyboard', base: 89 },
  { name: 'usb-c cable', base: 9.5 },
  { name: 'monitor arm', base: 129 },
  { name: 'laptop stand', base: 34 },
  { name: 'webcam cover', base: 4.5 },
  { name: 'desk mat', base: 22 },
  { name: 'noise meter', base: 45 },
  { name: 'cable tray', base: 17.5 },
  { name: 'footrest', base: 39 },
  { name: 'bookend set', base: 12 },
]
const ORDER_STATUSES = ['pending', 'shipped', 'delivered', 'cancelled']
const DEPARTMENTS = ['engineering', 'design', 'support', 'finance', 'people ops', 'sales', 'research', 'operations', 'legal', 'localisation']
const TITLES = ['coordinator', 'specialist', 'senior specialist', 'lead', 'head of']
const PROJECT_WORDS = ['atlas', 'beacon', 'cedar', 'drift', 'ember', 'flint', 'garnet', 'harbor', 'ivory', 'juniper', 'kite', 'lumen']

/** Fixed date range: 2024-01-01 plus 0..729 days. A fixed epoch keeps the
 *  output identical across runs and machines — never Date.now(). */
const DATE_EPOCH = Date.UTC(2024, 0, 1)
const DATE_SPAN_DAYS = 730

function dayToDate(day: number): string {
  return new Date(DATE_EPOCH + day * 86_400_000).toISOString().slice(0, 10)
}

// ------------------------------------------------------------ generation -----

interface Customer {
  id: number
  name: string
  email: string
  city: string
  signed_up: string
  status: 'active' | 'paused'
}
interface Order {
  id: number
  customer_id: number
  placed_at: string
  status: string
  total: number
}
interface LineItem {
  id: number
  order_id: number
  product: string
  qty: number
  unit_price: number
}
interface Department {
  id: number
  name: string
  floor: number
  budget: number
}
interface Employee {
  id: number
  department_id: number
  name: string
  email: string
  title: string
  hired_at: string
  salary: number
}
interface Project {
  id: number
  department_id: number
  lead_id: number
  name: string
  starts_on: string
  budget: number
}

export interface ShopData {
  dataset: 'shop'
  customers: Customer[]
  orders: Order[]
  line_items: LineItem[]
}
export interface OrgData {
  dataset: 'org'
  departments: Department[]
  employees: Employee[]
  projects: Project[]
}
type Generated = ShopData | OrgData

function cents(x: number): number {
  return Math.round(x * 100) / 100
}

function generateShop(seed: number, rootCount: number, children: number): ShopData {
  const rnd = mulberry32(seed)
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)] as T
  const day = () => Math.floor(rnd() * DATE_SPAN_DAYS)

  const customers: Customer[] = []
  for (let i = 1; i <= rootCount; i++) {
    const first = pick(FIRST_NAMES)
    const last = pick(LAST_NAMES)
    customers.push({
      id: i,
      name: `${first} ${last}`,
      email: `${first}.${last}.${i}@example.com`,
      city: pick(CITIES),
      signed_up: dayToDate(day()),
      status: rnd() < 0.85 ? 'active' : 'paused',
    })
  }

  const orders: Order[] = []
  const line_items: LineItem[] = []
  let orderId = 0
  let itemId = 0
  for (const c of customers) {
    const perCustomer = 1 + Math.floor(rnd() * children)
    for (let o = 0; o < perCustomer; o++) {
      orderId++
      const signedDay = Math.max(0, Math.floor((Date.parse(`${c.signed_up}T00:00:00Z`) - DATE_EPOCH) / 86_400_000))
      const placedDay = Math.min(signedDay + Math.floor(rnd() * 180), DATE_SPAN_DAYS - 1)
      const items = 1 + Math.floor(rnd() * children)
      let total = 0
      const orderItems: Array<LineItem> = []
      for (let li = 0; li < items; li++) {
        const p = pick(PRODUCTS)
        const qty = 1 + Math.floor(rnd() * 3)
        const unitPrice = cents(p.base * (0.9 + rnd() * 0.2))
        total += qty * unitPrice
        itemId++
        orderItems.push({ id: itemId, order_id: orderId, product: p.name, qty, unit_price: unitPrice })
      }
      orders.push({
        id: orderId,
        customer_id: c.id,
        placed_at: dayToDate(placedDay),
        status: pick(ORDER_STATUSES),
        total: cents(total),
      })
      line_items.push(...orderItems)
    }
  }
  return { dataset: 'shop', customers, orders, line_items }
}

function generateOrg(seed: number, rootCount: number, children: number): OrgData {
  const rnd = mulberry32(seed)
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)] as T
  const day = () => Math.floor(rnd() * DATE_SPAN_DAYS)

  const departments: Department[] = []
  for (let i = 1; i <= rootCount; i++) {
    departments.push({
      id: i,
      name: pick(DEPARTMENTS),
      floor: 1 + Math.floor(rnd() * 12),
      budget: Math.round((50 + rnd() * 350) * 1000),
    })
  }

  const employees: Employee[] = []
  let empId = 0
  for (const d of departments) {
    const perDept = 1 + Math.floor(rnd() * children)
    for (let e = 0; e < perDept; e++) {
      empId++
      const first = pick(FIRST_NAMES)
      const last = pick(LAST_NAMES)
      employees.push({
        id: empId,
        department_id: d.id,
        name: `${first} ${last}`,
        email: `${first}.${last}.${empId}@example.com`,
        title: pick(TITLES),
        hired_at: dayToDate(day()),
        salary: Math.round((40 + rnd() * 120) * 1000),
      })
    }
  }

  const projects: Project[] = []
  let projId = 0
  for (const d of departments) {
    const perDept = 1 + Math.floor(rnd() * children)
    const leads = employees.filter((e) => e.department_id === d.id)
    for (let p = 0; p < perDept; p++) {
      projId++
      projects.push({
        id: projId,
        department_id: d.id,
        lead_id: leads.length > 0 ? (leads[Math.floor(rnd() * leads.length)] as Employee).id : 0,
        name: `${pick(PROJECT_WORDS)} ${pick(PROJECT_WORDS)}`,
        starts_on: dayToDate(day()),
        budget: Math.round((10 + rnd() * 90) * 1000),
      })
    }
  }
  return { dataset: 'org', departments, employees, projects }
}

// ---------------------------------------------------------------- exports ----

function sqlString(v: string): string {
  return `'${v.replaceAll("'", "''")}'`
}

function sqlNum(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(2)
}

interface TableSpec {
  name: string
  create: string
  columns: string[]
  rows: Array<Array<string | number>>
}

function shopTables(data: ShopData): TableSpec[] {
  return [
    {
      name: 'customers',
      create: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT NOT NULL,
  signed_up DATE NOT NULL,
  status TEXT NOT NULL
);`,
      columns: ['id', 'name', 'email', 'city', 'signed_up', 'status'],
      rows: data.customers.map((c) => [c.id, c.name, c.email, c.city, c.signed_up, c.status]),
    },
    {
      name: 'orders',
      create: `CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  placed_at DATE NOT NULL,
  status TEXT NOT NULL,
  total NUMERIC(10,2) NOT NULL
);`,
      columns: ['id', 'customer_id', 'placed_at', 'status', 'total'],
      rows: data.orders.map((o) => [o.id, o.customer_id, o.placed_at, o.status, o.total]),
    },
    {
      name: 'line_items',
      create: `CREATE TABLE line_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product TEXT NOT NULL,
  qty INTEGER NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL
);`,
      columns: ['id', 'order_id', 'product', 'qty', 'unit_price'],
      rows: data.line_items.map((li) => [li.id, li.order_id, li.product, li.qty, li.unit_price]),
    },
  ]
}

function orgTables(data: OrgData): TableSpec[] {
  return [
    {
      name: 'departments',
      create: `CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  floor INTEGER NOT NULL,
  budget INTEGER NOT NULL
);`,
      columns: ['id', 'name', 'floor', 'budget'],
      rows: data.departments.map((d) => [d.id, d.name, d.floor, d.budget]),
    },
    {
      name: 'employees',
      create: `CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  department_id INTEGER NOT NULL REFERENCES departments(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  title TEXT NOT NULL,
  hired_at DATE NOT NULL,
  salary INTEGER NOT NULL
);`,
      columns: ['id', 'department_id', 'name', 'email', 'title', 'hired_at', 'salary'],
      rows: data.employees.map((e) => [e.id, e.department_id, e.name, e.email, e.title, e.hired_at, e.salary]),
    },
    {
      name: 'projects',
      create: `CREATE TABLE projects (
  id INTEGER PRIMARY KEY,
  department_id INTEGER NOT NULL REFERENCES departments(id),
  lead_id INTEGER NOT NULL REFERENCES employees(id),
  name TEXT NOT NULL,
  starts_on DATE NOT NULL,
  budget INTEGER NOT NULL
);`,
      columns: ['id', 'department_id', 'lead_id', 'name', 'starts_on', 'budget'],
      rows: data.projects.map((p) => [p.id, p.department_id, p.lead_id, p.name, p.starts_on, p.budget]),
    },
  ]
}

function toSql(tables: TableSpec[]): string {
  const chunks: string[] = tables.map((t) => t.create)
  for (const t of tables) {
    const values = t.rows.map(
      (r) => `  (${r.map((v) => (typeof v === 'number' ? sqlNum(v) : sqlString(String(v)))).join(', ')})`,
    )
    // multi-row INSERTs in chunks of 25 keep each statement readable
    for (let i = 0; i < values.length; i += 25) {
      const slice = values.slice(i, i + 25).join(',\n')
      chunks.push(`INSERT INTO ${t.name} (${t.columns.join(', ')}) VALUES\n${slice};`)
    }
  }
  return chunks.join('\n\n') + '\n'
}

function toCsv(columns: string[], rows: Array<Array<string | number>>): string {
  const esc = (v: string | number): string => {
    const s = String(v)
    if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
      return `"${s.replaceAll('"', '""')}"`
    }
    return s
  }
  return [columns.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n')
}

// ---------------------------------------------------------------- component --

export function RelationalDataTool() {
  const [settings, set] = useToolSettings<RelationalSettings>('relationaldata', DEFAULTS)
  const { dataset, rootCount, children, exportMode } = settings
  const [seed, setSeed] = useState('q2-demo-seed')
  const [copied, setCopied] = useState(false)
  // The millisecond figure differs between the server render and this tab,
  // so it only appears after mount — the repo's deferred-probe pattern.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setMounted(true), 0)
    return () => window.clearTimeout(t)
  }, [])

  const expectedTotal = rootCount * (1 + children + children * children)
  const overBudget = expectedTotal > MAX_TOTAL_ROWS

  const generated = useMemo<{ data: Generated; ms: number } | null>(() => {
    if (overBudget) return null
    const t0 = performance.now()
    const data = dataset === 'shop' ? generateShop(fnv1a(seed), rootCount, children) : generateOrg(fnv1a(seed), rootCount, children)
    return { data, ms: performance.now() - t0 }
  }, [seed, dataset, rootCount, children, overBudget])

  const tables = useMemo<TableSpec[]>(() => {
    if (!generated) return []
    return generated.data.dataset === 'shop' ? shopTables(generated.data) : orgTables(generated.data)
  }, [generated])

  const jsonOut = useMemo(() => {
    if (!generated) return ''
    return JSON.stringify(generated.data, null, 2)
  }, [generated])

  const sqlOut = useMemo(() => {
    if (!generated) return ''
    return toSql(tables)
  }, [generated, tables])

  const csvFiles = useMemo(
    () => tables.map((t) => ({ name: `${t.name}.csv`, blob: new Blob([`\uFEFF${toCsv(t.columns, t.rows)}`], { type: 'text/csv;charset=utf-8' }) })),
    [tables],
  )

  const stats = useMemo(() => {
    if (!generated) return null
    if (generated.data.dataset === 'shop') {
      return [
        { name: 'customers', rows: generated.data.customers.length },
        { name: 'orders', rows: generated.data.orders.length },
        { name: 'line_items', rows: generated.data.line_items.length },
      ]
    }
    return [
      { name: 'departments', rows: generated.data.departments.length },
      { name: 'employees', rows: generated.data.employees.length },
      { name: 'projects', rows: generated.data.projects.length },
    ]
  }, [generated])

  const outputText = exportMode === 'json' ? jsonOut : exportMode === 'sql' ? sqlOut : ''

  const copy = async () => {
    if (!outputText) return
    const ok = await copyWithFeedback(outputText)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  const download = () => {
    if (!outputText) return
    const blob = new Blob([outputText], { type: exportMode === 'json' ? 'application/json' : 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(exportMode === 'json' ? 'relational-dataset.json' : 'relational-dataset.sql', 'relational-dataset'))
  }

  const modeButtons: Array<{ id: ExportMode; label: string }> = [
    { id: 'json', label: 'JSON' },
    { id: 'sql', label: 'SQL' },
    { id: 'csv', label: 'CSV (zip)' },
  ]

  const datasetButtons: Array<{ id: Dataset; label: string }> = [
    { id: 'shop', label: 'Shop (customers → orders → line_items)' },
    { id: 'org', label: 'Org (departments → employees → projects)' },
  ]

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Dataset and export">
          {datasetButtons.map((d) => (
            <button
              key={d.id}
              type="button"
              data-testid={`relational-data-dataset-${d.id}`}
              aria-pressed={dataset === d.id}
              onClick={() => set({ dataset: d.id })}
              className={cn(
                'min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors',
                dataset === d.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {d.label}
            </button>
          ))}
          <div className="ml-auto flex flex-wrap items-center gap-2" role="group" aria-label="Export mode">
            {modeButtons.map((m) => (
              <button
                key={m.id}
                type="button"
                data-testid={`relational-data-export-${m.id}`}
                aria-pressed={exportMode === m.id}
                onClick={() => set({ exportMode: m.id })}
                className={cn(
                  'min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors',
                  exportMode === m.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="relational-data-seed">Seed text</Label>
            <div className="mt-1.5 flex items-center gap-1">
              <Input
                id="relational-data-seed"
                data-testid="relational-data-seed"
                value={seed}
                onChange={(e) => setSeed(e.target.value)}
                className="font-mono text-sm"
                spellCheck={false}
              />
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px] shrink-0" data-testid="relational-data-sample" onClick={() => setSeed('q2-demo-seed')}>
                Try a seed
              </Button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">The same seed always yields the same rows — the hash decides everything.</p>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="relational-data-root-count">Root rows</Label>
              <span className="text-xs tabular-nums text-muted-foreground" data-testid="relational-data-root-count-value">{rootCount}</span>
            </div>
            <Slider
              id="relational-data-root-count"
              data-testid="relational-data-root-count"
              aria-label="Root rows, 5 to 200"
              min={5}
              max={200}
              step={1}
              value={[rootCount]}
              onValueChange={(vals) => set({ rootCount: vals[0] ?? rootCount })}
              className="mt-3"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="relational-data-children">Children per parent</Label>
              <span className="text-xs tabular-nums text-muted-foreground" data-testid="relational-data-children-value">{children}</span>
            </div>
            <Slider
              id="relational-data-children"
              data-testid="relational-data-children"
              aria-label="Children per parent, 1 to 5"
              min={1}
              max={5}
              step={1}
              value={[children]}
              onValueChange={(vals) => set({ children: vals[0] ?? children })}
              className="mt-3"
            />
          </div>
        </div>

        {overBudget ? (
          <p role="alert" data-testid="relational-data-guard" className="mt-4 text-sm text-destructive">
            that sheet would be 20k+ rows — dial the counts down (root {rootCount} × children {children} would be{' '}
            {expectedTotal.toLocaleString('en-US')} rows).
          </p>
        ) : (
          <p className="mt-4 text-xs text-muted-foreground">
            Generated tables stay within foreign-key integrity: every child row points at a parent generated here.
          </p>
        )}

        <PrivacyStrip detail="Rows come from a seeded PRNG (FNV-1a + mulberry32) running in this tab — nothing is fetched or uploaded. Only the dataset choice, the two sliders and the export mode persist in this browser as sow-relationaldata-settings-v1; the tool never stores the data itself, everything runs in this tab." />
      </div>

      {generated && stats && (
        <>
          <p data-testid="relational-data-stats" role="status" aria-live="polite" className="text-sm text-muted-foreground">
            {stats.map((s) => `${s.name} ${s.rows.toLocaleString('en-US')}`).join(' · ')}
            {' '}— generated in {mounted ? `${generated.ms.toFixed(1)} ms` : '…'}
          </p>

          {exportMode !== 'csv' && outputText && (
            <div className="rounded-xl border bg-card">
              <div className="flex items-center gap-2 border-b px-4 py-2.5">
                <h2 className="text-sm font-semibold">{exportMode === 'json' ? 'Relational JSON' : 'SQL (CREATE TABLEs + INSERTs)'}</h2>
                <div className="ml-auto flex gap-2">
                  <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="relational-data-copy" onClick={copy}>
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                  <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="relational-data-download" onClick={download}>
                    <Download className="size-3.5" aria-hidden="true" />
                    {exportMode === 'json' ? 'Download .json' : 'Download .sql'}
                  </Button>
                </div>
              </div>
              <pre
                data-testid="relational-data-output"
                role="status"
                tabIndex={0}
                aria-label="Generated data, scrollable"
                className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
              >{outputText}</pre>
            </div>
          )}

          {exportMode === 'csv' && (
            <div className="rounded-xl border bg-card">
              <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
                <h2 className="text-sm font-semibold">One CSV per table</h2>
                <span className="text-xs text-muted-foreground">{csvFiles.map((f) => f.name).join(', ')}</span>
                <div className="ml-auto">
                  <DownloadAllButton files={csvFiles} archiveName="relational-dataset-csv.zip" />
                </div>
              </div>
              <p className="px-4 py-3 text-xs text-muted-foreground">
                The ZIP button packs all three files; each CSV carries a UTF-8 BOM so spreadsheet apps open it cleanly.
              </p>
            </div>
          )}

          <div data-testid="relational-data-preview" className="grid gap-3 lg:grid-cols-3">
            {tables.map((t) => (
              <div key={t.name} className="rounded-xl border bg-card">
                <div className="border-b px-4 py-2.5">
                  <h3 className="text-sm font-semibold">{t.name}</h3>
                  <p className="text-xs text-muted-foreground">first {Math.min(PREVIEW_ROWS, t.rows.length)} of {t.rows.length.toLocaleString('en-US')} rows</p>
                </div>
                <div className="max-h-96 overflow-y-auto" tabIndex={0} aria-label={`${t.name} preview table, scrollable`}>
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-card">
                      <tr>
                        {t.columns.map((c) => (
                          <th key={c} className="whitespace-nowrap border-b px-3 py-2 text-left text-xs font-semibold">{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows.slice(0, PREVIEW_ROWS).map((r, ri) => (
                        <tr key={ri} className="hover:bg-muted/40">
                          {r.map((v, ci) => (
                            <td key={ci} className="max-w-[160px] truncate border-b px-3 py-1.5 font-mono text-xs">{String(v)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
