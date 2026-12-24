'use client'

// Syllabus Builder — the course written down before it runs, in this tab: a
// header for the course's facts and a description, up to sixteen weeks with
// a topic, up to four readings and a note, the assessments with weights that
// sum live — "sums to 95% — 5% open" is counted amber, never silently
// rebalanced — and a five-band grading scale whose cutoffs are checked for
// descending order, flagged never fixed. One renderer draws every section
// and feeds every consumer — the live preview, the standalone HTML export
// (zero JavaScript: the header, the description, the week-by-week, the
// assessment table with its sum line, the grading bands, and a footer that
// says the file carries no script) and the print pages all drink from the
// same well, so the syllabus you look at is the syllabus you get. Storage is
// this browser only, under one localStorage key; nothing uploads, nothing
// syncs. The neighbors are named: Study Planner plans the student's own
// week, Flashcards drill recall, Quiz Generator writes questions, Grade
// Calculator computes a score after the fact — nothing wrote the course
// itself, so this does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, BookOpen, Check, Copy, Download, Plus, Printer, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface SyllabusMeta {
  title: string
  code: string
  /** Free text on purpose: "Autumn term", "Summer intensive, weeks 1–6". */
  term: string
  instructor: string
  /** Optional contact line carried onto the export's footer. */
  contact: string
  description: string
}

/** One week of the course: a label, a topic, up to four readings, a note. */
interface Week {
  id: string
  label: string
  topic: string
  readings: string[]
  note: string
}

/** One assessment: a name, a weight as free text ("15", "15%", or words —
 *  what does not parse is counted "as written", never a made-up number),
 *  a week reference as free text, and a note. */
interface Assessment {
  id: string
  name: string
  weight: string
  week: string
  note: string
}

/** One band of the grading scale: a label and a cutoff. Five rows, editable
 *  in place — the scale is the course's own, not this tool's opinion. */
