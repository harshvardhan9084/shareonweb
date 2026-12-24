'use client'

// Data Dictionary Studio — what each field means, written down where the
// next person can find it: a collection name for the whole set ("orders
// warehouse — the fields we actually have") and an optional owner/contact
// line carried onto the export, then up to twelve datasets — tables,
// collections or sheets, the word does not matter and the page says so —
// each with a free-text name, a one-line description, and up to forty
// fields. A field is a free-text name, a type from a fixed list (text,
// number, boolean, date, enum, id, url, other — each wearing its constant
// dot color), the allowed values as free text ("yes / no", "1–5", "ISO
// country code"), a one-sentence meaning, and an optional note. The page
// never enforces: duplicate field names inside a dataset are flagged amber
// and counted, a field whose meaning was never written is flagged amber
// everywhere it appears ("meaning not written" — the editor row, the live
// tables, the export and the Markdown), and a type left on "other" with no
// allowed-values note lands in a loose-ends line — all counted from the
// data on every render, never blocked. One renderer draws the dictionary
// and feeds every consumer — the live preview, the standalone HTML export
// (zero JavaScript: the header, one section per dataset with its field
// table, the amber counts printed with the sections, and a footer that
// says the file carries no script), the Markdown export (# the collection,
// ## each dataset, one pipe table) and the print pages (A4 landscape —
// field tables need the width) all drink from the same well, so the
// dictionary you look at is the dictionary you get. Storage is this
// browser only, under one localStorage key (kontivo-data-dictionary-v1);
// nothing uploads, nothing syncs; the JSON import validates the whole
// document and refuses by name ("import refused: dataset 1 has no name")
// rather than half-apply. And the page states once what it is not: this
// writes down what fields mean — it does not validate data against them;
// that is JSON Schema Tool's job. The neighbors are named: JSON Schema
// Tool validates machines against a schema, Schema Studio draws database
// tables, Markdown Table Tool shapes one table, SQL Playground runs
// queries — nothing wrote down what each field means for humans; this one
// does.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { BookOpen, Check, Copy, Download, FileJson, FileUp, Plus, Printer, Repeat, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** One field: a name, a type from the fixed list, the allowed values as
 *  free text, a one-sentence meaning, and an optional note. Nothing here
 *  is validated — the dictionary writes meanings down, it does not check
 *  data against them. */
interface Field {
  id: string
  name: string
  type: FieldType
  allowed: string
  meaning: string
  notes: string
}

/** The eight types a field can wear. The dot color is constant per type
 *  across the editor, the live tables, the export and the printout. */
type FieldType = 'text' | 'number' | 'boolean' | 'date' | 'enum' | 'id' | 'url' | 'other'

/** One dataset — table, collection or sheet, the word does not matter —
 *  with its one-line description and its field list. */
interface Dataset {
  id: string
  name: string
  description: string
  fields: Field[]
}

/** The whole persisted shape — storage key, JSON export and import all
 *  agree on it. */
interface DictionaryStore {
  /** The collection name: "orders warehouse — the fields we actually have". */
  name: string
  /** Optional owner/contact line, carried onto the export. */
  contact: string
  datasets: Dataset[]
}

// ---------- the honest math ----------

/** One duplicated name inside a dataset, lowercased for the comparison —
 *  flagged, never blocked: two fields may both say "id" and each keeps
 *  its own row. */
interface DupGroup {
  name: string
  count: number
}

/** Per-dataset arithmetic, computed once so no consumer can drift from
 *  another: the counts feed the header line, the stat grid, the amber
 *  blocks and the export's flag sections. */
interface DatasetMath {
  id: string
  name: string
  fields: number
  /** Fields whose meaning was never written — flagged amber everywhere. */
  missing: Field[]
  /** Fields typed "other" with no allowed-values note — the loose ends. */
  loose: Field[]
  /** Duplicate names within this dataset, lowercased, counted. */
  dups: DupGroup[]
  /** Ids of the fields wearing a duplicated name, for the row flags. */
  dupIds: ReadonlySet<string>
}

