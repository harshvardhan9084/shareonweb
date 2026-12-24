'use client'

// Story Bible Studio — the fiction project's continuity, kept in this tab:
// a header for the project's facts, a cast of characters with free-text
// roles, the lines between them (who recruits whom, who owes what), the
// places the story happens in, and a timeline written in whatever words the
// writer means. The cast web draws itself — every character one node on a
// ring, every relationship one arrow, the ring order alphabetical so the
// drawing is deterministic, never a made-up layout. One renderer draws every
// section and feeds every consumer — the live preview, the standalone HTML
// export (zero JavaScript: the header, the cast web, a dossier per
// character, the relationship table, the places, the timeline, and a footer
// that says the file carries no script) and the print pages all drink from
// the same well, so the bible you look at is the bible you get. Storage is
// this browser only, under one localStorage key; nothing uploads, nothing
// syncs. The neighbors are named: Screenplay Studio owns the formatted
// script, Book Builder owns the manuscript file, Mind Map scatters freeform
// boxes — nothing held the cast, the places and the continuity between
// writing sessions, so this does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Check, Copy, Download, Plus, Printer, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface BibleMeta {
  title: string
  author: string
  /** Free text on purpose: "heist novella", "book two of three". */
  genre: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** One character: a name, an alias, a free-text role whose dot color
 *  follows the role name everywhere it appears, and the rest is free text. */
interface Character {
  id: string
  name: string
  alias: string
  role: string
  age: string
  look: string
  note: string
}

/** One directed line between two characters: "Vera → Dara — recruits".
 *  The kind is free text because stories speak their own grammar. */
interface Relationship {
  id: string
  fromId: string
  toId: string
  kind: string
  note: string
}

interface Place {
  id: string
  name: string
  kind: string
  note: string
}

