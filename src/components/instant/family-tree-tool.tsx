'use client'

// Family Tree Studio — draw a family tree of people and parent links in
// this tab: a header for the chart's facts, people with free-text years and
// at most two parent references each, and a layout engine that bands every
// person by generation — the longest distance to a root ancestor — with
// connectors that join two parents through a small horizontal bar before
// dropping to the child, and draw a direct line when there is one parent.
// One renderer draws the whole chart as SVG and feeds every consumer — the
// live preview (cards clickable, the selected person's relations computed
// live), the .svg download, the standalone HTML export (zero JavaScript:
// the chart plus a person directory and a footer that says the file carries
// no script) and the print pages all drink from the same well, so the tree
// you look at is the tree you get. The cycle guard is the honest core: a
// parent choice that would make someone their own ancestor is refused with
// the reason named, and the select reverts. Storage is this browser only,
// under one localStorage key; nothing uploads, nothing syncs. The neighbors
// are named: Mind Map scatters freeform boxes for any idea, Schema Studio
// draws database tables and their foreign keys, and Flowchart Maker draws
// process steps and decisions — nothing drew lineage with parent links and
// generation bands, so this tool does.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { Check, Copy, Download, Network, Plus, Printer, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface TreeMeta {
  title: string
  /** The surname the chart is organized around — printed under the title. */
  familyName: string
  /** One short paragraph: what this chart covers, and what it skips. */
  note: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** One person on the chart: a name, free-text years, an optional note, and
 *  at most two parent references — each must name another person on the
 *  chart or stay null. That is the whole model; everything else (the
 *  generation bands, the connectors, the tray's relations) is computed from
 *  these references and never stored. */
interface Person {
  id: string
  fullName: string
  /** Free text on purpose: "1948" or "c. 1902" — printed exactly as typed. */
  born: string
  /** Empty means living — the card prints "1948 –" and says nothing more. */
  died: string
  note: string
  /** [parent 1, parent 2]. Never the person itself; the cycle guard keeps
   *  the graph acyclic, and deleting a person nulls the slots that pointed
   *  at them. */
  parents: [string | null, string | null]
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-family-tree-v1'
const MAX_PEOPLE = 60

// The chart's fixed look: the house paper ground, ink text, one green
// accent — not a theme panel on purpose; the brief is the lineage, not the
// skins.
const PLAN_BG = '#fbf7ee'
const PLAN_TEXT = '#241c11'
const PLAN_MUTED = '#6f6455'
const PLAN_ACCENT = '#33604a'
const PLAN_EDGE = 'rgba(36,28,17,.14)'
const CARD_FILL = '#fffdf6'
const CARD_FILL_SELECTED = '#eef3ea'
const CONNECTOR = 'rgba(51,96,74,.55)'
const MONO_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

// Geometry, named where it binds: a card is fixed 150×64, bands stack
// downward with a fixed gap, cards in a band sit a fixed space apart, and
// the generation labels own the left edge. The canvas grows to the content.
const CARD_W = 150
const CARD_H = 64
const BAND_GAP = 60
const H_GAP = 14
const TOP_PAD = 16
const BOTTOM_PAD = 20
const RIGHT_PAD = 24
const LEFT_X = 100
const NAME_CLIP = 20

const PREVIEW_ROOT = 'familytree-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'familytree-print-root'
const PEOPLE_SCROLL_ID = 'familytree-people-scroll'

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

function newPerson(): Person {
  return { id: mkId(), fullName: '', born: '', died: '', note: '', parents: [null, null] }
}

/** The birth year for sorting: the first run of 3–4 digits in the text.
 *  "1948" parses, "c. 1902" parses, "abt 1850" parses, "" does not — an
 *  unparseable year never sorts ahead of a parseable one. */
function parseYear(raw: string): number | null {
  const m = raw.match(/\d{3,4}/)
  if (!m) return null
  const n = Number(m[0])
  return Number.isFinite(n) ? n : null
}

/** The years line as it prints on every card: "1948 – 2001" when both are
 *  known, "1948 –" for the living, "– 2001" when only the death is recorded,
 *  and a bare "–" when nobody knows — the line is honest about each case. */
function yearsLine(born: string, died: string): string {
  const b = born.trim()
  const d = died.trim()
  if (b !== '' && d !== '') return `${b} – ${d}`
  if (b !== '') return `${b} –`
  if (d !== '') return `– ${d}`
  return '–'
}

/** Would making `candidateId` a parent of `childId` loop the tree? Walk UP
 *  the parent graph from the candidate; if the walk reaches the child, the
 *  child is already among the candidate's ancestors and the choice would
 *  make the child their own ancestor. Self-parenting is refused here too,
 *  though the selects never offer it in the first place. */
function wouldLoop(people: Person[], childId: string, candidateId: string): boolean {
  if (childId === candidateId) return true
  const byId = new Map(people.map((p): [string, Person] => [p.id, p]))
  const seen = new Set<string>()
  const stack: string[] = [candidateId]
  while (stack.length > 0) {
    const id = stack.pop()
    if (id === undefined) break
    if (seen.has(id)) continue
    seen.add(id)
    if (id === childId) return true
    const person = byId.get(id)
    if (person) {
      for (const pid of person.parents) {
        if (pid !== null) stack.push(pid)
      }
    }
  }
  return false
}

/** The refusal, with the reason named and the person named — the direct
 *  loop gets the grandparent line, deeper loops the ancestor line. */
function loopToast(child: Person, candidate: Person): string {
  const name = child.fullName.trim() || 'This person'
  if (candidate.parents.includes(child.id)) {
    return `That would make ${name} their own grandparent — a tree cannot loop`
  }
  return `That would make ${name} their own ancestor — a tree cannot loop`
}

/** Generation = the longest distance to a root ancestor. Roots (people with
 *  no parents) sit at 0; a child sits one below its deepest parent. The
 *  guards keep the graph acyclic, but a hand-edited storage key must not be
 *  able to hang the tab, so the walk carries a path set that eats loops. */
function computeGenerations(people: Person[]): Map<string, number> {
  const byId = new Map(people.map((p): [string, Person] => [p.id, p]))
  const gen = new Map<string, number>()
  const depth = (id: string, path: Set<string>): number => {
    const cached = gen.get(id)
    if (cached !== undefined) return cached
    if (path.has(id)) return 0
    const person = byId.get(id)
    if (!person) return 0
    path.add(id)
    let g = 0
    for (const pid of person.parents) {
      if (pid !== null && pid !== id) g = Math.max(g, depth(pid, path) + 1)
    }
    path.delete(id)
    gen.set(id, g)
    return g
  }
  for (const p of people) depth(p.id, new Set())
  return gen
}

function withParent(p: Person, slot: 0 | 1, value: string | null): Person {
  const parents: [string | null, string | null] = [p.parents[0], p.parents[1]]
  parents[slot] = value
  return { ...p, parents }
}

// ---------- the layout engine ----------

interface LaidCard {
  person: Person
  generation: number
  x: number
  y: number
}

interface TreeLayout {
  /** Every person, ordered band by band — the exported directory drinks
   *  from this order too, so the table reads the way the chart draws. */
  cards: LaidCard[]
  byId: Map<string, LaidCard>
  /** The generation numbers present, sorted — kept as values, not indexes,
   *  so a corrupt key cannot mislabel a band. */
  generations: number[]
  width: number
  height: number
}

/** Band every person by generation (0 = oldest, drawn at the top), order
 *  each band by birth year where the text parses — unparseable years sort
 *  last, ties keep insertion order — and place the fixed-size cards left to
 *  right. Pure: the people array is never reordered. */
function layoutTree(people: Person[]): TreeLayout {
  const gens = computeGenerations(people)
  const grouped = new Map<number, Person[]>()
  for (const p of people) {
    const g = gens.get(p.id) ?? 0
    const bucket = grouped.get(g) ?? []
    bucket.push(p)
    grouped.set(g, bucket)
  }
  const generations = [...grouped.keys()].sort((a, b) => a - b)
  const cards: LaidCard[] = []
  const byId = new Map<string, LaidCard>()
  let widest = 0
  for (const g of generations) {
    const members = (grouped.get(g) ?? [])
      .map((p, i) => ({ p, i }))
      .sort((a, b) => {
        const ya = parseYear(a.p.born)
        const yb = parseYear(b.p.born)
        if (ya !== null && yb !== null && ya !== yb) return ya - yb
        if (ya !== null && yb === null) return -1
        if (ya === null && yb !== null) return 1
        return a.i - b.i
      })
      .map((e) => e.p)
    members.forEach((p, i) => {
      const card: LaidCard = {
        person: p,
        generation: g,
        x: LEFT_X + i * (CARD_W + H_GAP),
        y: TOP_PAD + g * (CARD_H + BAND_GAP),
      }
      cards.push(card)
      byId.set(p.id, card)
    })
    const bandWidth = members.length * CARD_W + Math.max(0, members.length - 1) * H_GAP
    widest = Math.max(widest, LEFT_X + bandWidth)
  }
  const bandCount = generations.length
  return {
    cards,
    byId,
    generations,
    width: widest + RIGHT_PAD,
    height: TOP_PAD + bandCount * CARD_H + Math.max(0, bandCount - 1) * BAND_GAP + BOTTOM_PAD,
  }
}

// ---------- the renderer: one renderer, every consumer ----------
// buildTreeSvg(), headerMarkup(), directoryMarkup() and treeCss() are the
// single source for what this chart is. The live preview, the .svg download,
// the export document and the print pages all drink from their output, so
// nothing about a card or a connector is ever implemented twice and the
// panel cannot drift from the file.

/** The chart as one SVG string, escaped everywhere a person's own words
 *  appear. Connectors are drawn before the cards so they sit underneath:
 *  one parent draws a direct line to the child; two parents drop to a small
 *  horizontal join bar — the family-unit elbow — and one drop falls from
 *  the bar's midpoint to the child. Cards carry data-person-id and are
 *  focusable, so the preview can select them by delegation with a keyboard
 *  path that costs the file nothing. */
function buildTreeSvg(people: Person[], selectedId: string | null): string {
  if (people.length === 0) return ''
  const layout = layoutTree(people)
  const r1 = (n: number): string => String(Math.round(n * 10) / 10)
  const out: string[] = []
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r1(layout.width)} ${r1(layout.height)}" width="${r1(layout.width)}" height="${r1(layout.height)}" role="img" aria-label="${escapeHtml(`Family tree: ${people.length} ${people.length === 1 ? 'person' : 'people'} across ${layout.generations.length} ${layout.generations.length === 1 ? 'generation' : 'generations'}`)}" style="display:block;width:100%;height:auto;min-width:${r1(layout.width)}px;min-height:${r1(layout.height)}px;font-family:${escapeHtml(SANS_STACK)}">`,
  )
  out.push(`<rect x="0" y="0" width="${r1(layout.width)}" height="${r1(layout.height)}" fill="${PLAN_BG}"/>`)
  // The generation labels own the left edge: "Generation 1" is the oldest
  // band, counted from the chart's own roots.
  for (const g of layout.generations) {
    const y = TOP_PAD + g * (CARD_H + BAND_GAP) + CARD_H / 2 + 4
    out.push(`<text x="16" y="${r1(y)}" font-size="11" font-weight="600" fill="${PLAN_ACCENT}" style="letter-spacing:.08em">Generation ${g + 1}</text>`)
  }
  for (const card of layout.cards) {
    const refs = card.person.parents.filter((pid): pid is string => pid !== null)
    if (refs.length === 0) continue
    const childX = card.x + CARD_W / 2
    const childY = card.y
    const parents = refs.map((pid) => layout.byId.get(pid)).filter((c): c is LaidCard => c !== undefined)
    if (parents.length === 0) continue
    if (parents.length === 1) {
      const p = parents[0]
      const px = p.x + CARD_W / 2
      const py = p.y + CARD_H
      out.push(`<path d="M ${r1(px)} ${r1(py)} L ${r1(childX)} ${r1(childY)}" fill="none" stroke="${CONNECTOR}" stroke-width="1.5" stroke-linecap="round"/>`)
    } else {
      const a = parents[0]
      const b = parents[1]
      const ax = a.x + CARD_W / 2
      const ay = a.y + CARD_H
      const bx = b.x + CARD_W / 2
      const by = b.y + CARD_H
      const yJoin = (Math.max(ay, by) + childY) / 2
      const midX = (ax + bx) / 2
      out.push(
        `<path d="M ${r1(ax)} ${r1(ay)} L ${r1(ax)} ${r1(yJoin)} L ${r1(bx)} ${r1(yJoin)} L ${r1(bx)} ${r1(by)} M ${r1(midX)} ${r1(yJoin)} L ${r1(midX)} ${r1(childY)}" fill="none" stroke="${CONNECTOR}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
      )
    }
  }
  for (const card of layout.cards) {
    const p = card.person
    const name = p.fullName.trim() || 'Unnamed'
    // The card clips the name at NAME_CLIP; the tooltip carries the full
    // line, so nothing the family wrote is ever lost to the clip.
    const shown = name.length > NAME_CLIP ? `${name.slice(0, NAME_CLIP - 1)}…` : name
    const years = yearsLine(p.born, p.died)
    const note = p.note.trim()
    const selected = p.id === selectedId
    out.push(`<g data-person-id="${escapeHtml(p.id)}" tabindex="0" role="button" aria-label="${escapeHtml(`${name}, ${years}`)}" style="cursor:pointer;outline:none">`)
    out.push(`<title>${escapeHtml(note !== '' ? `${name} — ${years} — ${note}` : `${name} — ${years}`)}</title>`)
    out.push(
      `<rect x="${r1(card.x)}" y="${r1(card.y)}" width="${CARD_W}" height="${CARD_H}" rx="10" fill="${selected ? CARD_FILL_SELECTED : CARD_FILL}" stroke="${selected ? PLAN_ACCENT : PLAN_EDGE}" stroke-width="${selected ? '2' : '1'}"/>`,
    )
    out.push(`<text x="${r1(card.x + 12)}" y="${r1(card.y + 26)}" font-size="13" font-weight="600" fill="${PLAN_TEXT}">${escapeHtml(shown)}</text>`)
    out.push(`<text x="${r1(card.x + 12)}" y="${r1(card.y + 46)}" font-size="11" fill="${PLAN_MUTED}" style="font-family:${escapeHtml(MONO_STACK)}">${escapeHtml(years)}</text>`)
    out.push('</g>')
  }
  out.push('</svg>')
  return out.join('\n')
}

/** The wrapper CSS for the header, directory and footer pages — shared by
 *  the export document and the print root, the way the house shares its
 *  plan CSS. The SVG carries its own inline styles and needs none of this. */
function treeCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${PLAN_BG};color:${PLAN_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.ft-page{box-sizing:border-box;padding:2.2rem 1.8rem;background:${PLAN_BG}}`,
    `${prefix}.ft-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${PLAN_ACCENT}}${prefix}.ft-cover,.ft-directory{margin:0}`,
    `${prefix}.ft-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}${prefix}.ft-rule{width:4rem;height:3px;border-radius:999px;background:${PLAN_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.ft-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${PLAN_MUTED};overflow-wrap:anywhere}${prefix}.ft-meta-line strong{color:${PLAN_TEXT};font-weight:600}`,
    `${prefix}.ft-section-title{margin:0 0 .9rem;font-size:1.3rem;font-weight:700}`,
    `${prefix}.ft-chart{margin:1rem 0 0;overflow-x:auto}${prefix}.ft-chart-cap{margin:.5rem 0 0;font-size:.85rem;color:${PLAN_MUTED}}`,
    `${prefix}.ft-dtable{width:100%;border-collapse:collapse;font-size:.9rem;margin:0}`,
    `${prefix}.ft-dtable th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${PLAN_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}${prefix}.ft-dtable th.num,${prefix}.ft-dtable td.num{text-align:right;font-variant-numeric:tabular-nums}`,
    `${prefix}.ft-dtable td{padding:.38rem .55rem;border-bottom:1px solid ${PLAN_EDGE};vertical-align:top;overflow-wrap:anywhere}`,
    `${prefix}.ft-dir-note{margin:.6rem 0 0;font-size:.82rem;color:${PLAN_MUTED};font-style:italic}${prefix}.ft-contact{margin:0 0 1rem;font-size:.9rem;color:${PLAN_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.ft-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${PLAN_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${PLAN_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function headerMarkup(meta: TreeMeta, peopleCount: number): string {
  const title = meta.title.trim() || 'Family tree'
  const family = meta.familyName.trim()
  const note = meta.note.trim()
  return [
    `<header class="ft-cover"><p class="ft-kicker">Family tree · ${peopleCount} ${peopleCount === 1 ? 'person' : 'people'}</p><h1 class="ft-cover-title">${escapeHtml(title)}</h1><div class="ft-rule" aria-hidden="true"></div>`,
    family ? `<p class="ft-meta-line"><strong>Family</strong> ${escapeHtml(family)}</p>` : '',
    note ? `<p class="ft-meta-line">${escapeHtml(note)}</p>` : '',
    '</header>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The person directory: name, generation, born, died, parents' names and
 *  the note — in band order, so the table reads the way the chart draws. A
 *  dash means the field was left empty; the chart prints what you know. */
function directoryMarkup(people: Person[]): string {
  if (people.length === 0) return ''
  const layout = layoutTree(people)
  const byId = new Map(people.map((p): [string, Person] => [p.id, p]))
  const rows = layout.cards
    .map((card) => {
      const p = card.person
      const parents = p.parents
        .map((pid) => (pid === null ? null : byId.get(pid)?.fullName.trim() || null))
        .filter((n): n is string => n !== null)
        .join(' · ')
      return `<tr><td>${escapeHtml(p.fullName.trim() || 'Unnamed')}</td><td class="num">${card.generation + 1}</td><td>${escapeHtml(p.born.trim() || '—')}</td><td>${escapeHtml(p.died.trim() || '—')}</td><td>${escapeHtml(parents || '—')}</td><td>${escapeHtml(p.note.trim() || '—')}</td></tr>`
    })
    .join('\n')
  return [
    '<section class="ft-directory">',
    '<h2 class="ft-section-title">The person directory</h2>',
    '<table class="ft-dtable"><thead><tr><th scope="col">Person</th><th scope="col" class="num">Gen</th><th scope="col">Born</th><th scope="col">Died</th><th scope="col">Parents</th><th scope="col">Note</th></tr></thead>',
    `<tbody>${rows}</tbody></table>`,
    '<p class="ft-dir-note">Generation numbers count from the oldest ancestors on the chart; a dash means the field was left empty — the chart prints what you know, not what it guesses.</p>',
    '</section>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the header, the
// chart, the person directory — and zero JavaScript, because a family
// tree's navigation is the chart itself. The footer says so, plainly.
function buildTreeDocument(meta: TreeMeta, people: Person[]): string {
  const title = escapeHtml(meta.title.trim() || 'Family tree')
  const chart = buildTreeSvg(people, null)
  const contact = meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'body{margin:0;display:flex;justify-content:center}',
    '.ft-root{max-width:60rem;width:100%}',
    treeCss('.ft-root', '.ft-root '),
    '</style></head><body><main class="ft-root">',
    `<div class="ft-page">${headerMarkup(meta, people.length)}</div>`,
    `<div class="ft-page"><div class="ft-chart">${chart}</div><p class="ft-chart-cap">The chart is drawn from the parent references; bands are generations, oldest at the top. Wide charts scroll sideways.</p></div>`,
    `<div class="ft-page">${directoryMarkup(people)}</div>`,
    contact ? `<p class="ft-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="ft-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Family Tree Studio</span><span>This file carries zero JavaScript.</span></footer>',
    '</main></body></html>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what
 *  doesn't validate, clamp the list to its cap, and keep a parent reference
 *  only when it names a person that actually exists and is not the person
 *  itself — a corrupt or half-written key never becomes a broken chart, and
 *  orphaned links (which the guards make near-impossible anyway) are nulled
 *  before they can draw. */
function loadStored(): { meta: TreeMeta; people: Person[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    if (!Array.isArray(e.people)) return null
    const m = isObj(e.meta) ? e.meta : {}
    const people: Person[] = (e.people as unknown[])
      .filter(isObj)
      .slice(0, MAX_PEOPLE)
      .map((r): Person => {
        const rawParents = Array.isArray(r.parents) ? (r.parents as unknown[]).slice(0, 2) : []
        const slot = (i: number): string | null => {
          const v = rawParents[i]
          return typeof v === 'string' && v !== '' ? v : null
        }
        return {
          id: str(r.id) || mkId(),
          fullName: str(r.fullName).slice(0, 80),
          born: str(r.born).slice(0, 16),
          died: str(r.died).slice(0, 16),
          note: str(r.note).slice(0, 160),
          parents: [slot(0), slot(1)],
        }
      })
    const ids = new Set(people.map((p) => p.id))
    const cleaned: Person[] = people.map((p): Person => {
      const raw0 = p.parents[0]
      const raw1 = p.parents[1]
      const a = raw0 !== null && raw0 !== p.id && ids.has(raw0) ? raw0 : null
      const b = raw1 !== null && raw1 !== p.id && ids.has(raw1) ? raw1 : null
      return { ...p, parents: [a, b !== a ? b : null] }
    })
    return {
      meta: {
        title: str(m.title).slice(0, 160),
        familyName: str(m.familyName).slice(0, 80),
        note: str(m.note).slice(0, 200),
        footer: str(m.footer).slice(0, 160),
      },
      people: cleaned,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

// The preview: the board scrolls on both axes — wide trees sideways, deep
// trees down — with a thin scrollbar; cards take a pointer cursor and a
// visible focus ring for the keyboard path. The people list shares the
// thin-scrollbar treatment.
const PREVIEW_CSS = [
  `${PREVIEW_SEL}{max-height:36rem;overflow:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px;height:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
  `${PREVIEW_SEL} g[data-person-id]{cursor:pointer;outline:none}`,
  `${PREVIEW_SEL} g[data-person-id]:focus-visible rect{stroke:${PLAN_ACCENT};stroke-width:2}`,
  `#${PEOPLE_SCROLL_ID}::-webkit-scrollbar{width:6px}#${PEOPLE_SCROLL_ID}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header, the chart
// and the person directory — the browser's own dialog turns that into the
// PDF. The svg's min-width and min-height are dropped here so the whole
// tree scales to the paper instead of clipping at the edge.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.ft-print-page{page-break-after:always}',
  '.ft-print-page:last-child{page-break-after:auto}',
  `#${PRINT_ROOT} svg{min-width:0!important;min-height:0!important}`,
  '}',
  '@page{size:A4 landscape;margin:12mm 14mm}',
  treeCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// The Sharma line — a three-generation sample whose content doubles as the
// tool's own documentation: a "c." birth year typed honestly, exactly one
// living person (Died left empty, so the card prints "2013 –"), exactly two
// notes, a deliberate single-parent link on Suresh, and children who list
// their Sharma parent alone because spouses outside the line are not drawn.
function sampleFamily(): { meta: TreeMeta; people: Person[] } {
  const meta: TreeMeta = {
    title: 'The Sharma line',
    familyName: 'Sharma',
    note: 'A three-generation sample with illustrative dates. Spouses outside the line are not drawn, so children list their Sharma parent alone.',
    footer: 'The family keeps the master copy — this is the working draft.',
  }
  const arjun: Person = { id: mkId(), fullName: 'Arjun Sharma', born: '1929', died: '2011', note: '', parents: [null, null] }
  const kavita: Person = { id: mkId(), fullName: 'Kavita Sharma', born: 'c. 1930', died: '2019', note: 'The "c." is deliberate — her year was remembered loosely, and free text types exactly what the family knows.', parents: [null, null] }
  const rohan: Person = { id: mkId(), fullName: 'Rohan Sharma', born: '1952', died: '2020', note: '', parents: [arjun.id, kavita.id] }
  const meera: Person = { id: mkId(), fullName: 'Meera Sharma', born: '1955', died: '2021', note: '', parents: [arjun.id, kavita.id] }
  const suresh: Person = { id: mkId(), fullName: 'Suresh Sharma', born: '1963', died: '2001', note: 'One parent, on purpose — his mother was never named in the papers, and the empty slot says so.', parents: [arjun.id, null] }
  const anjali: Person = { id: mkId(), fullName: 'Anjali Sharma', born: '1977', died: '2023', note: '', parents: [rohan.id, null] }
  const vikram: Person = { id: mkId(), fullName: 'Vikram Sharma', born: '1981', died: '2022', note: '', parents: [rohan.id, null] }
  const priya: Person = { id: mkId(), fullName: 'Priya Sharma', born: '1986', died: '2018', note: '', parents: [meera.id, null] }
  const ishan: Person = { id: mkId(), fullName: 'Ishan Sharma', born: '1990', died: '2024', note: '', parents: [meera.id, null] }
  const dev: Person = { id: mkId(), fullName: 'Dev Sharma', born: '1994', died: '2021', note: '', parents: [suresh.id, null] }
  const tara: Person = { id: mkId(), fullName: 'Tara Sharma', born: '2013', died: '', note: '', parents: [meera.id, null] }
  return { meta, people: [arjun, kavita, rohan, meera, suresh, anjali, vikram, priya, ishan, dev, tara] }
}

// ---------- small JSX economy helpers ----------
// The labeled fields and the quiet icon actions repeat a lot; these keep the
// file inside its house line budget without hiding any behavior.

function TextField({ id, label, hint, value, onChange, placeholder, max }: { id: string; label: string; hint?: string; value: string; onChange: (v: string) => void; placeholder: string; max: number }) {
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

export function FamilyTreeTool() {
  // Defaults on both server and client for the first render; the stored tree
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [meta, setMeta] = useState<TreeMeta>({ title: '', familyName: '', note: '', footer: '' })
  const [people, setPeople] = useState<Person[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [draft, setDraft] = useState({ name: '', born: '', died: '', note: '' })
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty tree.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, people }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, people, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a tree is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && stored.people.length > 0) {
        setMeta(stored.meta)
        setPeople(stored.people)
      } else {
        const sample = sampleFamily()
        setMeta(sample.meta)
        setPeople(sample.people)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // The live math banner, computed from the references and never stored —
  // it cannot disagree with the chart. Orphaned references should not exist
  // (the guards refuse looping or self links, deletion nulls the slots that
  // pointed at the person, and loadStored sanitizes on the way in), but the
  // count is real: if any ever appear, the banner names them instead of
  // pretending zero.
  const stats = useMemo(() => {
    const gens = computeGenerations(people)
    const genCount = people.length === 0 ? 0 : Math.max(...[...gens.values()]) + 1
    const withNotes = people.filter((p) => p.note.trim() !== '').length
    const missingBorn = people.filter((p) => p.born.trim() === '').length
    const idSet = new Set(people.map((p) => p.id))
    let orphans = 0
    for (const p of people) {
      for (const pid of p.parents) {
        if (pid !== null && !idSet.has(pid)) orphans += 1
      }
    }
    return { genCount, withNotes, missingBorn, orphans }
  }, [people])

  // One renderer, every consumer: the preview injects the chart with the
  // selection applied, the file consumers get the chart without it — the
  // selection is a panel state, not a fact about the family.
  const treeSvg = useMemo(() => buildTreeSvg(people, selectedId), [people, selectedId])
  const exportSvg = useMemo(() => buildTreeSvg(people, null), [people])
  const exportHtml = useMemo(() => (people.length > 0 ? buildTreeDocument(meta, people) : ''), [meta, people])

  const hasPeople = people.length > 0
  const atPeopleCap = people.length >= MAX_PEOPLE
  const selected = selectedId !== null ? (people.find((p) => p.id === selectedId) ?? null) : null
  const selectedChildren = selected !== null ? people.filter((p) => p.parents.some((pid) => pid === selected.id)) : []

  const updateMeta = (patch: Partial<TreeMeta>) => setMeta((m) => ({ ...m, ...patch }))
  const updatePerson = (id: string, patch: Partial<Omit<Person, 'id' | 'parents'>>) =>
    setPeople((cur) => cur.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  const nameOf = (pid: string | null): string => {
    if (pid === null) return 'not named'
    const found = people.find((q) => q.id === pid)
    return found ? (found.fullName.trim() || 'Unnamed') : 'not on the chart'
  }

  const chooseParent = (e: ChangeEvent<HTMLSelectElement>, person: Person, slot: 0 | 1) => {
    const next = e.target.value
    const prev = person.parents[slot] ?? ''
    if (next === prev) return
    const revert = () => {
      // React only re-renders on state change, and a refusal changes
      // nothing — the DOM select is reset by hand so a refused choice is
      // never left sitting in the picker.
      e.target.value = prev
    }
    if (next === '') {
      setPeople((cur) => cur.map((q) => (q.id === person.id ? withParent(q, slot, null) : q)))
      return
    }
    const candidate = people.find((q) => q.id === next)
    if (!candidate) {
      revert()
      return
    }
    const candidateName = candidate.fullName.trim() || 'Unnamed'
    const other = person.parents[slot === 0 ? 1 : 0]
    if (other === next) {
      toast.error(`${candidateName} is already Parent ${slot === 0 ? '2' : '1'} — one person, one slot`)
      revert()
      return
    }
    // The honest core: walk up the parent graph from the proposed parent;
    // if the walk reaches the person being edited, the choice loops the
    // tree and is refused with the reason named.
    if (wouldLoop(people, person.id, next)) {
      toast.error(loopToast(person, candidate))
      revert()
      return
    }
    setPeople((cur) => cur.map((q) => (q.id === person.id ? withParent(q, slot, next) : q)))
  }

  const removePerson = (id: string) => {
    setPeople((cur) =>
      cur
        .filter((p) => p.id !== id)
        .map((p): Person => ({
          ...p,
          // Deleting a person nulls the slots that pointed at them — the
          // children keep their other parent, and nothing dangles.
          parents: [p.parents[0] === id ? null : p.parents[0], p.parents[1] === id ? null : p.parents[1]],
        })),
    )
    setSelectedId((cur) => (cur === id ? null : cur))
  }

  const addPerson = () => {
    if (people.length >= MAX_PEOPLE) {
      toast.error(`${MAX_PEOPLE} people is the cap — a line that big wants two charts anyway`)
      return
    }
    const name = draft.name.trim()
    if (name === '') {
      toast.error('A name is required — even "Unknown" will do')
      return
    }
    // newPerson() makes the slotless default; the draft fills the fields.
    const person: Person = {
      ...newPerson(),
      fullName: name.slice(0, 80),
      born: draft.born.trim().slice(0, 16),
      died: draft.died.trim().slice(0, 16),
      note: draft.note.trim().slice(0, 160),
    }
    setPeople([...people, person])
    setDraft({ name: '', born: '', died: '', note: '' })
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', familyName: '', note: '', footer: '' })
    setPeople([])
    setSelectedId(null)
    setDraft({ name: '', born: '', died: '', note: '' })
  }

  const loadSample = () => {
    const sample = sampleFamily()
    setMeta(sample.meta)
    setPeople(sample.people)
    setSelectedId(null)
  }

  // Card selection by delegation: the board injects the renderer's SVG
  // string, so the handlers live on the wrapper and read the data-person-id
  // off whatever was clicked — mouse for everyone, Enter or Space for the
  // keyboard (the cards are focusable in the string itself).
  const onBoardClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target
    if (!(target instanceof Element)) return
    const id = target.closest('[data-person-id]')?.getAttribute('data-person-id')
    if (id) setSelectedId(id)
  }

  const onBoardKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const target = e.target
    if (!(target instanceof Element)) return
    const card = target.closest('[data-person-id]')
    if (!card) return
    e.preventDefault()
    const id = card.getAttribute('data-person-id')
    if (id) setSelectedId(id)
  }

  const downloadSvg = () => {
    if (!hasPeople) return
    try {
      const name = meta.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'family-tree'
      downloadBlob(new Blob([exportSvg], { type: 'image/svg+xml;charset=utf-8' }), `${name}.svg`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasPeople) return
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="familytree-sample">
            <Network className="size-4" aria-hidden="true" /> Load the sample tree
          </Button>
          {hasPeople && (
            <p className="text-xs tabular-nums text-muted-foreground" data-testid="familytree-stats">
              {people.length} {people.length === 1 ? 'person' : 'people'} &middot; {stats.genCount} {stats.genCount === 1 ? 'generation' : 'generations'} &middot; {stats.withNotes} with notes &middot; {stats.missingBorn} missing a birth year
              {stats.orphans > 0 ? ` · ${stats.orphans} orphaned reference${stats.orphans === 1 ? '' : 's'} — the loader cleans these` : ''}
            </p>
          )}
        </div>
        {hasPeople && (
          <TwoStepClear
            question="Delete every person, link and the stored tree from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="familytree-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. minmax(0,1fr) respects the track. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="familytree-meta">
            <p className="text-xs font-medium text-muted-foreground">The chart header</p>
            <div className="mt-3 space-y-3">
              <TextField id="ft-f-title" label="Title" value={meta.title} onChange={(v) => updateMeta({ title: v })} placeholder="The Sharma line" max={160} />
              <TextField id="ft-f-family" label="Family name" value={meta.familyName} onChange={(v) => updateMeta({ familyName: v })} placeholder="Sharma" max={80} />
              <div>
                <Label htmlFor="ft-f-note">Note (optional)</Label>
                <Textarea id="ft-f-note" value={meta.note} onChange={(e) => updateMeta({ note: e.target.value.slice(0, 200) })} rows={2} placeholder="What this chart covers, and what it skips." className="mt-1.5 min-h-16" />
              </div>
              <TextField id="ft-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Corrections go to the family album" max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="familytree-people">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The people</p>
              <p className="text-xs tabular-nums text-muted-foreground">{people.length} of {MAX_PEOPLE}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              A person is a name, free-text years, an optional note, and up to two parents chosen from the other people on the chart.
            </p>
            {hasPeople ? (
              <div id={PEOPLE_SCROLL_ID} className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {people.map((p, i) => {
                  const label = p.fullName.trim() || `person ${i + 1}`
                  const parentOptions = people.filter((q) => q.id !== p.id)
                  return (
                    <div key={p.id} className={cn('rounded-lg border p-2.5', p.id === selectedId ? 'border-primary/60 bg-primary/5' : 'bg-background')}>
                      <div className="flex items-center gap-1.5">
                        <span className="w-5 shrink-0 text-[10px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
                        <Input value={p.fullName} onChange={(e) => updatePerson(p.id, { fullName: e.target.value })} placeholder="Full name" maxLength={80} aria-label={`Name of ${label}`} className="min-w-0 flex-1" />
                        <IconAction label={`Delete ${label}`} onClick={() => removePerson(p.id)}>
                          <Trash2 className="size-4" aria-hidden="true" />
                        </IconAction>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Input value={p.born} onChange={(e) => updatePerson(p.id, { born: e.target.value })} placeholder="1948 or c. 1902" maxLength={16} aria-label={`Born (free text) for ${label}`} className="w-36 shrink-0 font-mono text-xs" />
                        <Input value={p.died} onChange={(e) => updatePerson(p.id, { died: e.target.value })} placeholder="empty if living" maxLength={16} aria-label={`Died (free text) for ${label}`} className="w-36 shrink-0 font-mono text-xs" />
                        <div className="flex min-w-0 items-center gap-1">
                          <Label htmlFor={`ft-p1-${p.id}`} className="shrink-0 text-[10px] font-medium text-muted-foreground">Parent 1</Label>
                          <select id={`ft-p1-${p.id}`} value={p.parents[0] ?? ''} onChange={(e) => chooseParent(e, p, 0)} aria-label={`Parent 1 of ${label}`} className={cn(SELECT_CLS, 'min-w-0 max-w-40')}>
                            <option value="">Not named</option>
                            {parentOptions.map((q) => (
                              <option key={q.id} value={q.id}>{q.fullName.trim() || 'Unnamed'}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex min-w-0 items-center gap-1">
                          <Label htmlFor={`ft-p2-${p.id}`} className="shrink-0 text-[10px] font-medium text-muted-foreground">Parent 2</Label>
                          <select id={`ft-p2-${p.id}`} value={p.parents[1] ?? ''} onChange={(e) => chooseParent(e, p, 1)} aria-label={`Parent 2 of ${label}`} className={cn(SELECT_CLS, 'min-w-0 max-w-40')}>
                            <option value="">Not named</option>
                            {parentOptions.map((q) => (
                              <option key={q.id} value={q.id}>{q.fullName.trim() || 'Unnamed'}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <Input value={p.note} onChange={(e) => updatePerson(p.id, { note: e.target.value })} placeholder="Note — the story this line keeps (optional)" maxLength={160} aria-label={`Note for ${label}`} className="mt-2 text-xs" />
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No people yet. Add one below, or load the sample tree to see the shape.</p>
            )}
            <div className="mt-3 border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground">Add a person</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Full name" maxLength={80} aria-label="Name for the new person" className="min-w-40 flex-1" />
                <Input value={draft.born} onChange={(e) => setDraft({ ...draft, born: e.target.value })} placeholder="1948 or c. 1902" maxLength={16} aria-label="Born (free text) for the new person" className="w-40 shrink-0 font-mono text-xs" />
                <Input value={draft.died} onChange={(e) => setDraft({ ...draft, died: e.target.value })} placeholder="empty if living" maxLength={16} aria-label="Died (free text) for the new person" className="w-40 shrink-0 font-mono text-xs" />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Input value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="Note (optional)" maxLength={160} aria-label="Note for the new person" className="min-w-40 flex-1" />
                <Button type="button" variant="outline" size="sm" onClick={addPerson} disabled={atPeopleCap}>
                  <Plus className="size-4" aria-hidden="true" /> Add the person
                </Button>
              </div>
            </div>
            {atPeopleCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">{MAX_PEOPLE} people is the cap; a line that big wants two charts anyway.</p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Up to {MAX_PEOPLE} people. Years are free text — &ldquo;1948&rdquo;, &ldquo;c. 1902&rdquo;, or empty when nobody knows; leave Died empty for the living. Deleting a person clears the parent slots that pointed at them — children keep their other parent.
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The tree preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="familytree-preview">
              {hasPeople ? (
                <div
                  id={PREVIEW_ROOT}
                  role="group"
                  aria-label="Family tree preview — click a card to inspect that person"
                  data-testid="familytree-board"
                  onClick={onBoardClick}
                  onKeyDown={onBoardKeyDown}
                  dangerouslySetInnerHTML={{ __html: treeSvg }}
                />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Network className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No people yet. Add one, or load the sample tree.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: one renderer draws the chart and feeds the preview, the .svg download, the HTML export and the printout. Click a card — or Tab to it and press Enter — and the tray below lists that person&rsquo;s parents and children; wide charts scroll sideways.
            </p>
          </div>

          {selected && (
            <div className="rounded-xl border bg-card p-4" data-testid="familytree-tray">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">The selected person</p>
                <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedId(null)}>
                  <X className="size-4" aria-hidden="true" /> Clear
                </Button>
              </div>
              <p className="mt-1 text-sm font-semibold">{selected.fullName.trim() || 'Unnamed'}</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {yearsLine(selected.born, selected.died)}
                {selected.died.trim() === '' ? ' · living' : ''}
              </p>
              {selected.note.trim() !== '' && <p className="mt-1 text-xs italic text-muted-foreground">{selected.note}</p>}
              <div className="mt-2 border-t pt-2 text-xs text-muted-foreground">
                <p>Parent 1: {nameOf(selected.parents[0])} &middot; Parent 2: {nameOf(selected.parents[1])}</p>
                <p className="mt-1">
                  {selectedChildren.length > 0
                    ? `Children (${selectedChildren.length}): ${selectedChildren.map((c) => c.fullName.trim() || 'Unnamed').join(' · ')}`
                    : 'Children: none on the chart'}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Computed live from the references — nothing extra is stored. The selection lives in this panel; the files print no highlight.</p>
            </div>
          )}

          <div className="rounded-xl border bg-card p-4" data-testid="familytree-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadSvg} disabled={!hasPeople}>
                <Download className="size-4" aria-hidden="true" /> Download the chart
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasPeople} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The .svg is the chart alone, named from the title. The copy is one standalone page with zero JavaScript: the chart, a person directory — name, generation, born, died, parents, note — and a footer that says the file carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="familytree-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasPeople}>
                <Printer className="size-4" aria-hidden="true" /> Print the tree
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header, the chart and the person directory on A4 landscape; the browser&rsquo;s own dialog does the PDF. The tree scales to the paper — very wide charts shrink, and the .svg download keeps them full size.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_PEOPLE} people is the cap, named where it binds, and a person carries at most two parent references, each pointing at a person on this
        chart; dates are free text — the chart prints exactly what you type, &ldquo;c. 1930&rdquo; included, and guesses nothing. Mind Map scatters freeform boxes for
        any idea; Schema Studio draws database tables and their foreign keys; Flowchart Maker draws process steps and decisions — nothing drew lineage with parent
        links and generation bands, so this one does. Biological parents as references, at most two per person, half-siblings and adoptions are yours to note in the
        free-text fields. Nothing here touches the network: the tree is built, laid out, exported and printed locally, and persists under {STORAGE_KEY} in this
        browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: people are added, linked, laid out, exported and printed locally, and the only thing stored is the tree itself under one localStorage key in this browser — no account, no sync." />

      {/* Print-only: the header, the chart and the person directory, laid
          out from the same renderer output as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasPeople && (
          <>
            <div className="ft-print-page" dangerouslySetInnerHTML={{ __html: headerMarkup(meta, people.length) }} />
            <div className="ft-print-page" dangerouslySetInnerHTML={{ __html: `<div class="ft-chart">${exportSvg}</div>` }} />
            <div className="ft-print-page" dangerouslySetInnerHTML={{ __html: directoryMarkup(people) }} />
          </>
        )}
      </div>
    </div>
  )
}