interface DictionaryMath {
  perDataset: DatasetMath[]
  totalFields: number
  totalMissing: number
  totalLoose: number
  totalDupFields: number
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-data-dictionary-v1'
const MAX_DATASETS = 12
const MAX_FIELDS = 40

// The fixed type list, each with its constant dot color — the same warm
// family the catalog's sheets wear, no blue, no indigo; amber (#b45309) is
// reserved for the honest flags.
const TYPES: ReadonlyArray<{ key: FieldType; name: string; dot: string }> = [
  { key: 'text', name: 'text', dot: '#57534e' },
  { key: 'number', name: 'number', dot: '#33604a' },
  { key: 'boolean', name: 'boolean', dot: '#7a3b52' },
  { key: 'date', name: 'date', dot: '#2f5d68' },
  { key: 'enum', name: 'enum', dot: '#a14536' },
  { key: 'id', name: 'id', dot: '#8b5e2a' },
  { key: 'url', name: 'url', dot: '#b06a3b' },
  { key: 'other', name: 'other', dot: '#6f6455' },
]
const TYPE_KEYS: FieldType[] = TYPES.map((t) => t.key)

function isFieldType(v: unknown): v is FieldType {
  return typeof v === 'string' && (TYPE_KEYS as readonly string[]).includes(v)
}

function typeMeta(t: FieldType): { key: FieldType; name: string; dot: string } {
  return TYPES.find((x) => x.key === t) ?? TYPES[TYPES.length - 1]
}

// The dictionary's fixed look: the house paper ground, ink text, one green
// accent — not a theme panel on purpose; the brief is the reference sheet.
const DD_BG = '#fbf7ee'
const DD_TEXT = '#241c11'
const DD_MUTED = '#6f6455'
const DD_ACCENT = '#33604a'
const DD_EDGE = 'rgba(36,28,17,.14)'
const AMBER = '#b45309'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'data-dictionary-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'data-dictionary-print-root'

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes.
 *  Every user-typed string passes through this before it reaches the
 *  export document — no exceptions. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Markdown table cells: pipes are the grammar, so a typed pipe is escaped
 *  and the cell stays one cell. */
function mdCell(s: string): string {
  return s.trim().replace(/\|/g, '\\|')
}

function fieldNameOf(f: Field): string {
  return f.name.trim() || 'unnamed field'
}

function datasetNameOf(d: Dataset): string {
  return d.name.trim() || 'Unnamed dataset'
}

function newField(): Field {
  return { id: mkId(), name: '', type: 'text', allowed: '', meaning: '', notes: '' }
}

/** Per-dataset arithmetic over what was typed — duplicates lowercased and
 *  counted, meanings-missing and loose-ends listed as the fields they are. */
function computeDatasetMath(d: Dataset): DatasetMath {
  const counts = new Map<string, number>()
  for (const f of d.fields) {
    const n = f.name.trim().toLowerCase()
    if (n === '') continue
    counts.set(n, (counts.get(n) ?? 0) + 1)
  }
  const dups: DupGroup[] = []
  for (const [name, count] of counts) {
    if (count > 1) dups.push({ name, count })
  }
  const dupIds = new Set<string>(
    d.fields
      .filter((f) => {
        const n = f.name.trim().toLowerCase()
        return n !== '' && (counts.get(n) ?? 0) > 1
      })
      .map((f) => f.id),
  )
  return {
    id: d.id,
    name: d.name,
    fields: d.fields.length,
    missing: d.fields.filter((f) => f.meaning.trim() === ''),
    loose: d.fields.filter((f) => f.type === 'other' && f.allowed.trim() === ''),
    dups,
    dupIds,
  }
}

function computeMath(datasets: Dataset[]): DictionaryMath {
  const perDataset = datasets.map(computeDatasetMath)
  return {
    perDataset,
    totalFields: perDataset.reduce((a, m) => a + m.fields, 0),
    totalMissing: perDataset.reduce((a, m) => a + m.missing.length, 0),
    totalLoose: perDataset.reduce((a, m) => a + m.loose.length, 0),
    totalDupFields: perDataset.reduce((a, m) => a + m.dupIds.size, 0),
  }
}

// ---------- the renderer: one renderer, every consumer ----------
// ddCss(), headerMarkup(), amberMarkup(), fieldsTableMarkup(),
// sectionMarkup(), docBodyMarkup() and buildDictionaryDocument() are the
// single source for what this dictionary is — the live preview, the
// exported file and the print pages all render their output, so nothing
// about a field is ever implemented twice and the file cannot drift from
// the panel.

function ddCss(root: string, prefix = ''): string {
  return [
    `${root}{box-sizing:border-box;margin:0;padding:2.4rem 1.9rem;background:${DD_BG};color:${DD_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.dd-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${DD_ACCENT}}`,
    `${prefix}.dd-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.dd-rule{width:4rem;height:3px;border-radius:999px;background:${DD_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.dd-stance{margin:.4rem 0 0;font-size:.85rem;color:${DD_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.dd-section-title{margin:1.6rem 0 .7rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${DD_EDGE};page-break-after:avoid}`,
    `${prefix}.dd-desc{margin:0 0 1rem;font-size:.95rem;color:${DD_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.dd-table-wrap{overflow-x:auto}`,
    `${prefix}.dd-table{width:100%;min-width:44rem;border-collapse:collapse;font-size:.9rem;margin:0 0 1.1rem}`,
    `${prefix}.dd-table th{text-align:left;font-size:.68rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:${DD_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.dd-table td{padding:.38rem .55rem;border-bottom:1px solid ${DD_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.dd-table tr{page-break-inside:avoid}`,
    `${prefix}.dd-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.4rem;vertical-align:baseline}`,
    `${prefix}.dd-muted{color:${DD_MUTED}}${prefix}.dd-written{color:${AMBER};font-style:italic}`,
    `${prefix}.dd-flag{margin:.2rem 0 .9rem;padding:.55rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.dd-flag p{margin:.2rem 0}${prefix}.dd-flag p:first-child{margin-top:0}${prefix}.dd-flag p:last-child{margin-bottom:0}`,
    `${prefix}.dd-empty{margin:.6rem 0;font-size:.9rem;color:${DD_MUTED};font-style:italic}`,
    `${prefix}.dd-contact{margin:0 0 1rem;font-size:.9rem;color:${DD_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.dd-foot{margin:1.6rem 0 2.5rem;padding-top:1rem;border-top:1px solid ${DD_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${DD_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The cover: the collection name as typed, the counts — datasets, fields,
 *  meanings not written, loose ends — and the stance line that says what
 *  this document is not. */
function headerMarkup(store: DictionaryStore, math: DictionaryMath): string {
  const bits = [
    `${store.datasets.length} ${store.datasets.length === 1 ? 'dataset' : 'datasets'}`,
    `${math.totalFields} ${math.totalFields === 1 ? 'field' : 'fields'}`,
  ]
  if (math.totalMissing > 0) bits.push(`${math.totalMissing} meaning${math.totalMissing === 1 ? '' : 's'} not written`)
  if (math.totalLoose > 0) bits.push(`${math.totalLoose} loose end${math.totalLoose === 1 ? '' : 's'}`)
  return [
    '<header class="dd-cover">',
    `<p class="dd-kicker">Data dictionary \u00B7 ${bits.join(' \u00B7 ')}</p>`,
    `<h1 class="dd-cover-title">${escapeHtml(store.name.trim() || 'Data dictionary')}</h1>`,
    '<div class="dd-rule" aria-hidden="true"></div>',
    '<p class="dd-stance">What each field means, written down \u2014 not a validator: JSON Schema Tool is the one that checks data against a schema.</p>',
    '</header>',
  ].join('\n')
}

/** The amber block printed with a dataset's section: the duplicates, the
 *  meanings nobody wrote, and the loose ends — counted, never blocked. */
function amberMarkup(dm: DatasetMath): string {
  const lines: string[] = []
  for (const d of dm.dups) {
    lines.push(
      `<p class="dd-flag-line">${d.count} fields say \u201C${escapeHtml(d.name)}\u201D \u2014 duplicates are counted, never blocked.</p>`,
    )
  }
  if (dm.missing.length > 0) {
    lines.push(`<p class="dd-flag-line">${dm.missing.length} ${dm.missing.length === 1 ? 'field has' : 'fields have'} no meaning written:</p>`)
    for (const f of dm.missing) {
      lines.push(`<p class="dd-flag-line">\u201C${escapeHtml(fieldNameOf(f))}\u201D \u2014 meaning not written.</p>`)
    }
  }
  if (dm.loose.length > 0) {
    lines.push(
      `<p class="dd-flag-line">${dm.loose.length} loose end${dm.loose.length === 1 ? '' : 's'} \u2014 typed \u201Cother\u201D with no allowed-values note:</p>`,
    )
    for (const f of dm.loose) {
      lines.push(`<p class="dd-flag-line">\u201C${escapeHtml(fieldNameOf(f))}\u201D \u2014 a loose end, waiting for a type or an allowed list.</p>`)
    }
  }
  if (lines.length === 0) return ''
  return `<div class="dd-flag">${lines.join('\n')}</div>`
}

/** One dataset's field table: field, type (with its constant dot), allowed
 *  values, meaning, notes. A duplicated name carries its "(duplicate)"
 *  mark; an unwritten meaning prints "meaning not written" in amber — the
 *  same flags the editor row wears. */
function fieldsTableMarkup(d: Dataset, dm: DatasetMath): string {
  if (d.fields.length === 0) {
    return '<p class="dd-empty">No fields yet \u2014 the table starts with its first row.</p>'
  }
  const rows = d.fields
    .map((f) => {
      const t = typeMeta(f.type)
      const dup = dm.dupIds.has(f.id)
      const nameCell = `${dup ? `<span class="dd-written">${escapeHtml(fieldNameOf(f))}</span> <span class="dd-muted">(duplicate)</span>` : escapeHtml(fieldNameOf(f))}`
      const allowedCell = f.allowed.trim() === '' ? '<span class="dd-muted">\u2014</span>' : escapeHtml(f.allowed.trim())
      const meaningCell =
        f.meaning.trim() === ''
          ? '<span class="dd-written">meaning not written</span>'
          : escapeHtml(f.meaning.trim())
      const notesCell = f.notes.trim() === '' ? '<span class="dd-muted">\u2014</span>' : escapeHtml(f.notes.trim())
      return `<tr><td>${nameCell}</td><td><span class="dd-dot" style="background:${t.dot}" aria-hidden="true"></span>${t.name}</td><td>${allowedCell}</td><td>${meaningCell}</td><td>${notesCell}</td></tr>`
    })
    .join('')
  return [
    '<div class="dd-table-wrap">',
    '<table class="dd-table"><thead><tr><th scope="col">Field</th><th scope="col">Type</th><th scope="col">Allowed</th><th scope="col">Meaning</th><th scope="col">Notes</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    '</table></div>',
  ].join('\n')
}

function sectionMarkup(d: Dataset, dm: DatasetMath, index: number): string {
  return [
    '<section class="dd-section">',
    `<h2 class="dd-section-title">${index + 1} \u00B7 ${escapeHtml(datasetNameOf(d))}</h2>`,
    d.description.trim() ? `<p class="dd-desc">${escapeHtml(d.description.trim())}</p>` : '',
    amberMarkup(dm),
    fieldsTableMarkup(d, dm),
    '</section>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

function docBodyMarkup(store: DictionaryStore, math: DictionaryMath): string {
  return [
    headerMarkup(store, math),
    store.datasets.map((d, i) => sectionMarkup(d, math.perDataset[i], i)).join('\n'),
    store.contact.trim() ? `<p class="dd-contact">${escapeHtml(store.contact.trim())}</p>` : '',
    '<footer class="dd-foot"><span>Built with ShareOnWeb&#8217;s Data Dictionary Studio</span><span>This file carries no JavaScript.</span></footer>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the header, one
// section per dataset with its field table and its amber counts, the
// footer contact — and zero JavaScript, because a dictionary's navigation
// is scrolling, which is what pages do without script. The print block
// inside the file lays one dataset per A4 landscape page for anyone who
// prints the export directly.
function buildDictionaryDocument(store: DictionaryStore, math: DictionaryMath): string {
  const title = escapeHtml(store.name.trim() || 'Data dictionary')
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.dd-root{max-width:52rem;width:100%}',
    ddCss('.dd-root', '.dd-root '),
    '@media print{.dd-section{page-break-after:always}.dd-section:last-of-type{page-break-after:auto}.dd-table-wrap{overflow:visible}.dd-table tr{page-break-inside:avoid}}',
    '@page{size:A4 landscape;margin:10mm 12mm}',
    '</style></head><body><main class="dd-root">',
    docBodyMarkup(store, math),
    '</main></body></html>',
  ].join('\n')
}

// The Markdown: "# the collection name", then per dataset "## name — one-
// line description" and one pipe table — field, type, allowed, meaning,
// notes. The same amber marks travel: an unwritten meaning prints
// "*(meaning not written)*" and a duplicated name carries "*(duplicate)*".
// Typed pipes are escaped so the table stays a table.
function buildMarkdown(store: DictionaryStore, math: DictionaryMath): string {
  const out: string[] = []
  out.push(`# ${store.name.trim() || 'Data dictionary'}`)
  const contact = store.contact.trim()
  if (contact !== '') {
    out.push('', contact)
  }
  for (let i = 0; i < store.datasets.length; i++) {
    const d = store.datasets[i]
    const dm = math.perDataset[i]
    const desc = d.description.trim()
    out.push('', `## ${datasetNameOf(d)}${desc !== '' ? ` \u2014 ${desc}` : ''}`)
    if (d.fields.length === 0) {
      out.push('', '_No fields yet._')
      continue
    }
    out.push('', '| field | type | allowed | meaning | notes |', '| --- | --- | --- | --- | --- |')
    for (const f of d.fields) {
      const dup = dm.dupIds.has(f.id)
      const nameCell = mdCell(f.name) === '' ? 'unnamed' : `${mdCell(f.name)}${dup ? ' *(duplicate)*' : ''}`
      const meaningCell = f.meaning.trim() === '' ? '*(meaning not written)*' : mdCell(f.meaning)
      out.push(`| ${nameCell} | ${f.type} | ${mdCell(f.allowed)} | ${meaningCell} | ${mdCell(f.notes)} |`)
    }
  }
  return out.join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate the shape, drop what doesn't
 *  validate, clamp the counts to their caps — an unknown type becomes
 *  "other" and the field stays, because the meaning it carries still
 *  matters. A document that isn't the dictionary's shape at all returns
 *  null and the sample fills in, silently. (The JSON import is the strict
 *  door: it refuses by name.) */
function loadStored(): DictionaryStore | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const o = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown, cap: number): string => (typeof v === 'string' ? v.slice(0, cap) : '')
    const list = (v: unknown, cap: number): Record<string, unknown>[] => (Array.isArray(v) ? (v as unknown[]).filter(isObj).slice(0, cap) : [])
    return {
      name: str(o.name, 120),
      contact: str(o.contact, 160),
      datasets: list(o.datasets, MAX_DATASETS).map((rd) => ({
        id: str(rd.id, 64) || mkId(),
        name: str(rd.name, 60),
        description: str(rd.description, 120),
        fields: list(rd.fields, MAX_FIELDS).map((rf) => ({
          id: str(rf.id, 64) || mkId(),
          name: str(rf.name, 60),
          type: isFieldType(rf.type) ? rf.type : 'other',
          allowed: str(rf.allowed, 120),
          meaning: str(rf.meaning, 200),
          notes: str(rf.notes, 200),
        })),
      })),
    }
  } catch {
    return null
  }
}