interface TimelineEntry {
  id: string
  label: string
  /** Free text on purpose: "three weeks before the job", "the winter after". */
  when: string
  note: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-story-bible-v1'
const MAX_CHARACTERS = 40
const MAX_RELATIONSHIPS = 60
const MAX_PLACES = 20
const MAX_TIMELINE = 40

// The bible's fixed look: the house paper ground, ink text, one green accent
// — not a theme panel on purpose; the brief is the cast, not the skins.
const BIBLE_BG = '#fbf7ee'
const BIBLE_TEXT = '#241c11'
const BIBLE_MUTED = '#6f6455'
const BIBLE_ACCENT = '#33604a'
const BIBLE_EDGE = 'rgba(36,28,17,.14)'
const MONO_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

// The role palette: the dot color is hashed from the role name, so the same
// role paints the same dot in the panel, the web, the dossiers and the file.
const ROLE_DOTS: ReadonlyArray<string> = [
  '#a14536',
  '#33604a',
  '#8b5e2a',
  '#b45309',
  '#86198f',
  '#0f766e',
  '#57534e',
  '#7c2d12',
]

const PREVIEW_ROOT = 'story-bible-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'story-bible-print-root'

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** A stable dot color for a free-text role: hashed, not random, so the same
 *  role paints the same dot on every render and in every export. */
function roleDot(role: string): string {
  const r = role.trim().toLowerCase()
  if (!r) return ROLE_DOTS[ROLE_DOTS.length - 1]
  let h = 0
  for (let i = 0; i < r.length; i++) h = (h * 31 + r.charCodeAt(i)) >>> 0
  return ROLE_DOTS[h % ROLE_DOTS.length]
}

function newCharacter(): Character {
  return { id: mkId(), name: '', alias: '', role: '', age: '', look: '', note: '' }
}

function characterName(c: Character | undefined): string {
  const n = c?.name.trim()
  return n || 'Unnamed'
}

/** Duplicate names are counted, never blocked — twins and recasts exist. */
function duplicateNames(characters: Character[]): string[] {
  const counts = new Map<string, number>()
  for (const c of characters) {
    const n = c.name.trim().toLowerCase()
    if (!n) continue
    counts.set(n, (counts.get(n) ?? 0) + 1)
  }
  const dupes: string[] = []
  for (const [n, k] of counts) if (k > 1) dupes.push(n)
  return dupes
}

function degreesFor(characters: Character[], relationships: Relationship[]): Map<string, number> {
  const degrees = new Map<string, number>()
  for (const c of characters) degrees.set(c.id, 0)
  for (const r of relationships) {
    if (degrees.has(r.fromId)) degrees.set(r.fromId, (degrees.get(r.fromId) ?? 0) + 1)
    if (degrees.has(r.toId)) degrees.set(r.toId, (degrees.get(r.toId) ?? 0) + 1)
  }
  return degrees
}

/** The most-connected names, ties shared — arithmetic, never a judgment. */
function mostConnected(characters: Character[], relationships: Relationship[]): { names: string[]; degree: number } | null {
  if (relationships.length === 0) return null
  const degrees = degreesFor(characters, relationships)
  let max = 0
  for (const d of degrees.values()) if (d > max) max = d
  if (max === 0) return null
  const names: string[] = []
  for (const c of characters) {
    if (degrees.get(c.id) === max && names.length < 3) names.push(characterName(c))
  }
  return { names, degree: max }
}

/** Relationship lines whose endpoint no longer exists — kept and flagged,
 *  never silently dropped. */
function danglingCount(characters: Character[], relationships: Relationship[]): number {
  const ids = new Set(characters.map((c) => c.id))
  return relationships.filter((r) => !ids.has(r.fromId) || !ids.has(r.toId)).length
}

function bibleSlug(title: string): string {
  return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'story-bible'
}

// ---------- the renderer: one renderer, every consumer ----------
// bibleCss(), headerMarkup(), castWebMarkup(), characterDossiersMarkup(),
// relationshipsTableMarkup(), placesMarkup(), timelineMarkup(),
// biblePageList() and buildBibleDocument() are the single source for what
// this bible is. The live preview, the exported document and the print pages
// all render their output, so nothing about a dossier is ever implemented
// twice and the file cannot drift from the panel.

function bibleCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${BIBLE_BG};color:${BIBLE_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.sb-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${BIBLE_BG}}`,
    `${prefix}.sb-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${BIBLE_ACCENT}}`,
    `${prefix}.sb-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.sb-rule{width:4rem;height:3px;border-radius:999px;background:${BIBLE_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.sb-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${BIBLE_MUTED};overflow-wrap:anywhere}${prefix}.sb-meta-line strong{color:${BIBLE_TEXT};font-weight:600}`,
    `${prefix}.sb-section-title{margin:1.4rem 0 .9rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${BIBLE_EDGE}}`,
    `${prefix}.sb-web{width:100%;height:auto;display:block}`,
    `${prefix}.sb-web-note{margin:.4rem 0 0;font-size:.82rem;color:${BIBLE_MUTED};font-style:italic}`,
    `${prefix}.sb-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.5rem;vertical-align:baseline}`,
    `${prefix}.sb-card{margin:0 0 1.1rem;padding:1rem 1.1rem;border:1px solid ${BIBLE_EDGE};border-radius:.6rem;background:rgba(255,255,255,.35)}`,
    `${prefix}.sb-card h3{margin:0 0 .35rem;font-size:1.12rem;font-weight:700;overflow-wrap:anywhere}`,
    `${prefix}.sb-card-line{margin:0 0 .25rem;font-size:.93rem;color:${BIBLE_MUTED};overflow-wrap:anywhere}${prefix}.sb-card-line strong{color:${BIBLE_TEXT};font-weight:600}`,
    `${prefix}.sb-ties{margin:.5rem 0 0;padding:.55rem 0 0;border-top:1px dashed rgba(36,28,17,.22);font-size:.88rem;color:${BIBLE_MUTED}}`,
    `${prefix}.sb-ties p{margin:.15rem 0;overflow-wrap:anywhere}${prefix}.sb-ties .sb-arrow-in{color:${BIBLE_ACCENT};font-weight:700}${prefix}.sb-ties .sb-arrow-out{color:${BIBLE_ACCENT};font-weight:700}`,
    `${prefix}.sb-table{width:100%;border-collapse:collapse;font-size:.93rem;margin:0 0 1.3rem}`,
    `${prefix}.sb-table th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${BIBLE_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.sb-table td{padding:.38rem .55rem;border-bottom:1px solid ${BIBLE_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.sb-flag{margin:.2rem 0 .8rem;padding:.45rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.sb-entry{margin:0 0 .8rem;padding-left:1rem;border-left:3px solid ${BIBLE_EDGE}}`,
    `${prefix}.sb-entry-when{margin:0;font-size:.72rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${BIBLE_ACCENT}}`,
    `${prefix}.sb-entry-label{margin:.1rem 0 0;font-size:1.02rem;font-weight:600;overflow-wrap:anywhere}`,
    `${prefix}.sb-entry-note{margin:.15rem 0 0;font-size:.9rem;color:${BIBLE_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.sb-contact{margin:0 0 1rem;font-size:.9rem;color:${BIBLE_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.sb-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${BIBLE_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${BIBLE_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The bible header: the title, then the author and genre lines when they
 *  are typed — the bible says what project it belongs to. */
function headerMarkup(meta: BibleMeta, counts: { characters: number; relationships: number; places: number; timeline: number }): string {
  const title = meta.title.trim() || 'Untitled bible'
  const author = meta.author.trim()
  const genre = meta.genre.trim()
  return [
    `<header class="sb-cover"><p class="sb-kicker">Story bible · ${counts.characters} characters · ${counts.relationships} lines · ${counts.places} places · ${counts.timeline} timeline entries</p><h1 class="sb-cover-title">${escapeHtml(title)}</h1><div class="sb-rule" aria-hidden="true"></div>`,
    author ? `<p class="sb-meta-line"><strong>Written by</strong> ${escapeHtml(author)}</p>` : '',
    genre ? `<p class="sb-meta-line"><strong>Kind of story</strong> ${escapeHtml(genre)}</p>` : '',
    '</header>',
  ].filter((l) => l !== '').join('\n')
}

/** The cast web: one ring, alphabetical, every character a node painted in
 *  their role's dot color, every relationship one arrow. No auto-layout on
 *  purpose — a ring is deterministic, and the drawing is stated as one. */
function castWebMarkup(characters: Character[], relationships: Relationship[], markerId: string): string {
  if (characters.length === 0) return ''
  const W = 640
  const CX = W / 2
  const CY = W / 2
  const R = 232
  const NODE = 7
  const ordered = [...characters].sort((a, b) => characterName(a).localeCompare(characterName(b)))
  const pos = new Map<string, { x: number; y: number }>()
  ordered.forEach((c, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / ordered.length
    pos.set(c.id, { x: CX + R * Math.cos(angle), y: CY + R * Math.sin(angle) })
  })
  const byId = new Map(characters.map((c) => [c.id, c]))
  const lines = relationships
    .map((r) => {
      const from = pos.get(r.fromId)
      const to = pos.get(r.toId)
      if (!from || !to) return ''
      const dx = to.x - from.x
      const dy = to.y - from.y
      const len = Math.hypot(dx, dy) || 1
      const ux = dx / len
      const uy = dy / len
      const x1 = from.x + ux * (NODE + 3)
      const y1 = from.y + uy * (NODE + 3)
      const x2 = to.x - ux * (NODE + 9)
      const y2 = to.y - uy * (NODE + 9)
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="rgba(36,28,17,.4)" stroke-width="1.4" marker-end="url(#${markerId})" />`
    })
    .filter((l) => l !== '')
    .join('\n')
  const nodes = ordered
    .map((c) => {
      const p = pos.get(c.id)
      if (!p) return ''
      const label = characterName(c)
      const shown = label.length > 14 ? `${label.slice(0, 13)}\u2026` : label
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${NODE}" fill="${roleDot(c.role)}" stroke="${BIBLE_TEXT}" stroke-width="1.2" /><text x="${p.x.toFixed(1)}" y="${(p.y + NODE + 14).toFixed(1)}" text-anchor="middle" font-size="12.5" fill="${BIBLE_TEXT}" font-family="system-ui, sans-serif">${escapeHtml(shown)}</text>`
    })
    .join('\n')
  return [
    `<svg class="sb-web" viewBox="0 0 ${W} ${W}" role="img" aria-label="The cast web: one ring, one arrow per relationship">`,
    `<defs><marker id="${markerId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="rgba(36,28,17,.55)" /></marker></defs>`,
    `<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="rgba(36,28,17,.12)" stroke-width="1" />`,
    lines,
    nodes,
    '</svg>',
    `<p class="sb-web-note">The cast web: one ring, drawn alphabetically, one arrow per relationship pointing from \u2192 to. The ring is a stated layout, not a claim about story distance.</p>`,
  ].join('\n')
}

/** One dossier per character: the fields as typed, the ties listed with
 *  their direction — outgoing arrows and incoming arrows, never merged. */
function characterDossiersMarkup(characters: Character[], relationships: Relationship[]): string {
  const byId = new Map(characters.map((c) => [c.id, c]))
  return characters
    .map((c) => {
      const alias = c.alias.trim()
      const role = c.role.trim()
      const age = c.age.trim()
      const look = c.look.trim()
      const note = c.note.trim()
      const ties = relationships
        .filter((r) => r.fromId === c.id || r.toId === c.id)
        .map((r) => {
          const other = r.fromId === c.id ? byId.get(r.toId) : byId.get(r.fromId)
          if (!other) return ''
          const kind = r.kind.trim() || 'linked to'
          return r.fromId === c.id
            ? `<p><span class="sb-arrow-out">\u2192</span> ${escapeHtml(characterName(other))} \u2014 ${escapeHtml(kind)}</p>`
            : `<p><span class="sb-arrow-in">\u2190</span> ${escapeHtml(characterName(other))} \u2014 ${escapeHtml(kind)}</p>`
        })
        .filter((l) => l !== '')
      return [
        `<section class="sb-card">`,
        `<h3><span class="sb-dot" style="background:${roleDot(c.role)}" aria-hidden="true"></span>${escapeHtml(characterName(c))}</h3>`,
        role ? `<p class="sb-card-line"><strong>Role</strong> ${escapeHtml(role)}</p>` : '',
        alias ? `<p class="sb-card-line"><strong>Also known as</strong> ${escapeHtml(alias)}</p>` : '',
        age ? `<p class="sb-card-line"><strong>Age</strong> ${escapeHtml(age)} \u2014 as written</p>` : '',
        look ? `<p class="sb-card-line"><strong>Look</strong> ${escapeHtml(look)}</p>` : '',
        note ? `<p class="sb-card-line"><strong>Note</strong> ${escapeHtml(note)}</p>` : '',
        ties.length > 0 ? `<div class="sb-ties">${ties.join('\n')}</div>` : '',
        '</section>',
      ].filter((l) => l !== '').join('\n')
    })
    .join('\n')
}

function relationshipsTableMarkup(characters: Character[], relationships: Relationship[]): string {
  const byId = new Map(characters.map((c) => [c.id, c]))
  if (relationships.length === 0) return ''
  const rows = relationships
    .map((r) => {
      const from = byId.get(r.fromId)
      const to = byId.get(r.toId)
      const kind = r.kind.trim() || 'linked'
      const note = r.note.trim()
      return `<tr><td>${escapeHtml(from ? characterName(from) : '\u2014 missing \u2014')}</td><td>${escapeHtml(to ? characterName(to) : '\u2014 missing \u2014')}</td><td>${escapeHtml(kind)}</td><td>${note ? escapeHtml(note) : '\u2014'}</td></tr>`
    })
    .join('\n')
  return [
    '<table class="sb-table"><thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">The line</th><th scope="col">Note</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    '</table>',
  ].join('\n')
}

function placesMarkup(places: Place[]): string {
  if (places.length === 0) return ''
  const rows = places
    .map((p) => {
      const kind = p.kind.trim()
      const note = p.note.trim()
      return `<tr><td>${escapeHtml(p.name.trim() || 'Unnamed place')}</td><td>${kind ? escapeHtml(kind) : '\u2014'}</td><td>${note ? escapeHtml(note) : '\u2014'}</td></tr>`
    })
    .join('\n')
  return [
    '<table class="sb-table"><thead><tr><th scope="col">Place</th><th scope="col">Kind</th><th scope="col">Note</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    '</table>',
  ].join('\n')
}

function timelineMarkup(entries: TimelineEntry[]): string {
  if (entries.length === 0) return ''
  const items = entries
    .map((e) => {
      const when = e.when.trim()
      const label = e.label.trim() || 'Untitled entry'
      const note = e.note.trim()
      return [
        `<div class="sb-entry">`,
        when ? `<p class="sb-entry-when">${escapeHtml(when)}</p>` : '',
        `<p class="sb-entry-label">${escapeHtml(label)}</p>`,
        note ? `<p class="sb-entry-note">${escapeHtml(note)}</p>` : '',
        '</div>',
      ].filter((l) => l !== '').join('\n')
    })
    .join('\n')
  return items
}

/** The flag band for the export: duplicates, dangling lines — the same
 *  arithmetic the banner shows, carried onto the file. */
function flagsMarkup(characters: Character[], relationships: Relationship[]): string {
  const dupes = duplicateNames(characters)
  const dangling = danglingCount(characters, relationships)
  const bits: string[] = []
  if (dupes.length > 0) bits.push(`duplicate name${dupes.length === 1 ? '' : 's'}: ${dupes.map((d) => `\u201C${d}\u201D`).join(', ')} \u2014 counted, never blocked`)
  if (dangling > 0) bits.push(`${dangling} relationship ${dangling === 1 ? 'line' : 'lines'} with a missing endpoint \u2014 kept, never dropped`)
  if (bits.length === 0) return ''
  return `<p class="sb-flag">${escapeHtml(bits.join(' \u00B7 '))}</p>`
}

/** One page per consumer slice: the header with the cast web, the character
 *  dossiers, the relationship table, then places and the timeline. */
function biblePageList(meta: BibleMeta, characters: Character[], relationships: Relationship[], places: Place[], timeline: TimelineEntry[]): string[] {
  const counts = { characters: characters.length, relationships: relationships.length, places: places.length, timeline: timeline.length }
  const sections: string[] = []
  if (characters.length > 0) {
    sections.push(`<div class="sb-page"><h2 class="sb-section-title">The characters</h2>${characterDossiersMarkup(characters, relationships)}</div>`)
  }
  if (relationships.length > 0) {
    sections.push(`<div class="sb-page"><h2 class="sb-section-title">The lines between them</h2>${relationshipsTableMarkup(characters, relationships)}</div>`)
  }
  if (places.length > 0 || timeline.length > 0) {
    const body = [
      places.length > 0 ? `<h2 class="sb-section-title">The places</h2>${placesMarkup(places)}` : '',
      timeline.length > 0 ? `<h2 class="sb-section-title">The timeline</h2>${timelineMarkup(timeline)}` : '',
    ].filter((l) => l !== '').join('\n')
    sections.push(`<div class="sb-page">${body}</div>`)
  }
  return [
    `<div class="sb-page">${headerMarkup(meta, counts)}${flagsMarkup(characters, relationships)}${castWebMarkup(characters, relationships, 'sb-arrow-export')}</div>`,
    ...sections,
  ]
}

// The standalone document: doctype, inline stylesheet, the header with the
// cast web, every dossier, the relationship table, places and the timeline
// — and zero JavaScript, because a bible's navigation is scrolling, which is
// what pages do without script. The footer says so, plainly.
function buildBibleDocument(meta: BibleMeta, characters: Character[], relationships: Relationship[], places: Place[], timeline: TimelineEntry[]): string {
  const title = escapeHtml(meta.title.trim() || 'Story bible')
  const pages = biblePageList(meta, characters, relationships, places, timeline).join('\n')
  const contact = meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.sb-root{max-width:46rem;width:100%}',
    bibleCss('.sb-root', '.sb-root '),
    '</style></head><body><main class="sb-root">',
    pages,
    contact ? `<p class="sb-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="sb-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Story Bible Studio</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the counts to their caps — and keep flagged things
 *  (duplicates, dangling lines) rather than silently rewriting them. */
function loadStored(): { meta: BibleMeta; characters: Character[]; relationships: Relationship[]; places: Place[]; timeline: TimelineEntry[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const m = isObj(e.meta) ? e.meta : {}
    const list = (v: unknown, cap: number): Record<string, unknown>[] => (Array.isArray(v) ? (v as unknown[]).filter(isObj).slice(0, cap) : [])
    const characters: Character[] = list(e.characters, MAX_CHARACTERS).map((c) => ({
      id: str(c.id) || mkId(),
      name: str(c.name).slice(0, 80),
      alias: str(c.alias).slice(0, 80),
      role: str(c.role).slice(0, 60),
      age: str(c.age).slice(0, 24),
      look: str(c.look).slice(0, 160),
      note: str(c.note).slice(0, 240),
    }))
    const ids = new Set(characters.map((c) => c.id))
    const relationships: Relationship[] = list(e.relationships, MAX_RELATIONSHIPS)
      .map((r) => ({
        id: str(r.id) || mkId(),
        fromId: str(r.fromId),
        toId: str(r.toId),
        kind: str(r.kind).slice(0, 80),
        note: str(r.note).slice(0, 160),
      }))
      .filter((r) => ids.has(r.fromId) || ids.has(r.toId))
    const places: Place[] = list(e.places, MAX_PLACES).map((p) => ({
      id: str(p.id) || mkId(),
      name: str(p.name).slice(0, 80),
      kind: str(p.kind).slice(0, 60),
      note: str(p.note).slice(0, 160),
    }))
    const timeline: TimelineEntry[] = list(e.timeline, MAX_TIMELINE).map((t) => ({
      id: str(t.id) || mkId(),
      label: str(t.label).slice(0, 120),
      when: str(t.when).slice(0, 80),
      note: str(t.note).slice(0, 160),
    }))
    return {
      meta: {
        title: str(m.title).slice(0, 160),
        author: str(m.author).slice(0, 80),
        genre: str(m.genre).slice(0, 80),
        footer: str(m.footer).slice(0, 160),
      },
      characters,
      relationships,
      places,
      timeline,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  bibleCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header with the
// cast web, the dossiers, the lines, and places plus the timeline — the
// browser's own dialog turns that into the PDF.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.sb-print-page{page-break-after:always}',
  '.sb-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  bibleCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// A heist novella's bible whose content doubles as the tool's own
// documentation: every field — free-text roles hashed to dots, a kind of
// line only this story would use, a when written as words — is exercised
// before a word is typed. Two entries deliberately share the name Sol, so
// the duplicate flag's arithmetic is visible before you type; rename one and
// the flag clears.
type CharacterSeed = Partial<Omit<Character, 'id'>> & { name: string }
type PlaceSeed = Partial<Omit<Place, 'id'>>
type TimelineSeed = Partial<Omit<TimelineEntry, 'id'>>

function sampleBible(): { meta: BibleMeta; characters: Character[]; relationships: Relationship[]; places: Place[]; timeline: TimelineEntry[] } {
  const meta: BibleMeta = {
    title: 'The Quiet Vault — a heist novella',
    author: 'H.',
    genre: 'Heist novella, one city, one night, no guns',
    footer: 'Continuity notes live here so the manuscript can stay prose.',
  }
  const characters: Character[] = [
    { name: 'Vera Lin', alias: 'the Ghost of Alder Street', role: 'the planner', age: '34', look: 'Grey at the temple since the Marlowe job; wears the same coat in every chapter.', note: 'Never touches the safe herself — the plan is the thing she touches.' },
    { name: 'Dara Okafor', role: 'the safecracker', age: '28', look: 'Burn scar, left thumb; counts under her breath when a lock fights back.', note: 'Owes Vera for the Kesselbourg exit and knows it.' },
    { name: 'Sol', role: 'the driver', age: '41', look: 'Owns three coats, all identical.', note: 'One Sol drives; the other Sol is the fence\u2019s runner \u2014 the banner counts the duplicate.' },
    { name: 'Sol', role: 'the fence\u2019s runner', age: '19', look: 'Bike, clipboard, nerves.', note: 'Rename one of the Sols and the flag clears \u2014 that is the whole lesson.' },
    { name: 'Riv', alias: 'the Brass Scale', role: 'the fence', age: '57', look: 'Scales in the window, real ones, still used.', note: 'Warned Dara once, in writing, and kept the copy.' },
    { name: 'Marguerite Voss', role: 'the mark', age: '60', look: 'Signature gloves; signs everything with the same fountain pen.', note: 'Not a villain in her own head \u2014 write her that way or not at all.' },
  ].map((c) => ({ ...newCharacter(), ...c }))
  const idOf = (name: string): string => characters.find((c) => c.name === name)?.id ?? ''
  const relationships: Relationship[] = [
    { fromId: idOf('Vera Lin'), toId: idOf('Dara Okafor'), kind: 'recruits', note: 'Third time; the first two are in chapter two\u2019s flashback.' },
    { fromId: idOf('Dara Okafor'), toId: idOf('Vera Lin'), kind: 'owes a debt to', note: 'Kesselbourg \u2014 named, never dated, on purpose.' },
    { fromId: idOf('Sol'), toId: idOf('Vera Lin'), kind: 'loyal to', note: 'The driving Sol. Keep the two Sols\u2019 loyalty lines distinct.' },
    { fromId: idOf('Riv'), toId: idOf('Vera Lin'), kind: 'trades with', note: 'Prices in favors, never cash.' },
    { fromId: idOf('Riv'), toId: idOf('Dara Okafor'), kind: 'warned once', note: 'In writing; the copy exists.' },
    { fromId: idOf('Marguerite Voss'), toId: idOf('Riv'), kind: 'former partners', note: 'One season, long ago \u2014 the winter after, on the timeline.' },
    { fromId: idOf('Dara Okafor'), toId: idOf('Marguerite Voss'), kind: 'watches', note: 'Dara\u2019s own file on the mark, kept in a cigar box.' },
  ].map((r) => ({ ...r, id: mkId() }))
  const places: Place[] = [
    { name: 'The Brass Scale', kind: 'the fence\u2019s shop', note: 'Ring the bell twice; once means customs.' },
    { name: 'Harbour self-storage', kind: 'the meet', note: 'Unit 12; the lock is Dara\u2019s practice piece.' },
    { name: 'The Vault Room', kind: 'the target', note: 'Voss & Sons, third floor; the floorplan lies about the east wall.' },
    { name: 'Flat 4C', kind: 'Vera\u2019s rooms', note: 'The wall of napkins \u2014 the plan starts there every time.' },
  ].map((p) => ({ ...p, id: mkId() }))
  const timeline: TimelineEntry[] = [
    { label: 'The letter arrives', when: 'Three weeks before the job', note: 'Vera reads it twice, burns it, writes it out from memory.' },
    { label: 'First meeting at the Brass Scale', when: 'Eleven days before', note: 'Riv names his price in favors; Vera counter-names it.' },
    { label: 'The rehearsal', when: 'The night before', note: 'Storage unit, not the vault \u2014 Dara insists, and is right.' },
    { label: 'The quiet night', when: 'The job itself', note: 'No guns is the rule; the rule is tested once, in chapter nine.' },
    { label: 'The split', when: 'The morning after', note: 'Six ways? Five. The duplicate Sol is the reason the count reads wrong once.' },
    { label: 'The letter answered', when: 'The winter after', note: 'Last page; Marguerite\u2019s pen, Vera\u2019s hand.' },
  ].map((t) => ({ ...t, id: mkId() }))
  return { meta, characters, relationships, places, timeline }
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

function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

// ---------- the tool ----------

export function StoryBibleTool() {
  // Empty lists on both server and client for the first render; the stored
  // bible arrives after mount. Reading storage in the state initializer
  // would render a different first paint on each side, so it doesn't happen
  // here — and a half-written key opens as what it holds, flags included.
  const [meta, setMeta] = useState<BibleMeta>({ title: '', author: '', genre: '', footer: '' })
  const [characters, setCharacters] = useState<Character[]>([])
  const [relationships, setRelationships] = useState<Relationship[]>([])
  const [places, setPlaces] = useState<Place[]>([])
  const [timeline, setTimeline] = useState<TimelineEntry[]>([])
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null)
  const [relFrom, setRelFrom] = useState('')
  const [relTo, setRelTo] = useState('')
  const [relKind, setRelKind] = useState('')
  const [relNote, setRelNote] = useState('')
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty bible.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, characters, relationships, places, timeline }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, characters, relationships, places, timeline, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a bible is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setMeta(stored.meta)
        setCharacters(stored.characters)
        setRelationships(stored.relationships)
        setPlaces(stored.places)
        setTimeline(stored.timeline)
        setSelectedCharacterId(stored.characters[0]?.id ?? null)
      } else {
        const sample = sampleBible()
        setMeta(sample.meta)
        setCharacters(sample.characters)
        setRelationships(sample.relationships)
        setPlaces(sample.places)
        setTimeline(sample.timeline)
        setSelectedCharacterId(sample.characters[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const counts = useMemo(
    () => ({ characters: characters.length, relationships: relationships.length, places: places.length, timeline: timeline.length }),
    [characters, relationships, places, timeline],
  )
  const hasContent = counts.characters + counts.relationships + counts.places + counts.timeline > 0

  const dupes = useMemo(() => duplicateNames(characters), [characters])
  const dangling = useMemo(() => danglingCount(characters, relationships), [characters, relationships])
  const top = useMemo(() => mostConnected(characters, relationships), [characters, relationships])

  const currentIdx = Math.max(0, characters.findIndex((c) => c.id === selectedCharacterId))
  const current = characters[currentIdx] ?? null

  const updateMeta = (patch: Partial<BibleMeta>) => setMeta((m) => ({ ...m, ...patch }))

  const updateCharacter = (id: string, patch: Partial<Omit<Character, 'id'>>) =>
    setCharacters((cur) => cur.map((c) => (c.id === id ? { ...c, ...patch } : c)))

  const moveCharacter = (id: string, dir: -1 | 1) => {
    setCharacters((cur) => {
      const idx = cur.findIndex((c) => c.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const addCharacter = () => {
    if (characters.length >= MAX_CHARACTERS) {
      toast.error(`${MAX_CHARACTERS} characters is the cap — a cast page that big is two casts`)
      return
    }
    const c = newCharacter()
    setCharacters((cur) => [...cur, c])
    setSelectedCharacterId(c.id)
  }

  // Deleting a character deletes the lines that pointed at them — and says
  // so, the way deleting a table unseats its guests and says so.
  const removeCharacter = (id: string) => {
    const name = characterName(characters.find((c) => c.id === id))
    const touched = relationships.filter((r) => r.fromId === id || r.toId === id).length
    setCharacters((cur) => cur.filter((c) => c.id !== id))
    setRelationships((cur) => cur.filter((r) => r.fromId !== id && r.toId !== id))
    if (selectedCharacterId === id) setSelectedCharacterId(null)
    if (touched > 0) toast.message(`Removed ${name} and ${touched} relationship ${touched === 1 ? 'line' : 'lines'} that pointed at them`)
  }

  const addRelationship = () => {
    if (relationships.length >= MAX_RELATIONSHIPS) {
      toast.error(`${MAX_RELATIONSHIPS} lines is the cap for one bible`)
      return
    }
    if (!relFrom || !relTo) {
      toast.error('Pick both ends of the line first — a line needs a from and a to')
      return
    }
    if (relFrom === relTo) {
      toast.error('A line from someone to themselves is refused — a note on their card carries that instead')
      return
    }
    setRelationships((cur) => [...cur, { id: mkId(), fromId: relFrom, toId: relTo, kind: relKind, note: relNote }])
    setRelKind('')
    setRelNote('')
  }

  const updateRelationship = (id: string, patch: Partial<Omit<Relationship, 'id'>>) =>
    setRelationships((cur) => cur.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  const moveRelationship = (id: string, dir: -1 | 1) => {
    setRelationships((cur) => {
      const idx = cur.findIndex((r) => r.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const removeRelationship = (id: string) => setRelationships((cur) => cur.filter((r) => r.id !== id))

  const addPlace = () => {
    if (places.length >= MAX_PLACES) {
      toast.error(`${MAX_PLACES} places is the cap for one bible`)
      return
    }
    setPlaces((cur) => [...cur, { id: mkId(), name: '', kind: '', note: '' }])
  }

  const updatePlace = (id: string, patch: Partial<Omit<Place, 'id'>>) =>
    setPlaces((cur) => cur.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  const removePlace = (id: string) => setPlaces((cur) => cur.filter((p) => p.id !== id))

  const addTimelineEntry = () => {
    if (timeline.length >= MAX_TIMELINE) {
      toast.error(`${MAX_TIMELINE} entries is the cap for one timeline`)
      return
    }
    setTimeline((cur) => [...cur, { id: mkId(), label: '', when: '', note: '' }])
  }

  const updateTimelineEntry = (id: string, patch: Partial<Omit<TimelineEntry, 'id'>>) =>
    setTimeline((cur) => cur.map((t) => (t.id === id ? { ...t, ...patch } : t)))

  const moveTimelineEntry = (id: string, dir: -1 | 1) => {
    setTimeline((cur) => {
      const idx = cur.findIndex((t) => t.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const removeTimelineEntry = (id: string) => setTimeline((cur) => cur.filter((t) => t.id !== id))

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', author: '', genre: '', footer: '' })
    setCharacters([])
    setRelationships([])
    setPlaces([])
    setTimeline([])
    setSelectedCharacterId(null)
  }

  const loadSample = () => {
    const sample = sampleBible()
    setMeta(sample.meta)
    setCharacters(sample.characters)
    setRelationships(sample.relationships)
    setPlaces(sample.places)
    setTimeline(sample.timeline)
    setSelectedCharacterId(sample.characters[0]?.id ?? null)
  }

  // One renderer, two consumers: the preview injects the same header, web,
  // dossiers and tables the export writes, and the export writes the very
  // same functions' output into the standalone document.
  const biblePages = useMemo(
    () => biblePageList(meta, characters, relationships, places, timeline),
    [meta, characters, relationships, places, timeline],
  )
  const exportHtml = useMemo(
    () => (hasContent ? buildBibleDocument(meta, characters, relationships, places, timeline) : ''),
    [meta, characters, relationships, places, timeline, hasContent],
  )

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${bibleSlug(meta.title)}.html`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasContent) return
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  const relFromName = relFrom ? characterName(characters.find((c) => c.id === relFrom)) : ''
  const relToName = relTo ? characterName(characters.find((c) => c.id === relTo)) : ''

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="story-bible-sample">
            <Users className="size-4" aria-hidden="true" /> Load the sample bible
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {counts.characters} {counts.characters === 1 ? 'character' : 'characters'} &middot; {counts.relationships} {counts.relationships === 1 ? 'line' : 'lines'} &middot; {counts.places}{' '}
              {counts.places === 1 ? 'place' : 'places'} &middot; {counts.timeline} timeline {counts.timeline === 1 ? 'entry' : 'entries'}
              {top ? ` \u00B7 most connected: ${top.names.join(', ')} (${top.degree})` : ''}
            </p>
          )}
          {(dupes.length > 0 || dangling > 0) && (
            <p className="text-xs text-amber-600" aria-live="polite">
              {dupes.length > 0 && `Duplicate name${dupes.length === 1 ? '' : 's'}: ${dupes.slice(0, 3).join(', ')}${dupes.length > 3 ? '\u2026' : ''}`}
              {dupes.length > 0 && dangling > 0 && ' \u00B7 '}
              {dangling > 0 && `${dangling} line${dangling === 1 ? '' : 's'} with a missing endpoint`}
              {' \u2014 counted, never blocked'}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question="Delete every character, line, place, timeline entry and the stored bible from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="story-bible-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="story-bible-meta">
            <p className="text-xs font-medium text-muted-foreground">The bible header</p>
            <div className="mt-3 space-y-3">
              <TextField id="sb-f-title" label="Project title" value={meta.title} onChange={(v) => updateMeta({ title: v })} placeholder="The Quiet Vault — a heist novella" max={160} />
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <TextField id="sb-f-author" label="Written by" value={meta.author} onChange={(v) => updateMeta({ author: v })} placeholder="A name or a pen name" max={80} />
                <TextField id="sb-f-genre" label="Kind of story (free text)" hint="&ldquo;Heist novella&rdquo;, &ldquo;book two of three&rdquo; — printed exactly as typed." value={meta.genre} onChange={(v) => updateMeta({ genre: v })} placeholder="Heist novella, one city, one night" max={80} />
              </div>
              <TextField id="sb-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Continuity notes live here so the manuscript stays prose" max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="story-bible-characters">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The cast</p>
              <p className="text-xs tabular-nums text-muted-foreground">{characters.length} of {MAX_CHARACTERS}</p>
            </div>
            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
              {characters.length === 0 ? (
                <p className="text-sm text-muted-foreground">No characters yet — add one below or load the sample bible.</p>
              ) : (
                characters.map((c, i) => {
                  const selected = c.id === selectedCharacterId
                  const ties = relationships.filter((r) => r.fromId === c.id || r.toId === c.id).length
                  const dupe = dupes.includes(c.name.trim().toLowerCase())
                  return (
                    <div key={c.id} className={cn('rounded-lg border p-2.5', selected ? 'border-primary/60 bg-primary/5' : 'bg-background')}>
                      <div className="flex items-start gap-1.5">
                        <button type="button" onClick={() => setSelectedCharacterId(c.id)} aria-current={selected ? 'true' : undefined} aria-label={`Edit character ${i + 1}: ${characterName(c)}`} className="min-w-0 flex-1 rounded-md text-left">
                          <span className="flex items-center gap-1.5 text-sm">
                            <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: roleDot(c.role) }} aria-hidden="true" />
                            <span className="truncate">{characterName(c)}{dupe ? ' \u00B7 duplicate name' : ''}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{c.role.trim() || 'no role yet'} &middot; {ties} {ties === 1 ? 'tie' : 'ties'}</span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconAction label={`Move character ${i + 1} up`} disabled={i === 0} onClick={() => moveCharacter(c.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Move character ${i + 1} down`} disabled={i === characters.length - 1} onClick={() => moveCharacter(c.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Delete ${characterName(c)} and every line pointing at them`} onClick={() => removeCharacter(c.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addCharacter} disabled={characters.length >= MAX_CHARACTERS}>
                <Plus className="size-4" aria-hidden="true" /> Add character
              </Button>
              <p className="text-xs tabular-nums text-muted-foreground">{characters.length} of {MAX_CHARACTERS}</p>
            </div>
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="story-bible-editor">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">Editing character {currentIdx + 1} of {characters.length} — {characterName(current)}</p>
                <p className="text-xs tabular-nums text-muted-foreground">{relationships.filter((r) => r.fromId === current.id || r.toId === current.id).length} {relationships.filter((r) => r.fromId === current.id || r.toId === current.id).length === 1 ? 'tie' : 'ties'}</p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Every field is free text — the role&rsquo;s dot color follows the role name everywhere it appears, hashed not random.</p>
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                  <TextField id="sb-f-name" label="Name" value={current.name} onChange={(v) => updateCharacter(current.id, { name: v.slice(0, 80) })} placeholder="Vera Lin" max={80} />
                  <TextField id="sb-f-alias" label="Also known as" value={current.alias} onChange={(v) => updateCharacter(current.id, { alias: v.slice(0, 80) })} placeholder="the Ghost of Alder Street" max={80} />
                </div>
                <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                  <TextField id="sb-f-role" label="Role (free text)" value={current.role} onChange={(v) => updateCharacter(current.id, { role: v.slice(0, 60) })} placeholder="the planner" max={60} />
                  <TextField id="sb-f-age" label="Age (free text)" value={current.age} onChange={(v) => updateCharacter(current.id, { age: v.slice(0, 24) })} placeholder="34, or 'unknown, lies about it'" max={24} />
                </div>
                <div className="min-w-0">
                  <Label htmlFor="sb-f-look">Look</Label>
                  <Textarea id="sb-f-look" value={current.look} onChange={(e) => updateCharacter(current.id, { look: e.target.value.slice(0, 160) })} rows={2} placeholder="What a reader would notice in one line" className="mt-1.5 min-h-16" />
                </div>
                <div className="min-w-0">
                  <Label htmlFor="sb-f-note">Continuity note</Label>
                  <Textarea id="sb-f-note" value={current.note} onChange={(e) => updateCharacter(current.id, { note: e.target.value.slice(0, 240) })} rows={2} placeholder="What must stay true chapter after chapter" className="mt-1.5 min-h-16" />
                </div>
              </div>
            </div>
          )}

          <div className="rounded-xl border bg-card p-4" data-testid="story-bible-relationships">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The lines between them</p>
              <p className="text-xs tabular-nums text-muted-foreground">{relationships.length} of {MAX_RELATIONSHIPS}</p>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 min-[480px]:grid-cols-2">
              <div className="min-w-0">
                <Label htmlFor="sb-f-from">From</Label>
                <select id="sb-f-from" value={relFrom} onChange={(e) => setRelFrom(e.target.value)} className={cn(SELECT_CLS, 'mt-1.5 w-full')}>
                  <option value="">— pick a character —</option>
                  {characters.map((c) => (<option key={c.id} value={c.id}>{characterName(c)}</option>))}
                </select>
              </div>
              <div className="min-w-0">
                <Label htmlFor="sb-f-to">To</Label>
                <select id="sb-f-to" value={relTo} onChange={(e) => setRelTo(e.target.value)} className={cn(SELECT_CLS, 'mt-1.5 w-full')}>
                  <option value="">— pick a character —</option>
                  {characters.map((c) => (<option key={c.id} value={c.id}>{characterName(c)}</option>))}
                </select>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Input value={relKind} onChange={(e) => setRelKind(e.target.value.slice(0, 80))} placeholder="The line — recruits, owes a debt to, watches" maxLength={80} aria-label="The kind of relationship" className="min-w-0 flex-1 text-xs" />
              <Button type="button" variant="outline" size="sm" onClick={addRelationship} disabled={characters.length < 2}>
                <Plus className="size-4" aria-hidden="true" /> Add the line
              </Button>
            </div>
            <Input value={relNote} onChange={(e) => setRelNote(e.target.value.slice(0, 160))} placeholder="Note — where this is true, what it costs" maxLength={160} aria-label="Relationship note" className="mt-2 text-xs" />
            {relFrom && relTo && relFrom === relTo && (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">A line from someone to themselves is refused — write it as a note on their card instead.</p>
            )}
            {relationships.length > 0 && (
              <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {relationships.map((r, i) => {
                  const from = characters.find((c) => c.id === r.fromId)
                  const to = characters.find((c) => c.id === r.toId)
                  const danglingHere = !from || !to
                  return (
                    <div key={r.id} className={cn('rounded-lg border p-2.5', danglingHere ? 'border-amber-500/60 bg-amber-500/5' : 'bg-background')}>
                      <div className="flex items-start gap-1.5">
                        <p className="min-w-0 flex-1 text-xs">
                          <span className="font-medium">{escapeHtml(from ? characterName(from) : '\u2014 missing \u2014')}</span>
                          <span className="mx-1 text-primary" aria-hidden="true">&rarr;</span>
                          <span className="font-medium">{escapeHtml(to ? characterName(to) : '\u2014 missing \u2014')}</span>
                          {r.kind.trim() && <span className="text-muted-foreground"> &mdash; {r.kind.trim()}</span>}
                          {danglingHere && <span className="text-amber-600"> &middot; endpoint missing, kept not dropped</span>}
                          {r.note.trim() && <span className="mt-0.5 block text-muted-foreground">{r.note.trim()}</span>}
                        </p>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconAction label={`Move line ${i + 1} up`} disabled={i === 0} onClick={() => moveRelationship(r.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Move line ${i + 1} down`} disabled={i === relationships.length - 1} onClick={() => moveRelationship(r.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Delete the line ${from ? characterName(from) : '?'} to ${to ? characterName(to) : '?'}`} onClick={() => removeRelationship(r.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="story-bible-places">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The places</p>
              <p className="text-xs tabular-nums text-muted-foreground">{places.length} of {MAX_PLACES}</p>
            </div>
            {places.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No places yet — the rooms and cities the story happens in.</p>
            ) : (
              <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {places.map((p, i) => (
                  <div key={p.id} className="rounded-lg border bg-background p-2.5">
                    <div className="flex items-start gap-1.5">
                      <p className="pt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Place {i + 1}</p>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-2">
                          <Input value={p.name} onChange={(e) => updatePlace(p.id, { name: e.target.value.slice(0, 80) })} placeholder="The Brass Scale" maxLength={80} aria-label={`Name for place ${i + 1}`} className="min-w-0 text-sm" />
                          <Input value={p.kind} onChange={(e) => updatePlace(p.id, { kind: e.target.value.slice(0, 60) })} placeholder="the fence's shop" maxLength={60} aria-label={`Kind for place ${i + 1}`} className="min-w-0 text-xs" />
                        </div>
                        <Input value={p.note} onChange={(e) => updatePlace(p.id, { note: e.target.value.slice(0, 160) })} placeholder="Note — what stays true about this room" maxLength={160} aria-label={`Note for place ${i + 1}`} className="text-xs" />
                      </div>
                      <IconAction label={`Delete place ${i + 1}`} onClick={() => removePlace(p.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" onClick={addPlace} disabled={places.length >= MAX_PLACES}>
                <Plus className="size-4" aria-hidden="true" /> Add place
              </Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="story-bible-timeline">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The timeline</p>
              <p className="text-xs tabular-nums text-muted-foreground">{timeline.length} of {MAX_TIMELINE}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Entries print in this row order — &ldquo;three weeks before the job&rdquo; is a perfectly good when; no date picker on purpose.
            </p>
            {timeline.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No entries yet — the events the bible must keep straight.</p>
            ) : (
              <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {timeline.map((t, i) => (
                  <div key={t.id} className="rounded-lg border bg-background p-2.5">
                    <div className="flex items-start gap-1.5">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-2">
                          <Input value={t.label} onChange={(e) => updateTimelineEntry(t.id, { label: e.target.value.slice(0, 120) })} placeholder="The letter arrives" maxLength={120} aria-label={`Label for timeline entry ${i + 1}`} className="min-w-0 text-sm" />
                          <Input value={t.when} onChange={(e) => updateTimelineEntry(t.id, { when: e.target.value.slice(0, 80) })} placeholder="three weeks before the job" maxLength={80} aria-label={`When for timeline entry ${i + 1}`} className="min-w-0 font-mono text-xs" />
                        </div>
                        <Input value={t.note} onChange={(e) => updateTimelineEntry(t.id, { note: e.target.value.slice(0, 160) })} placeholder="Note — what this event changes" maxLength={160} aria-label={`Note for timeline entry ${i + 1}`} className="text-xs" />
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <IconAction label={`Move entry ${i + 1} up`} disabled={i === 0} onClick={() => moveTimelineEntry(t.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                        <IconAction label={`Move entry ${i + 1} down`} disabled={i === timeline.length - 1} onClick={() => moveTimelineEntry(t.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                        <IconAction label={`Delete timeline entry ${i + 1}`} onClick={() => removeTimelineEntry(t.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" onClick={addTimelineEntry} disabled={timeline.length >= MAX_TIMELINE}>
                <Plus className="size-4" aria-hidden="true" /> Add timeline entry
              </Button>
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The bible preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="story-bible-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: biblePages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Users className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No cast yet. Add a character, draw a line between two, or load the sample bible.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes — header, cast web, dossiers, lines, places, timeline.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="story-bible-math">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Users className="size-3.5" aria-hidden="true" /> The cast, counted</p>
              <p className="text-xs text-muted-foreground">arithmetic, never a judgment</p>
            </div>
            {hasContent ? (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-4">
                  <div><p className="text-xs text-muted-foreground">Characters</p><p className="text-2xl font-bold tabular-nums">{counts.characters}</p></div>
                  <div><p className="text-xs text-muted-foreground">Lines</p><p className="text-2xl font-bold tabular-nums">{counts.relationships}</p></div>
                  <div><p className="text-xs text-muted-foreground">Places</p><p className="text-2xl font-bold tabular-nums">{counts.places}</p></div>
                  <div><p className="text-xs text-muted-foreground">Timeline entries</p><p className="text-2xl font-bold tabular-nums">{counts.timeline}</p></div>
                </div>
                {top && (
                  <p className="mt-3 border-t pt-3 text-xs tabular-nums text-muted-foreground">
                    Most connected: {top.names.join(', ')} &mdash; {top.degree} {top.degree === 1 ? 'tie' : 'ties'}
                  </p>
                )}
                {(dupes.length > 0 || dangling > 0) && (
                  <p className="mt-3 text-xs text-amber-600" aria-live="polite">
                    {dupes.length > 0 && `${dupes.length} duplicate name${dupes.length === 1 ? '' : 's'} counted`}
                    {dupes.length > 0 && dangling > 0 && ' \u00B7 '}
                    {dangling > 0 && `${dangling} line${dangling === 1 ? '' : 's'} kept with a missing endpoint`}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet — the banner appears as the cast fills.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The counts are arithmetic over what the bible holds — who is &ldquo;most connected&rdquo; is a tie count, not a claim that the story needs more ties.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="story-bible-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the bible
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header with the cast web, a dossier per character with their ties, the relationship table, the
              places, the timeline, and a footer that says it carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="story-bible-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the bible
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header with the cast web, the dossiers, the lines, then places and the timeline; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Screenplay Studio owns the formatted script; Book Builder owns the manuscript file; Mind Map scatters freeform boxes &mdash; nothing
        held the cast, the places and the continuity between writing sessions, so this does. The cast web is one stated ring, alphabetical, never an
        auto-layout pretending to see structure. Nothing here touches the network: the bible is built, counted, exported and printed locally, and persists
        under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the bible is built, counted, exported and printed locally, and the only thing stored is the bible itself in this browser under one localStorage key." />

      {/* Print-only: the header with the cast web, the dossiers, the lines,
          and places plus the timeline, laid out from the same renderer output
          as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent &&
          biblePages.map((page, i) => (
            <div key={i} className="sb-print-page" dangerouslySetInnerHTML={{ __html: page }} />
          ))}
      </div>
    </div>
  )
}