interface Band {
  id: string
  label: string
  cutoff: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-syllabus-v1'
const MAX_WEEKS = 16
const MAX_ASSESSMENTS = 12
const MAX_READINGS = 4

// The syllabus's fixed look: the house paper ground, ink text, one green
// accent — not a theme panel on purpose; the brief is the course, not skins.
const SYL_BG = '#fbf7ee'
const SYL_TEXT = '#241c11'
const SYL_MUTED = '#6f6455'
const SYL_ACCENT = '#33604a'
const SYL_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'syllabus-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'syllabus-print-root'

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

/** Parse a free-text weight: "15", "15%", " 12.5 " all work; words return
 *  null and the caller keeps the text verbatim — never a made-up number. */
function parseWeight(raw: string): number | null {
  const t = raw.trim().replace(/%$/, '').trim()
  if (!t) return null
  const n = Number(t)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

interface WeightMath {
  sum: number
  parsedCount: number
  blankCount: number
  writtenCount: number
}

function weightMathFor(assessments: Assessment[]): WeightMath {
  let sum = 0
  let parsedCount = 0
  let blankCount = 0
  let writtenCount = 0
  for (const a of assessments) {
    const w = parseWeight(a.weight)
    if (w === null) {
      if (a.weight.trim() === '') blankCount += 1
      else writtenCount += 1
      continue
    }
    sum += w
    parsedCount += 1
  }
  return { sum, parsedCount, blankCount, writtenCount }
}

/** The honest weight line: "sums to 100%", "sums to 95% — 5% open",
 *  "sums to 110% — 10% over", with the as-written weights named. */
function weightLine(m: WeightMath): string {
  const bits: string[] = []
  const rounded = Math.round(m.sum * 10) / 10
  if (rounded === 100) bits.push('weights sum to 100%')
  else if (rounded < 100) bits.push(`weights sum to ${rounded}% \u2014 ${Math.round((100 - rounded) * 10) / 10}% open`)
  else bits.push(`weights sum to ${rounded}% \u2014 ${Math.round((rounded - 100) * 10) / 10}% over`)
  if (m.blankCount > 0) bits.push(`${m.blankCount} blank`)
  if (m.writtenCount > 0) bits.push(`${m.writtenCount} as written`)
  return bits.join(' \u00B7 ')
}

/** The cutoffs that parse must walk strictly downward — a scale that climbs
 *  is flagged, never silently fixed. */
function bandOrderProblem(bands: Band[]): string | null {
  const parsed = bands
    .map((b) => ({ label: b.label.trim() || 'unnamed band', cutoff: parseWeight(b.cutoff) }))
    .filter((b) => b.cutoff !== null) as Array<{ label: string; cutoff: number }>
  for (let i = 1; i < parsed.length; i++) {
    if (parsed[i].cutoff >= parsed[i - 1].cutoff) {
      return `\u201C${parsed[i].label}\u201D (${parsed[i].cutoff}) does not sit below \u201C${parsed[i - 1].label}\u201D (${parsed[i - 1].cutoff})`
    }
  }
  return null
}

function newWeek(): Week {
  return { id: mkId(), label: '', topic: '', readings: [], note: '' }
}

function newAssessment(): Assessment {
  return { id: mkId(), name: '', weight: '', week: '', note: '' }
}

function weekLabel(w: Week, index: number): string {
  return w.label.trim() || `Week ${index + 1}`
}

function syllabusSlug(title: string): string {
  return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'syllabus'
}

// ---------- the renderer: one renderer, every consumer ----------
// syllabusCss(), headerMarkup(), weeksMarkup(), assessmentsMarkup(),
// bandsMarkup(), syllabusPageList() and buildSyllabusDocument() are the
// single source for what this syllabus is. The live preview, the exported
// document and the print pages all render their output, so nothing about a
// week is ever implemented twice and the file cannot drift from the panel.

function syllabusCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${SYL_BG};color:${SYL_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.sy-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${SYL_BG}}`,
    `${prefix}.sy-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${SYL_ACCENT}}`,
    `${prefix}.sy-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.sy-rule{width:4rem;height:3px;border-radius:999px;background:${SYL_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.sy-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${SYL_MUTED};overflow-wrap:anywhere}${prefix}.sy-meta-line strong{color:${SYL_TEXT};font-weight:600}`,
    `${prefix}.sy-desc{margin:.9rem 0 0;font-size:.98rem;overflow-wrap:anywhere;white-space:pre-wrap}`,
    `${prefix}.sy-section-title{margin:1.4rem 0 .9rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${SYL_EDGE}}`,
    `${prefix}.sy-week{margin:0 0 1.1rem;page-break-inside:avoid;padding-left:1rem;border-left:3px solid ${SYL_EDGE}}`,
    `${prefix}.sy-week-label{margin:0;font-size:.72rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${SYL_ACCENT}}`,
    `${prefix}.sy-week-topic{margin:.15rem 0 0;font-size:1.05rem;font-weight:600;overflow-wrap:anywhere}`,
    `${prefix}.sy-readings{margin:.4rem 0 0;padding:0;list-style:none}`,
    `${prefix}.sy-readings li{margin:.15rem 0;font-size:.9rem;color:${SYL_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.sy-week-note{margin:.35rem 0 0;font-size:.88rem;color:${SYL_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.sy-table{width:100%;border-collapse:collapse;font-size:.93rem;margin:0 0 1.3rem}`,
    `${prefix}.sy-table th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${SYL_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.sy-table td{padding:.38rem .55rem;border-bottom:1px solid ${SYL_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.sy-table th.num,.sy-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.sy-table tfoot td{font-weight:700;border-bottom:none;border-top:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.sy-flag{margin:.2rem 0 .8rem;padding:.45rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.sy-contact{margin:0 0 1rem;font-size:.9rem;color:${SYL_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.sy-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${SYL_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${SYL_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function headerMarkup(meta: SyllabusMeta, weeks: number, assessments: number, line: string): string {
  const title = meta.title.trim() || 'Untitled syllabus'
  const code = meta.code.trim()
  const term = meta.term.trim()
  const instructor = meta.instructor.trim()
  return [
    `<header class="sy-cover"><p class="sy-kicker">Syllabus \u00B7 ${weeks} ${weeks === 1 ? 'week' : 'weeks'} \u00B7 ${assessments} ${assessments === 1 ? 'assessment' : 'assessments'} \u00B7 ${escapeHtml(line)}</p><h1 class="sy-cover-title">${escapeHtml(title)}</h1><div class="sy-rule" aria-hidden="true"></div>`,
    code ? `<p class="sy-meta-line"><strong>Course code</strong> ${escapeHtml(code)}</p>` : '',
    term ? `<p class="sy-meta-line"><strong>Term</strong> ${escapeHtml(term)}</p>` : '',
    instructor ? `<p class="sy-meta-line"><strong>Instructor</strong> ${escapeHtml(instructor)}</p>` : '',
    meta.description.trim() ? `<p class="sy-desc">${escapeHtml(meta.description.trim())}</p>` : '',
    '</header>',
  ].filter((l) => l !== '').join('\n')
}

function weeksMarkup(weeks: Week[]): string {
  if (weeks.length === 0) return ''
  return weeks
    .map((w, i) => {
      const topic = w.topic.trim()
      const note = w.note.trim()
      const readings = w.readings.filter((r) => r.trim() !== '')
      return [
        `<section class="sy-week">`,
        `<p class="sy-week-label">${escapeHtml(weekLabel(w, i))}</p>`,
        topic ? `<p class="sy-week-topic">${escapeHtml(topic)}</p>` : '',
        readings.length > 0 ? `<ul class="sy-readings">${readings.map((r) => `<li>${escapeHtml(r.trim())}</li>`).join('')}</ul>` : '',
        note ? `<p class="sy-week-note">${escapeHtml(note)}</p>` : '',
        '</section>',
      ].filter((l) => l !== '').join('\n')
    })
    .join('\n')
}

function assessmentsMarkup(assessments: Assessment[], m: WeightMath): string {
  if (assessments.length === 0) return ''
  const rows = assessments
    .map((a) => {
      const weight = parseWeight(a.weight)
      const week = a.week.trim()
      const note = a.note.trim()
      const weightCell =
        weight !== null
          ? `${Math.round(weight * 10) / 10}%`
          : a.weight.trim() === ''
            ? '\u2014'
            : `${escapeHtml(a.weight.trim())} (as written)`
      return `<tr><td>${escapeHtml(a.name.trim() || 'Unnamed assessment')}</td><td>${week ? escapeHtml(week) : '\u2014'}</td><td class="num">${weightCell}</td><td>${note ? escapeHtml(note) : '\u2014'}</td></tr>`
    })
    .join('\n')
  const rounded = Math.round(m.sum * 10) / 10
  return [
    '<table class="sy-table"><thead><tr><th scope="col">Assessment</th><th scope="col">Week</th><th scope="col" class="num">Weight</th><th scope="col">Note</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    `<tfoot><tr><td>Total</td><td></td><td class="num">${rounded}%</td><td></td></tr></tfoot>`,
    '</table>',
    m.sum === 100 && m.blankCount === 0 && m.writtenCount === 0
      ? ''
      : `<p class="sy-flag">${escapeHtml(weightLine(m))} \u2014 counted, never rebalanced; the fix is yours to make.</p>`,
  ].join('\n')
}

function bandsMarkup(bands: Band[], problem: string | null): string {
  const rows = bands
    .map((b) => {
      const cutoff = parseWeight(b.cutoff)
      const label = b.label.trim()
      const cell = cutoff !== null ? `${Math.round(cutoff * 10) / 10}% and above` : b.cutoff.trim() === '' ? '\u2014' : `${escapeHtml(b.cutoff.trim())} (as written)`
      return `<tr><td>${escapeHtml(label || 'Unnamed band')}</td><td class="num">${cell}</td></tr>`
    })
    .join('\n')
  return [
    '<table class="sy-table"><thead><tr><th scope="col">Band</th><th scope="col" class="num">Cutoff</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    '</table>',
    problem ? `<p class="sy-flag">${escapeHtml(`The bands are not in descending order: ${problem} \u2014 flagged, never fixed.`)}</p>` : '',
    '<p style="margin:.2rem 0;font-size:.85rem;color:rgba(36,28,17,.55);font-style:italic">The scale is the course\u2019s own, checked for order \u2014 not this tool\u2019s opinion of what a grade should be.</p>',
  ].join('\n')
}

function syllabusPageList(meta: SyllabusMeta, weeks: Week[], assessments: Assessment[], bands: Band[], m: WeightMath, problem: string | null): string[] {
  const pages: string[] = []
  pages.push(`<div class="sy-page">${headerMarkup(meta, weeks.length, assessments.length, weightLine(m))}</div>`)
  if (weeks.length > 0) {
    pages.push(`<div class="sy-page"><h2 class="sy-section-title">The weeks</h2>${weeksMarkup(weeks)}</div>`)
  }
  if (assessments.length > 0) {
    pages.push(`<div class="sy-page"><h2 class="sy-section-title">The assessments</h2>${assessmentsMarkup(assessments, m)}</div>`)
  }
  pages.push(`<div class="sy-page"><h2 class="sy-section-title">The grading scale</h2>${bandsMarkup(bands, problem)}</div>`)
  return pages
}

// The standalone document: doctype, inline stylesheet, the header, the
// weeks, the assessments, the grading bands — and zero JavaScript, because
// a syllabus's navigation is scrolling, which is what pages do without
// script. The footer says so, plainly.
function buildSyllabusDocument(meta: SyllabusMeta, weeks: Week[], assessments: Assessment[], bands: Band[], m: WeightMath, problem: string | null): string {
  const title = escapeHtml(meta.title.trim() || 'Syllabus')
  const pages = syllabusPageList(meta, weeks, assessments, bands, m, problem).join('\n')
  const contact = meta.contact.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.sy-root{max-width:46rem;width:100%}',
    syllabusCss('.sy-root', '.sy-root '),
    '</style></head><body><main class="sy-root">',
    pages,
    contact ? `<p class="sy-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="sy-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Syllabus Builder</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the counts to their caps. The grading scale always opens
 *  as five rows — fewer padded with defaults, more dropped — so a half-written
 *  key still opens as a whole scale. */
function loadStored(): { meta: SyllabusMeta; weeks: Week[]; assessments: Assessment[]; bands: Band[] } | null {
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
    const weeks: Week[] = list(e.weeks, MAX_WEEKS).map((w) => ({
      id: str(w.id) || mkId(),
      label: str(w.label).slice(0, 80),
      topic: str(w.topic).slice(0, 160),
      readings: (Array.isArray(w.readings) ? (w.readings as unknown[]) : [])
        .filter((r): r is string => typeof r === 'string')
        .slice(0, MAX_READINGS)
        .map((r) => r.slice(0, 160)),
      note: str(w.note).slice(0, 160),
    }))
    const assessments: Assessment[] = list(e.assessments, MAX_ASSESSMENTS).map((a) => ({
      id: str(a.id) || mkId(),
      name: str(a.name).slice(0, 120),
      weight: str(a.weight).slice(0, 24),
      week: str(a.week).slice(0, 40),
      note: str(a.note).slice(0, 160),
    }))
    const defaultBands = defaultBands_()
    const bands: Band[] = list(e.bands, 5)
      .map((b, i) => ({
        id: str(b.id) || mkId(),
        label: str(b.label).slice(0, 40) || defaultBands[i]?.label || '',
        cutoff: str(b.cutoff).slice(0, 12),
      }))
    while (bands.length < 5) bands.push({ id: mkId(), label: defaultBands[bands.length]?.label ?? '', cutoff: '' })
    return {
      meta: {
        title: str(m.title).slice(0, 160),
        code: str(m.code).slice(0, 40),
        term: str(m.term).slice(0, 80),
        instructor: str(m.instructor).slice(0, 80),
        contact: str(m.contact).slice(0, 160),
        description: str(m.description).slice(0, 400),
      },
      weeks,
      assessments,
      bands,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  syllabusCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header, the weeks,
// the assessments and the grading scale — the browser's own dialog turns
// that into the PDF.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.sy-print-page{page-break-after:always}',
  '.sy-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  syllabusCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// A field-botany course whose content doubles as the tool's own
// documentation: every field — readings with page ranges, a weight left
// deliberately blank so the "open" arithmetic shows itself, a week written
// as words — is exercised before a word is typed. Five assessments sum to
// 85%, and the banner says 15% is open instead of inventing the rest.
function defaultBands_(): Band[] {
  return [
    { id: mkId(), label: 'A', cutoff: '85' },
    { id: mkId(), label: 'B', cutoff: '70' },
    { id: mkId(), label: 'C', cutoff: '55' },
    { id: mkId(), label: 'D', cutoff: '40' },
    { id: mkId(), label: 'F', cutoff: '0' },
  ]
}

function sampleSyllabus(): { meta: SyllabusMeta; weeks: Week[]; assessments: Assessment[]; bands: Band[] } {
  const meta: SyllabusMeta = {
    title: 'Field Botany 201 — plants of the county, ten weeks',
    code: 'BIO-201',
    term: 'Autumn term — field sessions meet Saturdays',
    instructor: 'D. Okafor, department of botany',
    contact: 'Notebook checks happen on the walk; bring the packet every week.',
    description:
      'A ten-week field course: the county\u2019s common plants, learned where they grow. Two Saturday walks, one herbarium collection, and a final walk that is the exam. The notebook is the course\u2019s spine \u2014 fifteen percent, checked as we go.',
  }
  const weeks: Week[] = [
    { label: 'Week 1', topic: 'What a plant is', readings: ['Zimmer, ch. 1', 'Course packet, pp. 1\u201314'], note: 'No walk \u2014 the campus quad counts as field site one.' },
    { label: 'Week 2', topic: 'Roots and soil', readings: ['Zimmer, ch. 2', 'Course packet, pp. 15\u201328'], note: 'Bring a hand lens; we dig two pits, not one.' },
    { label: 'Week 3', topic: 'Stems and transport', readings: ['Zimmer, ch. 3'], note: 'The sap-flow demo needs a cold morning; it may swap with week 4.' },
    { label: 'Week 4', topic: 'Leaves and light', readings: ['Zimmer, ch. 4', 'Packet key, leaf shapes'], note: 'Sketch three leaves by Friday \u2014 the notebook is 15%.' },
    { label: 'Week 5', topic: 'Flowers and their promises', readings: ['Zimmer, ch. 5', 'Course packet, pp. 29\u201341'], note: 'First Saturday walk: the river path.' },
    { label: 'Week 6', topic: 'Seeds and fruit', readings: ['Zimmer, ch. 6'], note: 'Collection lists handed out; pairs allowed, notebooks separate.' },
    { label: 'Week 7', topic: 'Field sketching, honestly', readings: ['Packet, the sketch guide'], note: 'No grades on the sketches \u2014 the practice is the point.' },
    { label: 'Week 8', topic: 'Grasses and trees of the county', readings: ['Zimmer, ch. 7', 'County key, trees'], note: 'Second Saturday walk: the ridge. Boots, not opinions.' },
    { label: 'Week 9', topic: 'The herbarium method', readings: ['Packet, pressing and mounting'], note: 'Presses provided; label format is in the packet, page 52.' },
    { label: 'Week 10', topic: 'The final walk', readings: [], note: 'The exam is the walk. No packet, no Zimmer \u2014 the county itself.' },
  ].map((w) => ({ ...newWeek(), ...w }))
  const assessments: Assessment[] = [
    { name: 'Field notebook, checked weekly', weight: '15', week: '1\u201310', note: 'The spine of the course \u2014 five entries by week 5, ten by week 10.' },
    { name: 'Quizzes, best four of five', weight: '20', week: '2\u20136', note: 'Ten minutes, at the start of the session; no make-ups, best four count.' },
    { name: 'Midterm practical', weight: '25', week: '5', note: 'Thirty specimens at stations; the key is allowed, the phone is not.' },
    { name: 'Herbarium collection', weight: '25', week: '9', note: 'Twelve pressed, mounted and labelled plants; the labels carry the weight.' },
    { name: 'Final walk', weight: '', week: '10', note: 'The weight is deliberately left open \u2014 the banner says so; set it before week 10.' },
  ].map((a) => ({ ...newAssessment(), ...a }))
  return { meta, weeks, assessments, bands: defaultBands_() }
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

export function SyllabusBuilderTool() {
  // Empty lists on both server and client for the first render; the stored
  // syllabus arrives after mount. Reading storage in the state initializer
  // would render a different first paint on each side, so it doesn't happen
  // here — and the scale is never less than whole.
  const [meta, setMeta] = useState<SyllabusMeta>({ title: '', code: '', term: '', instructor: '', contact: '', description: '' })
  const [weeks, setWeeks] = useState<Week[]>([])
  const [assessments, setAssessments] = useState<Assessment[]>([])
  const [bands, setBands] = useState<Band[]>(() => defaultBands_())
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty course.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, weeks, assessments, bands }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, weeks, assessments, bands, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a syllabus is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setMeta(stored.meta)
        setWeeks(stored.weeks)
        setAssessments(stored.assessments)
        setBands(stored.bands)
      } else {
        const sample = sampleSyllabus()
        setMeta(sample.meta)
        setWeeks(sample.weeks)
        setAssessments(sample.assessments)
        setBands(sample.bands)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const weights = useMemo(() => weightMathFor(assessments), [assessments])
  const bandProblem = useMemo(() => bandOrderProblem(bands), [bands])
  const hasContent = weeks.length + assessments.length > 0 || meta.title.trim() !== ''

  const updateMeta = (patch: Partial<SyllabusMeta>) => setMeta((m) => ({ ...m, ...patch }))

  const updateWeek = (id: string, patch: Partial<Omit<Week, 'id'>>) =>
    setWeeks((cur) => cur.map((w) => (w.id === id ? { ...w, ...patch } : w)))

  const moveWeek = (id: string, dir: -1 | 1) => {
    setWeeks((cur) => {
      const idx = cur.findIndex((w) => w.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const addWeek = () => {
    if (weeks.length >= MAX_WEEKS) {
      toast.error(`${MAX_WEEKS} weeks is the cap — a course that long is two courses`)
      return
    }
    setWeeks((cur) => [...cur, newWeek()])
  }

  const removeWeek = (id: string) => setWeeks((cur) => cur.filter((w) => w.id !== id))

  const addReading = (weekId: string) => {
    setWeeks((cur) =>
      cur.map((w) => {
        if (w.id !== weekId) return w
        if (w.readings.length >= MAX_READINGS) {
          toast.error(`${MAX_READINGS} readings is the cap for one week`)
          return w
        }
        return { ...w, readings: [...w.readings, ''] }
      }),
    )
  }

  const updateReading = (weekId: string, index: number, value: string) =>
    setWeeks((cur) =>
      cur.map((w) => (w.id === weekId ? { ...w, readings: w.readings.map((r, i) => (i === index ? value.slice(0, 160) : r)) } : w)),
    )

  const removeReading = (weekId: string, index: number) =>
    setWeeks((cur) => cur.map((w) => (w.id === weekId ? { ...w, readings: w.readings.filter((_, i) => i !== index) } : w)))

  const updateAssessment = (id: string, patch: Partial<Omit<Assessment, 'id'>>) =>
    setAssessments((cur) => cur.map((a) => (a.id === id ? { ...a, ...patch } : a)))

  const moveAssessment = (id: string, dir: -1 | 1) => {
    setAssessments((cur) => {
      const idx = cur.findIndex((a) => a.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const addAssessment = () => {
    if (assessments.length >= MAX_ASSESSMENTS) {
      toast.error(`${MAX_ASSESSMENTS} assessments is the cap — more than that and nobody passes`)
      return
    }
    setAssessments((cur) => [...cur, newAssessment()])
  }

  const removeAssessment = (id: string) => setAssessments((cur) => cur.filter((a) => a.id !== id))

  const updateBand = (id: string, patch: Partial<Omit<Band, 'id'>>) =>
    setBands((cur) => cur.map((b) => (b.id === id ? { ...b, ...patch } : b)))

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', code: '', term: '', instructor: '', contact: '', description: '' })
    setWeeks([])
    setAssessments([])
    setBands(defaultBands_())
  }

  const loadSample = () => {
    const sample = sampleSyllabus()
    setMeta(sample.meta)
    setWeeks(sample.weeks)
    setAssessments(sample.assessments)
    setBands(sample.bands)
  }

  // One renderer, two consumers: the preview injects the same header, weeks,
  // assessments and scale the export writes, and the export writes the very
  // same functions' output into the standalone document.
  const syllabusPages = useMemo(
    () => syllabusPageList(meta, weeks, assessments, bands, weights, bandProblem),
    [meta, weeks, assessments, bands, weights, bandProblem],
  )
  const exportHtml = useMemo(
    () => (hasContent ? buildSyllabusDocument(meta, weeks, assessments, bands, weights, bandProblem) : ''),
    [meta, weeks, assessments, bands, weights, bandProblem, hasContent],
  )

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${syllabusSlug(meta.title)}.html`)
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

  const weightTone = weights.sum === 100 && weights.blankCount === 0 && weights.writtenCount === 0

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="syllabus-sample">
            <BookOpen className="size-4" aria-hidden="true" /> Load the sample course
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {weeks.length} {weeks.length === 1 ? 'week' : 'weeks'} &middot; {assessments.length} {assessments.length === 1 ? 'assessment' : 'assessments'} &middot;{' '}
              {Math.round(weights.sum * 10) / 10}% weighted
            </p>
          )}
          {hasContent && !weightTone && (
            <p className="text-xs text-amber-600" aria-live="polite">
              {weightLine(weights)} &mdash; counted, never rebalanced
            </p>
          )}
          {bandProblem && (
            <p className="text-xs text-amber-600" aria-live="polite">
              Bands out of order &mdash; flagged, never fixed
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question="Delete every week, assessment, scale row and the stored syllabus from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="syllabus-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="syllabus-meta">
            <p className="text-xs font-medium text-muted-foreground">The course header</p>
            <div className="mt-3 space-y-3">
              <TextField id="sy-f-title" label="Course title" value={meta.title} onChange={(v) => updateMeta({ title: v })} placeholder="Field Botany 201 — plants of the county" max={160} />
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <TextField id="sy-f-code" label="Course code" value={meta.code} onChange={(v) => updateMeta({ code: v })} placeholder="BIO-201" max={40} />
                <TextField id="sy-f-term" label="Term (free text)" hint="&ldquo;Autumn term&rdquo;, &ldquo;Summer intensive&rdquo; — printed as typed." value={meta.term} onChange={(v) => updateMeta({ term: v })} placeholder="Autumn term" max={80} />
              </div>
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <TextField id="sy-f-instructor" label="Instructor" value={meta.instructor} onChange={(v) => updateMeta({ instructor: v })} placeholder="D. Okafor, department of botany" max={80} />
                <TextField id="sy-f-contact" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.contact} onChange={(v) => updateMeta({ contact: v })} placeholder="Notebook checks happen on the walk" max={160} />
              </div>
              <div className="min-w-0">
                <Label htmlFor="sy-f-desc">Course description</Label>
                <Textarea id="sy-f-desc" value={meta.description} onChange={(e) => updateMeta({ description: e.target.value.slice(0, 400) })} rows={3} placeholder="What the course is, in the words you would say to a student" className="mt-1.5 min-h-20" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="syllabus-weeks">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The weeks</p>
              <p className="text-xs tabular-nums text-muted-foreground">{weeks.length} of {MAX_WEEKS}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Weeks print in this row order &mdash; a summer course with six weeks and a term with sixteen both fit. Up to {MAX_READINGS} readings per week.
            </p>
            {weeks.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No weeks yet — add one below or load the sample course.</p>
            ) : (
              <div className="mt-3 max-h-[34rem] space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {weeks.map((w, i) => (
                  <div key={w.id} className="rounded-lg border bg-background p-2.5">
                    <div className="flex items-start gap-1.5">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-[8rem_minmax(0,1fr)]">
                          <Input value={w.label} onChange={(e) => updateWeek(w.id, { label: e.target.value.slice(0, 80) })} placeholder={`Week ${i + 1}`} maxLength={80} aria-label={`Label for week ${i + 1}`} className="min-w-0 text-sm" />
                          <Input value={w.topic} onChange={(e) => updateWeek(w.id, { topic: e.target.value.slice(0, 160) })} placeholder="Topic — what the week is about" maxLength={160} aria-label={`Topic for week ${i + 1}`} className="min-w-0 text-sm" />
                        </div>
                        {w.readings.map((r, ri) => (
                          <div key={ri} className="flex items-center gap-1.5">
                            <Input value={r} onChange={(e) => updateReading(w.id, ri, e.target.value)} placeholder="Reading — Zimmer, ch. 1, or a packet page range" maxLength={160} aria-label={`Reading ${ri + 1} for week ${i + 1}`} className="min-w-0 flex-1 font-mono text-xs" />
                            <IconAction label={`Remove reading ${ri + 1} from week ${i + 1}`} onClick={() => removeReading(w.id, ri)}><X className="size-4" aria-hidden="true" /></IconAction>
                          </div>
                        ))}
                        {w.readings.length < MAX_READINGS && (
                          <button type="button" onClick={() => addReading(w.id)} className="text-xs text-muted-foreground underline-offset-2 hover:underline" aria-label={`Add a reading to week ${i + 1}`}>
                            + add reading
                          </button>
                        )}
                        <Input value={w.note} onChange={(e) => updateWeek(w.id, { note: e.target.value.slice(0, 160) })} placeholder="Note — the walk, the swap, whatever the week carries" maxLength={160} aria-label={`Note for week ${i + 1}`} className="text-xs" />
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <IconAction label={`Move week ${i + 1} up`} disabled={i === 0} onClick={() => moveWeek(w.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                        <IconAction label={`Move week ${i + 1} down`} disabled={i === weeks.length - 1} onClick={() => moveWeek(w.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                        <IconAction label={`Delete week ${i + 1}`} onClick={() => removeWeek(w.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" onClick={addWeek} disabled={weeks.length >= MAX_WEEKS}>
                <Plus className="size-4" aria-hidden="true" /> Add week
              </Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="syllabus-assessments">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The assessments</p>
              <p className="text-xs tabular-nums text-muted-foreground">{assessments.length} of {MAX_ASSESSMENTS}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Weights are free text &mdash; &ldquo;15&rdquo;, &ldquo;15%&rdquo;, or words. What parses sums live; what doesn&rsquo;t counts as written, never a made-up number.
            </p>
            {assessments.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No assessments yet — the graded things the weeks feed into.</p>
            ) : (
              <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {assessments.map((a, i) => {
                  const parsed = parseWeight(a.weight)
                  const written = parsed === null && a.weight.trim() !== ''
                  return (
                    <div key={a.id} className="rounded-lg border bg-background p-2.5">
                      <div className="flex items-start gap-1.5">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-[minmax(0,1fr)_5rem_7rem]">
                            <Input value={a.name} onChange={(e) => updateAssessment(a.id, { name: e.target.value.slice(0, 120) })} placeholder="Field notebook, checked weekly" maxLength={120} aria-label={`Name for assessment ${i + 1}`} className="min-w-0 text-sm" />
                            <Input value={a.weight} onChange={(e) => updateAssessment(a.id, { weight: e.target.value.slice(0, 24) })} placeholder="15%" maxLength={24} inputMode="decimal" aria-label={`Weight for assessment ${i + 1}`} className={cn('min-w-0 font-mono text-xs tabular-nums', written && 'border-amber-500/60')} />
                            <Input value={a.week} onChange={(e) => updateAssessment(a.id, { week: e.target.value.slice(0, 40) })} placeholder="weeks 1–10" maxLength={40} aria-label={`Week for assessment ${i + 1}`} className="min-w-0 font-mono text-xs" />
                          </div>
                          <Input value={a.note} onChange={(e) => updateAssessment(a.id, { note: e.target.value.slice(0, 160) })} placeholder="Note — what counts, what doesn't" maxLength={160} aria-label={`Note for assessment ${i + 1}`} className="text-xs" />
                          {written && (
                            <p className="text-xs text-amber-600" aria-live="polite">
                              &ldquo;{a.weight.trim()}&rdquo; did not parse &mdash; counted as written, not as percent
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconAction label={`Move assessment ${i + 1} up`} disabled={i === 0} onClick={() => moveAssessment(a.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Move assessment ${i + 1} down`} disabled={i === assessments.length - 1} onClick={() => moveAssessment(a.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Delete assessment ${i + 1}`} onClick={() => removeAssessment(a.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addAssessment} disabled={assessments.length >= MAX_ASSESSMENTS}>
                <Plus className="size-4" aria-hidden="true" /> Add assessment
              </Button>
              <p className={cn('text-xs tabular-nums', weightTone ? 'text-muted-foreground' : 'text-amber-600')} aria-live="polite">
                {weightLine(weights)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="syllabus-bands">
            <p className="text-xs font-medium text-muted-foreground">The grading scale</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Five bands, editable in place &mdash; the scale is the course&rsquo;s own. Cutoffs that parse are checked for descending order; a scale that climbs is flagged, never fixed.
            </p>
            <div className="mt-3 space-y-2">
              {bands.map((b, i) => {
                const parsed = parseWeight(b.cutoff)
                const written = parsed === null && b.cutoff.trim() !== ''
                return (
                  <div key={b.id} className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-[8rem_minmax(0,1fr)]">
                    <Input value={b.label} onChange={(e) => updateBand(b.id, { label: e.target.value.slice(0, 40) })} placeholder={`Band ${i + 1}`} maxLength={40} aria-label={`Label for band ${i + 1}`} className="min-w-0 text-sm" />
                    <Input value={b.cutoff} onChange={(e) => updateBand(b.id, { cutoff: e.target.value.slice(0, 12) })} placeholder="85" maxLength={12} inputMode="decimal" aria-label={`Cutoff for band ${i + 1}`} className={cn('min-w-0 font-mono text-xs tabular-nums', written && 'border-amber-500/60')} />
                  </div>
                )
              })}
            </div>
            {bandProblem && (
              <p className="mt-3 text-xs text-amber-600" aria-live="polite">{bandProblem} &mdash; flagged, never fixed.</p>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The syllabus preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="syllabus-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: syllabusPages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <BookOpen className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No course yet. Type a title, add a week, or load the sample course.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes — header, weeks, assessments, grading scale.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="syllabus-math">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><BookOpen className="size-3.5" aria-hidden="true" /> The weights, counted</p>
              <p className="text-xs text-muted-foreground">live, never rebalanced</p>
            </div>
            {assessments.length > 0 ? (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-4">
                  <div><p className="text-xs text-muted-foreground">Sum</p><p className="text-2xl font-bold tabular-nums">{Math.round(weights.sum * 10) / 10}%</p></div>
                  <div><p className="text-xs text-muted-foreground">Parsed</p><p className="text-2xl font-bold tabular-nums">{weights.parsedCount}</p></div>
                  <div><p className="text-xs text-muted-foreground">Blank</p><p className="text-2xl font-bold tabular-nums">{weights.blankCount}</p></div>
                  <div><p className="text-xs text-muted-foreground">As written</p><p className="text-2xl font-bold tabular-nums">{weights.writtenCount}</p></div>
                </div>
                <p className={cn('mt-3 border-t pt-3 text-xs', weightTone ? 'text-muted-foreground' : 'text-amber-600')} aria-live="polite">
                  {weightLine(weights)} &mdash; {weightTone ? 'the scale is closed and honest.' : 'the open share is named, never invented.'}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No assessments yet — the weight arithmetic appears as they are added.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The sums are arithmetic over what the syllabus holds &mdash; they are not a recommendation, and this page never tells you what a course should weigh.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="syllabus-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the syllabus
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header, the description, the week-by-week with its readings, the assessment table with its sum
              line, the grading bands, and a footer that says it carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="syllabus-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the syllabus
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header, the weeks, the assessments and the scale on A4 portrait; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Study Planner plans the student&rsquo;s own week; Flashcards drill recall; Quiz Generator writes questions; Grade Calculator
        computes a score after the fact &mdash; nothing wrote the course itself, so this does. The weight sums and the band order are arithmetic, not policy:
        what a course should weigh is the instructor&rsquo;s call, not a formula in this tab. Nothing here touches the network: the syllabus is built, counted,
        exported and printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the syllabus is built, counted, exported and printed locally, and the only thing stored is the syllabus itself in this browser under one localStorage key." />

      {/* Print-only: the header, the weeks, the assessments and the grading
          scale, laid out from the same renderer output as the preview and
          the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent &&
          syllabusPages.map((page, i) => (
            <div key={i} className="sy-print-page" dangerouslySetInnerHTML={{ __html: page }} />
          ))}
      </div>
    </div>
  )
}