// ---------- the strict door: JSON import ----------

type ImportResult = { ok: true; store: DictionaryStore; fieldCount: number } | { ok: false; defect: string }

/**
 * The whole shape is checked before anything applies: collection name,
 * contact, every dataset, every field. The first defect refuses the file —
 * the defect is named precisely enough to fix ("dataset 1 has no name") —
 * and nothing is ever applied half-way.
 */
function validateImport(parsed: unknown): ImportResult {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, defect: 'the file has no data dictionary at the top \u2014 it is not an object' }
  }
  const o = parsed as Record<string, unknown>
  if (typeof o.name !== 'string') return { ok: false, defect: 'the collection has no name' }
  if (typeof o.contact !== 'string') return { ok: false, defect: 'the contact line is not text' }
  if (!Array.isArray(o.datasets)) return { ok: false, defect: 'datasets is missing or not a list' }
  if (o.datasets.length > MAX_DATASETS) {
    return { ok: false, defect: `${o.datasets.length} datasets is past the cap of ${MAX_DATASETS}` }
  }
  let fieldCount = 0
  const datasets: Dataset[] = []
  for (let i = 0; i < o.datasets.length; i++) {
    const rds = o.datasets[i]
    if (typeof rds !== 'object' || rds === null || Array.isArray(rds)) {
      return { ok: false, defect: `dataset ${i + 1} is not a dataset` }
    }
    const d = rds as Record<string, unknown>
    if (typeof d.name !== 'string') return { ok: false, defect: `dataset ${i + 1} has no name` }
    if (typeof d.description !== 'string') return { ok: false, defect: `dataset ${i + 1} has a description that is not text` }
    if (!Array.isArray(d.fields)) return { ok: false, defect: `dataset ${i + 1} has no field list` }
    if (d.fields.length > MAX_FIELDS) {
      return { ok: false, defect: `dataset ${i + 1} holds ${d.fields.length} fields, past the cap of ${MAX_FIELDS}` }
    }
    const fields: Field[] = []
    for (let j = 0; j < d.fields.length; j++) {
      const rf = d.fields[j]
      if (typeof rf !== 'object' || rf === null || Array.isArray(rf)) {
        return { ok: false, defect: `dataset ${i + 1} field ${j + 1} is not a field` }
      }
      const f = rf as Record<string, unknown>
      if (typeof f.name !== 'string') return { ok: false, defect: `dataset ${i + 1} field ${j + 1} has no name text` }
      if (!isFieldType(f.type)) {
        return {
          ok: false,
          defect: `dataset ${i + 1} field ${j + 1} has no type from the list (text, number, boolean, date, enum, id, url, other)`,
        }
      }
      for (const key of ['allowed', 'meaning', 'notes'] as const) {
        if (typeof f[key] !== 'string') return { ok: false, defect: `dataset ${i + 1} field ${j + 1} has a ${key} that is not text` }
      }
      fields.push({
        id: typeof f.id === 'string' && f.id !== '' ? f.id.slice(0, 64) : mkId(),
        name: (f.name as string).slice(0, 60),
        type: f.type,
        allowed: (f.allowed as string).slice(0, 120),
        meaning: (f.meaning as string).slice(0, 200),
        notes: (f.notes as string).slice(0, 200),
      })
    }
    fieldCount += fields.length
    datasets.push({
      id: typeof d.id === 'string' && d.id !== '' ? d.id.slice(0, 64) : mkId(),
      name: (d.name as string).slice(0, 60),
      description: (d.description as string).slice(0, 120),
      fields,
    })
  }
  return {
    ok: true,
    store: {
      name: (o.name as string).slice(0, 120),
      contact: (o.contact as string).slice(0, 160),
      datasets,
    },
    fieldCount,
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  ddCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:42rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header and one
// dataset per page — the browser's own dialog turns that into the PDF.
// A4 LANDSCAPE on purpose: field tables need the width.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  `#${PRINT_ROOT} .dd-section{page-break-after:always}`,
  `#${PRINT_ROOT} .dd-section:last-of-type{page-break-after:auto}`,
  `#${PRINT_ROOT} .dd-table-wrap{overflow:visible}`,
  `#${PRINT_ROOT} .dd-cover-title{font-size:18pt}`,
  `#${PRINT_ROOT} .dd-section-title{font-size:13pt}`,
  `#${PRINT_ROOT} .dd-table{font-size:8.5pt}`,
  `#${PRINT_ROOT} .dd-table th{font-size:7pt}`,
  '}',
  '@page{size:A4 landscape;margin:10mm 12mm}',
  ddCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// The tool's own documentation: the orders dataset carries the six fields
// the brief names — an enum with its allowed list, an id, a receipt url, a
// number total, a paid_at date — and one field ("meta") that nobody ever
// wrote down: its meaning is empty and its type sits on "other" with no
// allowed values, so the amber counts visibly differ from zero and the
// loose-ends line has something to say. The customers dataset is small and
// complete, so the contrast reads at a glance.
function sampleStore(): DictionaryStore {
  return {
    name: 'The orders warehouse — the fields we actually have',
    contact: 'Owner: the data team — ask before renaming a field someone queries.',
    datasets: [
      {
        id: 'dd-sample-orders',
        name: 'orders',
        description: 'Every purchase, from checkout to refund.',
        fields: [
          {
            id: 'dd-f-orders-id',
            name: 'id',
            type: 'id',
            allowed: 'ULID, unique per order',
            meaning: 'The order’s one identifier across every system that touches it.',
            notes: '',
          },
          {
            id: 'dd-f-orders-status',
            name: 'status',
            type: 'enum',
            allowed: 'draft / paid / refunded',
            meaning: 'Where the order stands in its life, from checkout to money back.',
            notes: 'Only the three values — nothing else is ever written here.',
          },
          {
            id: 'dd-f-orders-total',
            name: 'total',
            type: 'number',
            allowed: '0 and up, two decimals',
            meaning: 'The grand total charged, tax and shipping included.',
            notes: '',
          },
          {
            id: 'dd-f-orders-paid-at',
            name: 'paid_at',
            type: 'date',
            allowed: 'ISO 8601, UTC',
            meaning: 'When payment actually settled — empty until it does.',
            notes: '',
          },
          {
            id: 'dd-f-orders-receipt-url',
            name: 'receipt_url',
            type: 'url',
            allowed: 'https:// only',
            meaning: 'The signed receipt PDF; the link dies after a year.',
            notes: '',
          },
          {
            id: 'dd-f-orders-meta',
            name: 'meta',
            type: 'other',
            allowed: '',
            meaning: '',
            notes: 'Nobody wrote this one down yet — the amber flags below are the point.',
          },
        ],
      },
      {
        id: 'dd-sample-customers',
        name: 'customers',
        description: 'People who bought, one row each.',
        fields: [
          {
            id: 'dd-f-customers-id',
            name: 'id',
            type: 'id',
            allowed: 'ULID, unique per person',
            meaning: 'The person’s key in every system that talks to the warehouse.',
            notes: '',
          },
          {
            id: 'dd-f-customers-email',
            name: 'email',
            type: 'text',
            allowed: 'one per person, unique',
            meaning: 'Where receipts go — and the login, until SSO arrives.',
            notes: '',
          },
          {
            id: 'dd-f-customers-joined-at',
            name: 'joined_at',
            type: 'date',
            allowed: 'ISO 8601, UTC',
            meaning: 'When the account was created.',
            notes: '',
          },
        ],
      },
    ],
  }
}

// ---------- small shared pieces ----------

function TextField({ id, label, value, onChange, placeholder, max, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string; max: number; hint?: string }) {
  return (
    // min-w-0: a grid child shrinks to the track instead of pushing the card
    // past the viewport with the input's intrinsic size (the 375px bug).
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={max} className="mt-1.5" />
      {hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground" aria-label={label} onClick={onClick}>
      {children}
    </Button>
  )
}

function Stat({ label, value, amber }: { label: string; value: number; amber?: boolean }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('text-2xl font-bold tabular-nums', amber && 'text-amber-600')}>{value}</p>
    </div>
  )
}

// ---------- the tool ----------

export function DataDictionaryTool() {
  // Empty everything on both server and client for the first render; the
  // stored dictionary arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the dictionary is never less than whole.
  const [state, setState] = useState<DictionaryStore>({ name: '', contact: '', datasets: [] })
  const [sel, setSel] = useState(0)
  const [copiedHtml, setCopiedHtml] = useState(false)
  const [copiedMd, setCopiedMd] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty
  // dictionary.
  const skipSaveRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [state, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a dictionary is only
  // seeded from storage when the key actually holds one — otherwise the
  // sample fills in (first visit only; a saved dictionary always wins).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      setState(stored ?? sampleStore())
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // One math for every consumer — the top counts line, the stat grid, the
  // amber blocks, the preview, the exports and the print pages all read
  // these same numbers, counted from the data on every render.
  const math = useMemo(() => computeMath(state.datasets), [state.datasets])

  // The clamp: deletes and imports can leave sel pointing past the end, and
  // the switcher never does.
  const selIdx = Math.min(sel, state.datasets.length - 1)
  const current = selIdx >= 0 ? state.datasets[selIdx] : undefined
  const currentMath = current ? math.perDataset[selIdx] : undefined

  const hasContent = state.datasets.length > 0 || state.name.trim() !== '' || state.contact.trim() !== ''

  // The amber lines the math card lists by name: duplicates, meanings not
  // written, loose ends — one line each, dataset-prefixed.
  const amberLines = useMemo(() => {
    const out: Array<{ key: string; text: string }> = []
    for (let i = 0; i < math.perDataset.length; i++) {
      const dm = math.perDataset[i]
      const label = `${i + 1} \u00B7 ${dm.name.trim() || 'unnamed dataset'}`
      for (const d of dm.dups) {
        out.push({
          key: `${dm.id}-dup-${d.name}`,
          text: `${label}: ${d.count} ${d.count === 1 ? 'field says' : 'fields say'} \u201C${d.name}\u201D \u2014 counted, never blocked.`,
        })
      }
      for (const f of dm.missing) {
        out.push({ key: `${dm.id}-missing-${f.id}`, text: `${label}: \u201C${fieldNameOf(f)}\u201D \u2014 meaning not written.` })
      }
      for (const f of dm.loose) {
        out.push({
          key: `${dm.id}-loose-${f.id}`,
          text: `${label}: \u201C${fieldNameOf(f)}\u201D is a loose end \u2014 typed \u201Cother\u201D with no allowed-values note.`,
        })
      }
    }
    return out
  }, [math])

  const patchHeader = (patch: Partial<Pick<DictionaryStore, 'name' | 'contact'>>) => setState((s) => ({ ...s, ...patch }))

  const patchDataset = (id: string, patch: Partial<Pick<Dataset, 'name' | 'description'>>) =>
    setState((s) => ({ ...s, datasets: s.datasets.map((d) => (d.id === id ? { ...d, ...patch } : d)) }))

  const patchField = (dsId: string, fId: string, patch: Partial<Omit<Field, 'id'>>) =>
    setState((s) => ({
      ...s,
      datasets: s.datasets.map((d) => (d.id === dsId ? { ...d, fields: d.fields.map((f) => (f.id === fId ? { ...f, ...patch } : f)) } : d)),
    }))

  const addDataset = () => {
    if (state.datasets.length >= MAX_DATASETS) {
      toast.error(`The cap is ${MAX_DATASETS} datasets \u2014 twelve is what one dictionary holds, and this one is full`)
      return
    }
    const d: Dataset = { id: mkId(), name: '', description: '', fields: [] }
    setState((s) => ({ ...s, datasets: [...s.datasets, d] }))
    setSel(state.datasets.length)
  }

  // Deleting a dataset takes its fields — the toast says how many went.
  // Reached one-click for an empty dataset, two-step (below) when it holds
  // fields.
  const eraseDataset = (id: string) => {
    const gone = state.datasets.find((d) => d.id === id)
    if (!gone) return
    const count = gone.fields.length
    const name = gone.name.trim() !== '' ? `\u201C${gone.name.trim()}\u201D` : 'The unnamed dataset'
    setState((s) => ({ ...s, datasets: s.datasets.filter((d) => d.id !== id) }))
    toast.success(`${name} erased \u2014 ${count === 0 ? 'no fields went with it' : `${count} ${count === 1 ? 'field' : 'fields'} went with it`}`)
  }

  const addField = () => {
    if (!current) return
    if (current.fields.length >= MAX_FIELDS) {
      toast.error(`The cap is ${MAX_FIELDS} fields per dataset \u2014 this one is full`)
      return
    }
    setState((s) => ({
      ...s,
      datasets: s.datasets.map((d) => (d.id === current.id ? { ...d, fields: [...d.fields, newField()] } : d)),
    }))
  }

  const removeField = (dsId: string, fId: string) => {
    setState((s) => ({
      ...s,
      datasets: s.datasets.map((d) => (d.id === dsId ? { ...d, fields: d.fields.filter((f) => f.id !== fId) } : d)),
    }))
    toast('Field deleted')
  }

  const wipeAll = () => {
    const erasedDatasets = state.datasets.length
    const erasedFields = math.totalFields
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setState({ name: '', contact: '', datasets: [] })
    setSel(0)
    toast.info(
      `Cleared \u2014 ${erasedDatasets} ${erasedDatasets === 1 ? 'dataset' : 'datasets'} and ${erasedFields} ${erasedFields === 1 ? 'field' : 'fields'} erased from this browser`,
    )
  }

  const loadSample = () => {
    setState(sampleStore())
    setSel(0)
    toast.info('The sample dictionary is on the page \u2014 it replaced whatever was here')
  }

  const onImportFile = async (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    let raw: unknown
    try {
      raw = JSON.parse(await file.text())
    } catch {
      toast.error(`import refused: \u201C${file.name}\u201D is not valid JSON`)
      return
    }
    const res = validateImport(raw)
    if (!res.ok) {
      toast.error(`import refused: ${res.defect}`)
      return
    }
    const n = res.store.datasets.length
    setState(res.store)
    setSel(0)
    toast.success(
      n === 0
        ? 'Imported an empty dictionary \u2014 it replaced what was here'
        : `Imported \u2014 ${n} ${n === 1 ? 'dataset' : 'datasets'}, ${res.fieldCount} ${res.fieldCount === 1 ? 'field' : 'fields'} \u2014 it replaced what was here`,
    )
  }

  // One renderer, two consumers: the preview injects the same sections the
  // export writes, and the export writes the very same functions' output
  // into the standalone document.
  const docBody = useMemo(() => (hasContent ? docBodyMarkup(state, math) : ''), [state, math, hasContent])
  const exportHtml = useMemo(() => (hasContent ? buildDictionaryDocument(state, math) : ''), [state, math, hasContent])
  const exportMd = useMemo(() => (hasContent ? buildMarkdown(state, math) : ''), [state, math, hasContent])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'data-dictionary.html')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasContent) return
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopiedHtml(true)
      window.setTimeout(() => setCopiedHtml(false), 1600)
    }
  }

  const downloadMd = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportMd], { type: 'text/markdown;charset=utf-8' }), 'data-dictionary.md')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyMd = async () => {
    if (!hasContent) return
    const ok = await copyWithFeedback(exportMd)
    if (ok) {
      setCopiedMd(true)
      window.setTimeout(() => setCopiedMd(false), 1600)
    }
  }

  const exportJson = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' }), 'data-dictionary.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="data-dictionary-sample">
            <Repeat className="size-4" aria-hidden="true" /> Load the sample dictionary
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground" data-testid="data-dictionary-counts">
              {state.datasets.length} {state.datasets.length === 1 ? 'dataset' : 'datasets'} &middot; {math.totalFields}{' '}
              {math.totalFields === 1 ? 'field' : 'fields'}
              {math.totalMissing > 0 && ` \u00B7 ${math.totalMissing} meaning${math.totalMissing === 1 ? '' : 's'} not written`}
              {math.totalLoose > 0 && ` \u00B7 ${math.totalLoose} loose end${math.totalLoose === 1 ? '' : 's'}`}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question={`Erase the data dictionary \u2014 ${state.datasets.length} ${state.datasets.length === 1 ? 'dataset' : 'datasets'} and ${math.totalFields} ${math.totalFields === 1 ? 'field' : 'fields'}?`}
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="data-dictionary-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="data-dictionary-header">
            <p className="text-xs font-medium text-muted-foreground">The header</p>
            <div className="mt-3 space-y-3">
              <TextField
                id="dd-f-name"
                label="Collection name (free text)"
                hint="What this set of fields is — the export prints it as typed."
                value={state.name}
                onChange={(v) => patchHeader({ name: v })}
                placeholder="orders warehouse — the fields we actually have"
                max={120}
              />
              <TextField
                id="dd-f-contact"
                label="Owner / contact (optional)"
                hint="Carried onto the export’s footer."
                value={state.contact}
                onChange={(v) => patchHeader({ contact: v })}
                placeholder="The data team — ask before renaming a field someone queries"
                max={160}
              />
              {/* The one "what this is not" statement: written meanings, not
                  validation — JSON Schema Tool is the one that checks data. */}
              <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                What this page is not: a validator. It writes down what each field means &mdash; it never checks data against
                those meanings. JSON Schema Tool is the one that validates machines against a schema.
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="data-dictionary-datasets">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The datasets</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {state.datasets.length} of {MAX_DATASETS}
              </p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Tables, collections, sheets &mdash; the word does not matter; each is a dataset with its own fields. Up to {MAX_DATASETS},
              and the switcher picks whose fields you are editing.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Dataset switcher">
              {state.datasets.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSel(i)}
                  aria-pressed={i === selIdx}
                  className={cn(
                    'flex min-h-11 max-w-full items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
                    i === selIdx
                      ? 'border-foreground/30 bg-foreground text-primary-foreground'
                      : 'border-input bg-background text-muted-foreground hover:bg-muted/60',
                  )}
                >
                  <span className="max-w-[9rem] truncate">{d.name.trim() || 'Untitled'}</span>
                  <span className="tabular-nums opacity-70">{d.fields.length}</span>
                </button>
              ))}
              <Button type="button" variant="outline" size="sm" className="min-h-11 gap-1.5 px-3 text-xs" onClick={addDataset} aria-label="Add a dataset">
                <Plus className="size-4" aria-hidden="true" /> Add a dataset
              </Button>
            </div>
            {current ? (
              <div className="mt-4 border-t pt-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">Dataset {selIdx + 1} &mdash; name and description</p>
                  {current.fields.length > 0 ? (
                    <TwoStepClear
                      question={`Erase ${current.name.trim() !== '' ? `\u201C${current.name.trim()}\u201D` : 'this unnamed dataset'} and its ${current.fields.length} ${current.fields.length === 1 ? 'field' : 'fields'}?`}
                      onErase={() => eraseDataset(current.id)}
                      testId="data-dictionary-erase-dataset"
                      trigger={<><Trash2 className="size-4" aria-hidden="true" /> Erase the dataset</>}
                    />
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-11 text-muted-foreground sm:h-9"
                      onClick={() => eraseDataset(current.id)}
                      data-testid="data-dictionary-erase-dataset-empty"
                    >
                      <Trash2 className="size-4" aria-hidden="true" /> Erase the dataset
                    </Button>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                  <TextField
                    id={`dd-name-${current.id}`}
                    label="Name"
                    value={current.name}
                    onChange={(v) => patchDataset(current.id, { name: v })}
                    placeholder="orders"
                    max={60}
                  />
                  <TextField
                    id={`dd-desc-${current.id}`}
                    label="One-line description"
                    hint="Carried under the dataset’s heading on the export."
                    value={current.description}
                    onChange={(v) => patchDataset(current.id, { description: v })}
                    placeholder="Every purchase, from checkout to refund"
                    max={120}
                  />
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No datasets yet &mdash; add one to start its field list.</p>
            )}
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="data-dictionary-fields">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">The fields &mdash; {current.name.trim() || 'this dataset'}</p>
                <p className="text-xs tabular-nums text-muted-foreground">
                  {current.fields.length} of {MAX_FIELDS}
                </p>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                A field is a name, a type from the fixed list (each type wears its constant dot), the allowed values as free
                text &mdash; &ldquo;yes / no&rdquo;, &ldquo;1&ndash;5&rdquo;, &ldquo;ISO country code&rdquo; &mdash; a one-sentence meaning, and an
                optional note. Two fields may share a name and a meaning may stay unwritten &mdash; flagged amber below, counted, never blocked.
              </p>
              {currentMath && currentMath.dups.length > 0 && (
                <div
                  className="mt-3 rounded-lg border border-[#b45309]/40 bg-[#b45309]/5 px-3 py-2 text-xs leading-relaxed text-[#b45309]"
                  aria-live="polite"
                >
                  {currentMath.dups.map((d) => (
                    <p key={d.name}>
                      {d.count} {d.count === 1 ? 'field says' : 'fields say'} &ldquo;{d.name}&rdquo; &mdash; duplicates are counted, never blocked.
                    </p>
                  ))}
                </div>
              )}
              {current.fields.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No fields yet &mdash; add one below or load the sample dictionary.</p>
              ) : (
                <div className="mt-3 max-h-[46rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {current.fields.map((f, i) => {
                    const t = typeMeta(f.type)
                    const dup = currentMath ? currentMath.dupIds.has(f.id) : false
                    const noMeaning = f.meaning.trim() === ''
                    const loose = f.type === 'other' && f.allowed.trim() === ''
                    const dsLabel = current.name.trim() || 'this dataset'
                    return (
                      <div key={f.id} className="rounded-lg border bg-background p-2.5">
                        <div className="flex items-start gap-1.5">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Input
                                value={f.name}
                                onChange={(ev) => patchField(current.id, f.id, { name: ev.target.value.slice(0, 60) })}
                                placeholder={`Field ${i + 1} \u2014 e.g. \u201Cstatus\u201D`}
                                maxLength={60}
                                aria-label={`Name for field ${i + 1} of ${dsLabel}`}
                                className={cn('min-w-0 flex-1 font-mono text-xs', dup && 'border-amber-500/60')}
                              />
                              <span className="flex shrink-0 items-center gap-1.5">
                                <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: t.dot }} aria-hidden="true" />
                                <select
                                  value={f.type}
                                  onChange={(ev) => patchField(current.id, f.id, { type: ev.target.value as FieldType })}
                                  aria-label={`Type for field ${i + 1} of ${dsLabel}`}
                                  className={SELECT_CLS}
                                >
                                  {TYPES.map((tt) => (
                                    <option key={tt.key} value={tt.key}>
                                      {tt.name}
                                    </option>
                                  ))}
                                </select>
                              </span>
                            </div>
                            <div className="grid grid-cols-1 gap-1.5 min-[560px]:grid-cols-2">
                              <Input
                                value={f.allowed}
                                onChange={(ev) => patchField(current.id, f.id, { allowed: ev.target.value.slice(0, 120) })}
                                placeholder="allowed — “yes / no”, “1–5”, “ISO country code”"
                                maxLength={120}
                                aria-label={`Allowed values for field ${i + 1} of ${dsLabel}`}
                                className="min-w-0 text-xs"
                              />
                              <Input
                                value={f.meaning}
                                onChange={(ev) => patchField(current.id, f.id, { meaning: ev.target.value.slice(0, 200) })}
                                placeholder="meaning — one sentence, what it means"
                                maxLength={200}
                                aria-label={`Meaning for field ${i + 1} of ${dsLabel}`}
                                className={cn('min-w-0 text-xs', noMeaning && 'border-amber-500/60')}
                              />
                            </div>
                            <Input
                              value={f.notes}
                              onChange={(ev) => patchField(current.id, f.id, { notes: ev.target.value.slice(0, 200) })}
                              placeholder="note — optional, the words worth keeping"
                              maxLength={200}
                              aria-label={`Note for field ${i + 1} of ${dsLabel}`}
                              className="min-w-0 text-xs"
                            />
                            {dup && (
                              <p className="text-xs text-amber-600" aria-live="polite">
                                &ldquo;{f.name.trim() || 'unnamed'}&rdquo; is also another field&rsquo;s name in this dataset &mdash; counted, never blocked.
                              </p>
                            )}
                            {noMeaning && (
                              <p className="text-xs text-amber-600" aria-live="polite">
                                meaning not written &mdash; flagged everywhere this field appears
                              </p>
                            )}
                            {loose && (
                              <p className="text-xs text-amber-600" aria-live="polite">
                                a loose end &mdash; type &ldquo;other&rdquo; with no allowed-values note
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0">
                            <IconAction
                              label={`Delete field ${i + 1} of ${dsLabel}${f.name.trim() !== '' ? ` \u2014 ${f.name.trim()}` : ''}`}
                              onClick={() => removeField(current.id, f.id)}
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </IconAction>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
              <div className="mt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 gap-1.5 px-3 text-xs"
                  onClick={addField}
                  aria-label="Add a field"
                >
                  <Plus className="size-4" aria-hidden="true" /> Add a field
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="data-dictionary-math">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <BookOpen className="size-3.5" aria-hidden="true" /> The honest math
              </p>
              <p className="text-xs text-muted-foreground">counted, never enforced</p>
            </div>
            {state.datasets.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet &mdash; the counts appear as datasets and fields arrive.</p>
            ) : (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-4">
                  <Stat label="datasets" value={state.datasets.length} />
                  <Stat label="fields total" value={math.totalFields} />
                  <Stat label="meanings not written" value={math.totalMissing} amber={math.totalMissing > 0} />
                  <Stat label="loose ends" value={math.totalLoose} amber={math.totalLoose > 0} />
                </div>
                <div className="mt-3 space-y-0.5 border-t pt-3 text-xs">
                  {math.perDataset.map((dm, i) => (
                    <p key={dm.id} className="flex items-baseline justify-between gap-3 py-0.5">
                      <span className="min-w-0 truncate">
                        {i + 1} &middot; {dm.name.trim() || 'unnamed dataset'}
                      </span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {dm.fields} {dm.fields === 1 ? 'field' : 'fields'}
                      </span>
                    </p>
                  ))}
                </div>
                {amberLines.length > 0 && (
                  <div className="mt-3 space-y-0.5 border-t pt-3" aria-live="polite">
                    {amberLines.map((l) => (
                      <p key={l.key} className="py-0.5 text-xs text-amber-600">
                        {l.text}
                      </p>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  The counts are arithmetic over what you typed &mdash; they flag what is missing, never block it. A duplicate name still
                  works, an unwritten meaning still ships, and a loose end is just a field nobody finished.
                </p>
              </>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="data-dictionary-preview">
            <p className="text-xs font-medium text-muted-foreground">The dictionary preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: docBody }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <BookOpen className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No datasets yet. Add one on the left, or load the sample dictionary.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes &mdash; the header, every dataset&rsquo;s field table, and the amber
              counts printed with the sections.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="data-dictionary-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the HTML
              </Button>
              <Button type="button" variant="outline" onClick={() => void copyHtml()} disabled={!hasContent} aria-label="Copy the HTML">
                {copiedHtml ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copiedHtml ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header with the counts, one section per dataset with its field table, the
              amber counts printed with the sections, the owner line, and a footer that says the file carries no script. It opens from
              disk or any static host.
            </p>
            <div className="mt-4 border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground">The same dictionary as Markdown</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => void copyMd()} disabled={!hasContent} aria-label="Copy the Markdown">
                  {copiedMd ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                  {copiedMd ? 'Copied' : 'Copy the Markdown'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={downloadMd} disabled={!hasContent}>
                  <Download className="size-4" aria-hidden="true" /> Download the .md
                </Button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                &ldquo;# the collection name&rdquo;, then &ldquo;## dataset &mdash; one-line description&rdquo; and one pipe table per dataset &mdash;
                field, type, allowed, meaning, notes &mdash; ready to paste beside the code.
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="data-dictionary-json">
            <p className="text-xs font-medium text-muted-foreground">The JSON</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={exportJson} disabled={!hasContent}>
                <FileJson className="size-4" aria-hidden="true" /> Export the JSON
              </Button>
              <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                <FileUp className="size-4" aria-hidden="true" /> Import a JSON file
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                aria-label="Import a data dictionary JSON file"
                onChange={(e) => void onImportFile(e)}
              />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The JSON is the full persisted shape &mdash; collection name, owner line, datasets, fields, every raw string. Import validates
              the whole document first and refuses by name (&ldquo;import refused: dataset 1 has no name&rdquo;) rather than half-apply.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="data-dictionary-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the dictionary
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Every dataset on A4 landscape &mdash; field tables need the width &mdash; and the browser&rsquo;s own dialog does the PDF.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: JSON Schema Tool validates machines against a schema; Schema Studio draws database tables; Markdown Table
        Tool shapes one table; SQL Playground runs queries &mdash; nothing wrote down what each field means for humans, so this does. This
        page writes meanings down and counts what is missing; it never checks data against a field&rsquo;s meaning &mdash; that is JSON Schema
        Tool&rsquo;s job. Nothing here touches the network: the dictionary is built, counted, exported and printed locally, and persists under{' '}
        {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything stays in this browser: the datasets, the fields and every meaning are built, counted, exported and printed locally, and the only thing stored is the dictionary itself under one localStorage key here." />

      {/* Print-only: the header and one dataset per page, laid out from the
          same renderer output as the preview and the export — A4 landscape,
          because field tables need the width. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent && <div dangerouslySetInnerHTML={{ __html: docBody }} />}
      </div>
    </div>
  )
}
