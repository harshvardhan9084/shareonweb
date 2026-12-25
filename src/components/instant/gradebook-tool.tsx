'use client'

// Gradebook — a term's marks kept honestly, in one grid: students down the
// side, assignments across the top, one cell per mark. The header carries
// the course name ("Algebra II — Period 3"), the term as free text and an
// optional owner line, carried onto the export and the printout. Up to 40
// students, each a free-text name with a stable color dot hashed from the
// student — manual order everywhere, no auto-sorting — and up to 20
// assignments, each a name, a max score as a plain number (commas
// stripped) and an optional weight. A blank max sits that column out of
// the percentage math, flagged amber, its scores still shown as written;
// a blank weight counts as 1, and that rule is printed above the averages.
// Scores are typed straight into the grid, free text or plain numbers,
// printed verbatim — a blank cell is not graded yet, never a zero, and a
// mark that does not parse stays as written, out of the math, never
// repaired. The math runs only over what parses: a student's average is
// Σ(score ÷ max × weight) ÷ Σ(weights) over the columns where the mark
// and the max both parse — a dash when nothing does — and each column's
// class mean is the mean of the parsed marks ÷ the max; a totals band
// counts students, assignments, entered marks and blanks. Amber flags are
// counted, never blocking: duplicate names, a score above its max (kept
// as written), a max that is blank or does not parse, and the notice that
// weights are half-written — blanks count as 1. One renderer builds the
// sheet as an HTML string that feeds the live preview, the zero-JavaScript
// standalone export and the print pages (A4 LANDSCAPE on purpose — the
// grid needs the width), so the sheet you look at is the sheet you print.
// Storage is this browser only, under one localStorage key
// (kontivo-gradebook-v1); JSON export and import refuse a defective file
// by name and never apply it half-way. The sample — six students, the four
// named assignments and one column left without a max — loads on first
// visit only. The page says plainly what it is not: not a report card and
// not grading advice — arithmetic over what is written; the grade book
// never grades the teacher. Attendance Register marks who showed up,
// Syllabus Builder plans the course, the CGPA and Grade tools convert one
// student's number — nothing kept the term's marks; this one does.

import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Copy, Download, GraduationCap, Plus, Printer, RotateCcw, Trash2, TriangleAlert, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** One student: a free-text name and the marks typed so far, keyed by
 *  assignment id. A missing key (or a blank one) is not graded yet — a
 *  blank is never stored as a zero. */
interface GbStudent {
  id: string
  name: string
  scores: Record<string, string>
}

/** One assignment: a name, a max score as plain-number text (commas
 *  stripped by the parser; blank max = the column sits out of the
 *  percentage math, flagged amber), and an optional weight as
 *  plain-number text (blank counts as 1 — the stated rule). */
interface GbAssignment {
  id: string
  name: string
  max: string
  weight: string
}

/** The whole persisted shape — the storage key, the JSON export and the
 *  JSON import all agree on it. */
interface GradebookStore {
  course: string
  term: string
  owner: string
  students: GbStudent[]
  assignments: GbAssignment[]
}

/** One score cell, computed: the text as typed (trimmed), the parsed
 *  number (null when blank or unparseable), whether it is entered, and
 *  whether it sits above the column's max — kept as written, flagged. */
interface CellMath {
  raw: string
  parsed: number | null
  entered: boolean
  over: boolean
}

/** One assignment column, computed: the parsed max (null when blank or
 *  unparseable), the resolved weight (blank resolves to 1; a weight that
 *  does not parse is null and the column sits out of every weighted
 *  average), and the class mean claimed only when the max parses and at
 *  least one mark in the column does. */
interface AssignmentMath {
  assignment: GbAssignment
  name: string
  maxRaw: string
  maxBlank: boolean
  max: number | null
  maxWritten: boolean
  wRaw: string
  wBlank: boolean
  weight: number | null
  weightWritten: boolean
  classMean: number | null
}

/** One student row, computed: the cells aligned with the assignment
 *  order, the weighted average percent claimed only over columns where
 *  the mark and the max both parse, and how many columns entered it. */
interface StudentMath {
  student: GbStudent
  name: string
  dot: string
  cells: CellMath[]
  average: number | null
  counted: number
}

/** One amber flag: where, and what is wrong. Flags are counted, never
 *  blocking — the sheet still exports and prints. */
interface GbFlag {
  where: string
  reason: string
}

/** Everything the renderers (preview, export, print) and the live page
 *  need, computed once so no consumer can drift from another. */
interface GradebookView {
  assignments: AssignmentMath[]
  students: StudentMath[]
  dupStudents: Array<{ display: string; count: number }>
  dupAssignments: Array<{ display: string; count: number }>
  enteredMarks: number
  blankCells: number
  weightsHalf: boolean
  flags: GbFlag[]
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-gradebook-v1'
const MAX_STUDENTS = 40
const MAX_ASSIGNMENTS = 20
const NAME_CAP = 60
const NUM_CAP = 12
const SCORE_CAP = 16

// The sheet's fixed look: the house paper ground, ink text, one green
// accent — the export and the printout wear it; the live page wears the
// app's own theme, because the inputs are inputs, not a paper mock. Amber
// (#b45309) is reserved for the honest flags.
const GK_BG = '#fbf7ee'
const GK_TEXT = '#241c11'
const GK_MUTED = '#6f6455'
const GK_ACCENT = '#33604a'
const GK_EDGE = 'rgba(36,28,17,.14)'
const GK_AMBER = '#b45309'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'gradebook-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'gradebook-print-root'

// Copied from the exemplar: the bare-input look at the 44px touch floor on
// phones, the compact desktop scale returning at sm and up. The grid cells
// and every bare control in the cards wear it.
const SELECT_CLS = 'min-h-11 sm:h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// The twelve dot colors — warm and green grounds only (no blues), picked by
// hashing the student's id, so a dot is stable through renames and two
// students never share one by chance of render order.
const DOT_PALETTE: ReadonlyArray<string> = [
  '#a14536', '#33604a', '#8a6d1f', '#7c4a8a', '#b45309', '#5f6b2e',
  '#a13a5e', '#2e6b6b', '#6b4a2e', '#4a7d3a', '#7d2e3f', '#9c5e1f',
]

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes.
 *  Every user-typed string passes through this before it reaches the
 *  sheet — no exceptions. */
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

/**
 * Parse a plain-number field (max, weight, score) honestly: commas and
 * spaces are stripped, so "1,200" works; anything else — "18/20",
 * "absent", "see notebook" — returns null and the caller keeps the text
 * verbatim, never a made-up number. A blank is blank, handled by the
 * caller: a blank score is not graded yet, a blank max sits the column
 * out of the percentage math, a blank weight counts as 1.
 */
function parsePlainNumber(raw: string): number | null {
  const t = raw.trim().replace(/[,\s]/g, '')
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/** 91.2% — averages print with one decimal, the grouping people know. */
function fmtPct(n: number): string {
  return `${n.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`
}

/** The stable dot: a deterministic hash of the student's id into the fixed
 *  palette — never random, never render-order, never name-dependent. */
function dotFor(id: string): string {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return DOT_PALETTE[h % DOT_PALETTE.length]
}

// ---------- the honest math, computed once ----------

/**
 * The whole gradebook, computed once for every consumer — the live grid,
 * the preview, the export document and the print pages all read these
 * numbers. Nothing is invented: a blank cell is not graded yet (never a
 * zero); a mark that does not parse stays as written, out of the math; a
 * blank max sits its column out of the percentage math; a blank weight
 * counts as 1; a weight that does not parse sits its column out too —
 * the average runs only over what honestly parses, or prints a dash.
 */
function computeGradebookView(state: GradebookStore): GradebookView {
  const assignments: AssignmentMath[] = state.assignments.map((a) => {
    const maxRaw = a.max.trim()
    const maxBlank = maxRaw === ''
    const max = maxBlank ? null : parsePlainNumber(maxRaw)
    const wRaw = a.weight.trim()
    const wBlank = wRaw === ''
    const weight = wBlank ? 1 : parsePlainNumber(wRaw)
    const parsedScores: number[] = []
    for (const st of state.students) {
      const raw = (st.scores[a.id] ?? '').trim()
      if (raw === '') continue
      const p = parsePlainNumber(raw)
      if (p !== null) parsedScores.push(p)
    }
    const classMean =
      max !== null && parsedScores.length > 0
        ? (parsedScores.reduce((x, y) => x + y, 0) / parsedScores.length / max) * 100
        : null
    return {
      assignment: a,
      name: a.name.trim() || 'Unnamed assignment',
      maxRaw,
      maxBlank,
      max,
      maxWritten: !maxBlank && max === null,
      wRaw,
      wBlank,
      weight,
      weightWritten: !wBlank && weight === null,
      classMean,
    }
  })

  const students: StudentMath[] = state.students.map((st) => {
    const cells = assignments.map((am) => {
      const raw = (st.scores[am.assignment.id] ?? '').trim()
      const entered = raw !== ''
      const parsed = entered ? parsePlainNumber(raw) : null
      const over = parsed !== null && am.max !== null && parsed > am.max
      return { raw, parsed, entered, over }
    })
    let num = 0
    let den = 0
    let counted = 0
    assignments.forEach((am, c) => {
      const cell = cells[c]
      if (am.max === null || am.weight === null || cell.parsed === null) return
      num += (cell.parsed / am.max) * am.weight
      den += am.weight
      counted += 1
    })
    const average = den > 0 ? (num / den) * 100 : null
    return { student: st, name: st.name.trim() || 'Unnamed student', dot: dotFor(st.id), cells, average, counted }
  })

  // Duplicates, normalized lowercase, insertion order kept — counted,
  // never blocked.
  const countNames = (rows: Array<{ key: string; display: string }>): Array<{ display: string; count: number }> => {
    const m = new Map<string, { display: string; count: number }>()
    for (const r of rows) {
      if (r.key === '') continue
      const hit = m.get(r.key)
      if (hit) hit.count += 1
      else m.set(r.key, { display: r.display, count: 1 })
    }
    return [...m.values()].filter((d) => d.count > 1)
  }
  const dupStudents = countNames(students.map((sm) => ({ key: sm.student.name.trim().toLowerCase(), display: sm.student.name.trim() })))
  const dupAssignments = countNames(assignments.map((am) => ({ key: am.assignment.name.trim().toLowerCase(), display: am.assignment.name.trim() })))

  let enteredMarks = 0
  for (const sm of students) for (const cell of sm.cells) if (cell.entered) enteredMarks += 1
  const blankCells = students.length * assignments.length - enteredMarks

  const weightsHalf = assignments.some((am) => am.wRaw !== '') && assignments.some((am) => am.wBlank)

  // Amber flags, in the stated order: duplicate student names, duplicate
  // assignment names, scores above their max, blank or unparsable maxes,
  // and the half-written weights notice.
  const flags: GbFlag[] = []
  for (const d of dupStudents) {
    flags.push({ where: 'The roster', reason: `${d.count} students share the name \u201C${d.display}\u201D \u2014 counted, never blocked` })
  }
  for (const d of dupAssignments) {
    flags.push({ where: 'The assignments', reason: `${d.count} assignments share the name \u201C${d.display}\u201D \u2014 counted, never blocked` })
  }
  students.forEach((sm) => {
    sm.cells.forEach((cell, c) => {
      const am = assignments[c]
      if (cell.over && am.max !== null) {
        flags.push({ where: `${sm.name} \u00B7 ${am.name}`, reason: `\u201C${cell.raw}\u201D is above the max ${am.max} \u2014 kept as written` })
      }
    })
  })
  for (const am of assignments) {
    if (am.maxBlank) {
      flags.push({ where: am.name, reason: 'no max \u2014 the column sits out of the percentage math; its scores still show as written' })
    } else if (am.maxWritten) {
      flags.push({ where: am.name, reason: `the max \u201C${am.maxRaw}\u201D does not parse as a number \u2014 the column sits out of the percentage math` })
    }
  }
  if (weightsHalf) {
    flags.push({ where: 'The weights', reason: 'weights half-written \u2014 blanks count as 1' })
  }

  return { assignments, students, dupStudents, dupAssignments, enteredMarks, blankCells, weightsHalf, flags }
}

// ---------- the renderer: one renderer, every consumer ----------
// gkCss(), headerMarkup(), totalsMarkup(), flagsMarkup(), gridTableMarkup(),
// docBodyMarkup() and buildGradebookDocument() are the single source for
// what this sheet is — the live preview, the exported file and the print
// pages all render their output, so nothing about the gradebook is ever
// implemented twice and the file cannot drift from the averages and flags
// the page shows.

function gkCss(root: string, prefix = ''): string {
  return [
    `${root}{box-sizing:border-box;margin:0;padding:2.4rem 1.6rem;background:${GK_BG};color:${GK_TEXT};font-family:${SANS_STACK};line-height:1.55}`,
    `${prefix}.gk-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${GK_ACCENT}}`,
    `${prefix}.gk-cover-title{margin:0;font-size:1.9rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.gk-meta{margin:.5rem 0 0;font-size:.9rem;color:${GK_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.gk-rule{width:4rem;height:3px;border-radius:999px;background:${GK_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.gk-stance{margin:0;font-size:.85rem;color:${GK_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.gk-totals{margin:1.2rem 0 0;padding:.5rem .7rem;border:1px solid ${GK_EDGE};border-radius:.5rem;font-size:.85rem;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}`,
    `${prefix}.gk-flag{margin:1rem 0 0;padding:.55rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.gk-flag p{margin:.2rem 0}`,
    `${prefix}.gk-section-title{margin:1.4rem 0 .5rem;font-size:1.2rem;font-weight:700;padding-top:1rem;border-top:1px solid ${GK_EDGE};page-break-after:avoid}`,
    `${prefix}.gk-note{margin:0 0 .7rem;font-size:.82rem;color:rgba(36,28,17,.55);font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.gk-table-wrap{overflow-x:auto}`,
    `${prefix}.gk-table{width:100%;border-collapse:collapse;font-size:.82rem;margin:0}`,
    `${prefix}.gk-table th{padding:.4rem .45rem;border-bottom:2px solid rgba(36,28,17,.25);text-align:center;font-size:.72rem;font-weight:600;color:${GK_MUTED};vertical-align:bottom;overflow-wrap:anywhere}`,
    `${prefix}.gk-table tbody th{padding:.34rem .45rem;border-bottom:1px solid ${GK_EDGE};text-align:left;font-size:.85rem;font-weight:600;color:${GK_TEXT};vertical-align:middle}`,
    `${prefix}.gk-table td{padding:.34rem .45rem;border-bottom:1px solid ${GK_EDGE};text-align:center;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}`,
    `${prefix}.gk-table tfoot th,${prefix}.gk-table tfoot td{border-bottom:none;border-top:2px solid rgba(36,28,17,.25);font-weight:600}`,
    `${prefix}.gk-table tr{page-break-inside:avoid}`,
    `${prefix}.gk-name{text-align:left}`,
    `${prefix}.gk-aname{font-weight:600}`,
    `${prefix}.gk-sub{display:block;font-size:.6rem;font-weight:500;letter-spacing:.04em;color:${GK_MUTED};margin-top:.15rem}`,
    `${prefix}.gk-amber{color:${GK_AMBER}}`,
    `${prefix}.gk-dot{display:inline-block;width:.55rem;height:.55rem;border-radius:999px;margin-right:.35rem;vertical-align:middle}`,
    `${prefix}.gk-over{color:${GK_AMBER};font-weight:700}`,
    `${prefix}.gk-avg,.gk-mean{font-weight:600}`,
    `${prefix}.gk-dash{color:${GK_MUTED}}`,
    `${prefix}.gk-empty{margin:.6rem 0;font-size:.9rem;color:${GK_MUTED};font-style:italic}`,
    `${prefix}.gk-foot{margin:1.6rem 0 2.2rem;padding-top:1rem;border-top:1px solid ${GK_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${GK_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The cover: the course as typed (or the honest default), the term and
 *  the owner line when present, and the one sentence that says what this
 *  page is not. */
function headerMarkup(state: GradebookStore, view: GradebookView): string {
  const meta: string[] = []
  const term = state.term.trim()
  const owner = state.owner.trim()
  if (term !== '') meta.push(`Term: ${escapeHtml(term)}`)
  if (owner !== '') meta.push(escapeHtml(owner))
  const nS = view.students.length
  const nA = view.assignments.length
  return [
    '<header class="gk-cover">',
    `<p class="gk-kicker">Gradebook \u00B7 ${nS} ${nS === 1 ? 'student' : 'students'} \u00B7 ${nA} ${nA === 1 ? 'assignment' : 'assignments'}</p>`,
    `<h1 class="gk-cover-title">${escapeHtml(state.course.trim() || 'The term\u2019s marks')}</h1>`,
    meta.length > 0 ? `<p class="gk-meta">${meta.join(' \u00B7 ')}</p>` : '',
    '<div class="gk-rule" aria-hidden="true"></div>',
    '<p class="gk-stance">Arithmetic over what is written \u2014 not a report card, not grading advice; the grade book never grades the teacher.</p>',
    '</header>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The totals band: students, assignments, entered marks, blanks. Numbers
 *  only — nothing here is user text, so no escaping is needed. */
function totalsMarkup(view: GradebookView): string {
  const nS = view.students.length
  const nA = view.assignments.length
  const entered = view.enteredMarks
  const blanks = view.blankCells
  return `<p class="gk-totals">${nS} ${nS === 1 ? 'student' : 'students'} \u00B7 ${nA} ${nA === 1 ? 'assignment' : 'assignments'} \u00B7 ${entered} ${entered === 1 ? 'mark' : 'marks'} entered \u00B7 ${blanks} ${blanks === 1 ? 'blank' : 'blanks'} not graded yet</p>`
}

/** The amber flags the sheet carries with it — counted, never blocking. */
function flagsMarkup(view: GradebookView): string {
  if (view.flags.length === 0) return ''
  return `<div class="gk-flag">${view.flags
    .map((f) => `<p>${escapeHtml(f.where)} \u2014 ${escapeHtml(f.reason)}</p>`)
    .join('')}</div>`
}

/** The marks grid as a table: students in manual order with their dots,
 *  scores verbatim (blank = an honest dash), averages and class means
 *  only where the math could honestly run. */
function gridTableMarkup(view: GradebookView): string {
  if (view.students.length === 0 || view.assignments.length === 0) {
    return '<p class="gk-empty">The grid starts when both exist \u2014 students down the side, assignments across the top.</p>'
  }
  const head = view.assignments
    .map((am) => {
      const maxPart = am.maxBlank
        ? '<span class="gk-amber">no max</span>'
        : am.max !== null
          ? `/ ${escapeHtml(am.maxRaw)}`
          : `<span class="gk-amber">\u201C${escapeHtml(am.maxRaw)}\u201D as written</span>`
      const wPart = am.wBlank
        ? 'weight \u2014'
        : am.weight !== null
          ? `weight ${escapeHtml(am.wRaw)}`
          : `<span class="gk-amber">weight \u201C${escapeHtml(am.wRaw)}\u201D as written</span>`
      return `<th scope="col"><span class="gk-aname">${escapeHtml(am.name)}</span><span class="gk-sub">${maxPart} \u00B7 ${wPart}</span></th>`
    })
    .join('')
  const body = view.students
    .map((sm) => {
      const cells = sm.cells
        .map((cell, c) => {
          const am = view.assignments[c]
          if (!cell.entered) return '<td><span class="gk-dash">\u2014</span></td>'
          return `<td${cell.over && am.max !== null ? ' class="gk-over"' : ''}>${escapeHtml(cell.raw)}</td>`
        })
        .join('')
      const avgCell =
        sm.average !== null
          ? `<td class="gk-avg">${fmtPct(sm.average)}</td>`
          : '<td class="gk-avg"><span class="gk-dash">\u2014</span></td>'
      return `<tr><th scope="row" class="gk-name"><span class="gk-dot" style="background:${sm.dot}"></span>${escapeHtml(sm.name)}</th>${cells}${avgCell}</tr>`
    })
    .join('')
  const means = view.assignments
    .map((am) =>
      am.classMean !== null
        ? `<td class="gk-mean">${fmtPct(am.classMean)}</td>`
        : '<td class="gk-mean"><span class="gk-dash">\u2014</span></td>',
    )
    .join('')
  return [
    '<div class="gk-table-wrap">',
    '<table class="gk-table">',
    `<thead><tr><th scope="col" class="gk-name">Student</th>${head}<th scope="col">Average</th></tr></thead>`,
    `<tbody>${body}</tbody>`,
    `<tfoot><tr><th scope="row" class="gk-name">Class mean</th>${means}<td><span class="gk-dash">\u2014</span></td></tr></tfoot>`,
    '</table></div>',
  ].join('\n')
}

function docBodyMarkup(state: GradebookStore, view: GradebookView): string {
  return [
    headerMarkup(state, view),
    totalsMarkup(view),
    flagsMarkup(view),
    '<h2 class="gk-section-title">The marks grid</h2>',
    '<p class="gk-note">A blank weight counts as 1. A blank cell is not graded yet \u2014 never a zero; every average runs only over what is written, and a dash means the math could not honestly run.</p>',
    gridTableMarkup(view),
    '<footer class="gk-foot"><span>Built with ShareOnWeb\u2019s Gradebook</span><span>This file carries no JavaScript \u2014 the averages were computed when the file was written.</span></footer>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the header, the
// totals band, the flags, the whole grid, and zero JavaScript — the
// averages are frozen at write time, which the footer says out loud. Its
// own print block lays A4 landscape for anyone who prints the export
// directly: the grid needs the width.
function buildGradebookDocument(state: GradebookStore, view: GradebookView): string {
  const docTitle = escapeHtml(state.course.trim() || 'Gradebook')
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${docTitle}</title><style>`,
    'html{overflow-x:auto}',
    'body{margin:0;display:flex;justify-content:center}',
    '.gk-root{max-width:64rem;width:100%}',
    gkCss('.gk-root', '.gk-root '),
    '@media print{body{display:block}.gk-root{max-width:none}.gk-table-wrap{overflow:visible}.gk-section-title{page-break-after:avoid}}',
    '@page{size:A4 landscape;margin:10mm 12mm}',
    '</style></head><body><main class="gk-root">',
    docBodyMarkup(state, view),
    '</main></body></html>',
  ].join('\n')
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  gkCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:42rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
  // The card lists (students, assignments) scroll too — same thin bar.
  '.gk-list{scrollbar-width:thin}',
  '.gk-list::-webkit-scrollbar{width:6px}',
  '.gk-list::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}',
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the whole sheet —
// the header, the totals, the flags, the grid. A4 LANDSCAPE on purpose:
// students across and assignments along need the width. Rows stay whole
// across breaks and the header row repeats on every page.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  `#${PRINT_ROOT} .gk-table-wrap{overflow:visible}`,
  `#${PRINT_ROOT} .gk-cover-title{font-size:18pt}`,
  `#${PRINT_ROOT} .gk-section-title{page-break-after:avoid}`,
  `#${PRINT_ROOT} thead{display:table-header-group}`,
  '}',
  '@page{size:A4 landscape;margin:10mm 12mm}',
  gkCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the strict door: storage load and JSON import ----------

type ImportResult = { ok: true; store: GradebookStore } | { ok: false; defect: string }

/**
 * Validate the whole document before anything is applied: the header,
 * every assignment, every student, every mark. The first defect refuses
 * the file — named precisely enough to fix ("student 5 has no name") —
 * and nothing is ever half-applied. The localStorage load goes through
 * this same door: a defective stored state is refused by name too, never
 * half-applied.
 */
function validateStore(raw: unknown): ImportResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, defect: 'the file has no gradebook at the top \u2014 it is not an object' }
  }
  const o = raw as Record<string, unknown>
  for (const f of ['course', 'term', 'owner'] as const) {
    if (typeof o[f] !== 'string') return { ok: false, defect: `${f} is missing or not text` }
  }
  if (!Array.isArray(o.assignments)) return { ok: false, defect: 'assignments is missing or not a list' }
  if (o.assignments.length > MAX_ASSIGNMENTS) {
    return { ok: false, defect: `${o.assignments.length} assignments \u2014 the cap is ${MAX_ASSIGNMENTS}` }
  }
  const seenIds = new Set<string>()
  const assignmentIds = new Set<string>()
  const assignments: GbAssignment[] = []
  for (let i = 0; i < o.assignments.length; i++) {
    const ra = o.assignments[i]
    if (typeof ra !== 'object' || ra === null || Array.isArray(ra)) {
      return { ok: false, defect: `assignment ${i + 1} is not an object` }
    }
    const a = ra as Record<string, unknown>
    const id = typeof a.id === 'string' ? a.id.trim() : ''
    if (!/^[\w-]+$/.test(id)) {
      return { ok: false, defect: `assignment ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
    }
    if (seenIds.has(id)) return { ok: false, defect: `id "${id}" appears twice` }
    if (typeof a.name !== 'string') return { ok: false, defect: `assignment ${i + 1} has no name` }
    if (typeof a.max !== 'string') return { ok: false, defect: `assignment ${i + 1} has a max that is not text` }
    if (typeof a.weight !== 'string') return { ok: false, defect: `assignment ${i + 1} has a weight that is not text` }
    seenIds.add(id)
    assignmentIds.add(id)
    assignments.push({ id, name: a.name.slice(0, NAME_CAP), max: a.max.slice(0, NUM_CAP), weight: a.weight.slice(0, NUM_CAP) })
  }
  if (!Array.isArray(o.students)) return { ok: false, defect: 'students is missing or not a list' }
  if (o.students.length > MAX_STUDENTS) {
    return { ok: false, defect: `${o.students.length} students \u2014 the cap is ${MAX_STUDENTS}` }
  }
  const students: GbStudent[] = []
  for (let i = 0; i < o.students.length; i++) {
    const rs = o.students[i]
    if (typeof rs !== 'object' || rs === null || Array.isArray(rs)) {
      return { ok: false, defect: `student ${i + 1} is not an object` }
    }
    const s = rs as Record<string, unknown>
    const id = typeof s.id === 'string' ? s.id.trim() : ''
    if (!/^[\w-]+$/.test(id)) {
      return { ok: false, defect: `student ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
    }
    if (seenIds.has(id)) return { ok: false, defect: `id "${id}" appears twice` }
    if (typeof s.name !== 'string') return { ok: false, defect: `student ${i + 1} has no name` }
    if (typeof s.scores !== 'object' || s.scores === null || Array.isArray(s.scores)) {
      return { ok: false, defect: `student ${i + 1} has no marks table \u2014 scores must be an object keyed by assignment id` }
    }
    const scores: Record<string, string> = {}
    for (const [aid, val] of Object.entries(s.scores as Record<string, unknown>)) {
      if (!assignmentIds.has(aid)) {
        return { ok: false, defect: `student ${i + 1} has a mark keyed \u201C${aid}\u201D, which is not an assignment on the sheet` }
      }
      if (typeof val !== 'string') {
        return { ok: false, defect: `student ${i + 1} has a mark for \u201C${aid}\u201D that is not text` }
      }
      scores[aid] = val.slice(0, SCORE_CAP)
    }
    seenIds.add(id)
    students.push({ id, name: s.name.slice(0, NAME_CAP), scores })
  }
  return {
    ok: true,
    store: {
      course: (o.course as string).slice(0, 80),
      term: (o.term as string).slice(0, 40),
      owner: (o.owner as string).slice(0, 120),
      students,
      assignments,
    },
  }
}

// ---------- the sample ----------

// A real term, built to exercise the features in one look: six students
// across the four named assignments — Quiz 1 / 20, Problem set 2 / 25,
// Midterm / 80 (weighted 2), Quiz 2 / 20 — with a few blank cells (a blank
// is never a zero), Amara's 21 in the /20 column (kept as written, flagged
// above-max), and a fifth Reflection column left without a max so the
// blank-max flag demonstrates itself. Midterm's weight set while the rest
// stay blank raises the half-written weights notice.
function sampleStore(): GradebookStore {
  const assignments: GbAssignment[] = [
    { id: 'gk-as-quiz1', name: 'Quiz 1', max: '20', weight: '' },
    { id: 'gk-as-ps2', name: 'Problem set 2', max: '25', weight: '' },
    { id: 'gk-as-midterm', name: 'Midterm', max: '80', weight: '2' },
    { id: 'gk-as-quiz2', name: 'Quiz 2', max: '20', weight: '' },
    { id: 'gk-as-reflection', name: 'Reflection', max: '', weight: '' },
  ]
  const students: GbStudent[] = [
    { id: 'gk-st-riley', name: 'Riley B.', scores: { 'gk-as-quiz1': '18', 'gk-as-ps2': '22', 'gk-as-midterm': '71', 'gk-as-quiz2': '15' } },
    { id: 'gk-st-amara', name: 'Amara K.', scores: { 'gk-as-quiz1': '21', 'gk-as-ps2': '24', 'gk-as-midterm': '66', 'gk-as-quiz2': '18', 'gk-as-reflection': '9' } },
    { id: 'gk-st-tomas', name: 'Tom\u00E1s R.', scores: { 'gk-as-quiz1': '14', 'gk-as-midterm': '58', 'gk-as-quiz2': '12', 'gk-as-reflection': '7' } },
    { id: 'gk-st-june', name: 'June P.', scores: { 'gk-as-quiz1': '19', 'gk-as-ps2': '25', 'gk-as-midterm': '77' } },
    { id: 'gk-st-alex', name: 'Alex M.', scores: { 'gk-as-ps2': '19', 'gk-as-midterm': '62', 'gk-as-quiz2': '16', 'gk-as-reflection': '8' } },
    { id: 'gk-st-dana', name: 'Dana W.', scores: { 'gk-as-quiz1': '16', 'gk-as-ps2': '21', 'gk-as-quiz2': '14', 'gk-as-reflection': '10' } },
  ]
  return {
    course: 'Algebra II \u2014 Period 3',
    term: 'Fall term',
    owner: 'Ms. D. Ortega \u2014 room 214',
    students,
    assignments,
  }
}

function emptyStore(): GradebookStore {
  return { course: '', term: '', owner: '', students: [], assignments: [] }
}

// ---------- small shared pieces ----------

function TextField({ id, label, value, onChange, placeholder, max, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string; max: number; hint?: string }) {
  return (
    // min-w-0: a grid child shrinks to the track instead of pushing the card
    // past the viewport with the input's intrinsic size (the 375px bug).
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={max} className="mt-1.5 h-11 sm:h-9" />
      {hint ? <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

// ---------- the tool ----------

export function GradebookTool() {
  // Empty everything on both server and client for the first render; the
  // stored gradebook arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the gradebook is never less than whole.
  const [state, setState] = useState<GradebookStore>(emptyStore)
  const [loaded, setLoaded] = useState(false)
  const [copied, setCopied] = useState(false)
  const [mathOpen, setMathOpen] = useState(false)
  // Set by Erase everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty book.
  const skipSaveRef = useRef(false)

  // One view of the whole gradebook for every consumer — the live grid,
  // the preview, the export document and the print pages read these numbers.
  const view = useMemo(() => computeGradebookView(state), [state])

  const amById = useMemo(() => {
    const m = new Map<string, AssignmentMath>()
    for (const am of view.assignments) m.set(am.assignment.id, am)
    return m
  }, [view])

  const nStudents = state.students.length
  const nAssignments = state.assignments.length
  const hasContent =
    nStudents > 0 || nAssignments > 0 || state.course.trim() !== '' || state.term.trim() !== '' || state.owner.trim() !== ''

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
  // render keeps SSR and hydration identical. The stored state goes through
  // the same strict door as an import — a defect refuses it BY NAME (a
  // toast names it) and nothing is applied half-way. The sample fills in
  // only when nothing is stored: first visit, and nothing kept.
  useEffect(() => {
    const t = window.setTimeout(() => {
      let raw: string | null = null
      try {
        raw = window.localStorage.getItem(STORAGE_KEY)
      } catch {
        raw = null
      }
      if (raw === null) {
        setState(sampleStore())
      } else {
        let parsed: unknown = null
        try {
          parsed = JSON.parse(raw)
        } catch {
          parsed = null
        }
        const res = validateStore(parsed)
        if (res.ok) {
          setState(res.store)
        } else {
          setState(emptyStore())
          toast.error(`Stored gradebook refused: ${res.defect} \u2014 starting empty`)
        }
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const patchHeader = (patch: Partial<Pick<GradebookStore, 'course' | 'term' | 'owner'>>) => setState((s) => ({ ...s, ...patch }))

  const patchStudent = (id: string, patch: Partial<Omit<GbStudent, 'id'>>) =>
    setState((s) => ({ ...s, students: s.students.map((st) => (st.id === id ? { ...st, ...patch } : st)) }))

  const patchAssignment = (id: string, patch: Partial<Omit<GbAssignment, 'id'>>) =>
    setState((s) => ({ ...s, assignments: s.assignments.map((a) => (a.id === id ? { ...a, ...patch } : a)) }))

  // One mark: stored as typed; an emptied cell removes the key, because a
  // blank is not graded yet — never a stored zero.
  const setScore = (studentId: string, assignmentId: string, raw: string) => {
    setState((s) => ({
      ...s,
      students: s.students.map((st) => {
        if (st.id !== studentId) return st
        const scores = { ...st.scores }
        if (raw === '') delete scores[assignmentId]
        else scores[assignmentId] = raw
        return { ...st, scores }
      }),
    }))
  }

  const addStudent = () => {
    if (nStudents >= MAX_STUDENTS) {
      toast.error(`The gradebook holds ${MAX_STUDENTS} students \u2014 clear a row to make room`)
      return
    }
    setState((s) => ({ ...s, students: [...s.students, { id: mkId(), name: '', scores: {} }] }))
  }

  // Deleting is one step and takes the marks with it; the toast names the count.
  const removeStudent = (id: string) => {
    const idx = state.students.findIndex((st) => st.id === id)
    if (idx < 0) return
    const gone = state.students[idx]
    const marksGone = Object.values(gone.scores).filter((v) => v.trim() !== '').length
    const name = gone.name.trim() !== '' ? `\u201C${gone.name.trim()}\u201D` : `the unnamed student ${idx + 1}`
    const left = nStudents - 1
    setState((s) => ({ ...s, students: s.students.filter((st) => st.id !== id) }))
    toast.info(
      `${name} removed \u2014 ${marksGone === 0 ? 'no marks went with it' : `${marksGone} ${marksGone === 1 ? 'mark' : 'marks'} went with it`}, ${left === 0 ? 'no students left' : `${left} ${left === 1 ? 'student' : 'students'} left`}`,
    )
  }

  const addAssignment = () => {
    if (nAssignments >= MAX_ASSIGNMENTS) {
      toast.error(`The gradebook holds ${MAX_ASSIGNMENTS} assignments \u2014 clear a column to make room`)
      return
    }
    setState((s) => ({ ...s, assignments: [...s.assignments, { id: mkId(), name: '', max: '', weight: '' }] }))
  }

  const removeAssignment = (id: string) => {
    const idx = state.assignments.findIndex((a) => a.id === id)
    if (idx < 0) return
    const gone = state.assignments[idx]
    const marksGone = state.students.reduce((n, st) => n + ((st.scores[id] ?? '').trim() !== '' ? 1 : 0), 0)
    const name = gone.name.trim() !== '' ? `\u201C${gone.name.trim()}\u201D` : `the unnamed assignment ${idx + 1}`
    const left = nAssignments - 1
    setState((s) => ({ ...s, assignments: s.assignments.filter((a) => a.id !== id) }))
    toast.info(
      `${name} removed \u2014 ${marksGone === 0 ? 'no marks went with it' : `${marksGone} ${marksGone === 1 ? 'mark' : 'marks'} went with it`}, ${left === 0 ? 'no assignments left' : `${left} ${left === 1 ? 'assignment' : 'assignments'} left`}`,
    )
  }

  const wipeAll = () => {
    const erasedStudents = nStudents
    const erasedAssignments = nAssignments
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setState(emptyStore())
    toast.info(
      `Cleared \u2014 ${erasedStudents} ${erasedStudents === 1 ? 'student' : 'students'} and ${erasedAssignments} ${erasedAssignments === 1 ? 'assignment' : 'assignments'} erased from this browser`,
    )
  }

  const loadSample = () => {
    setState(sampleStore())
    toast.info('The sample gradebook is on the page \u2014 it replaced whatever was here')
  }

  const importFile = async (file: File) => {
    let raw: string
    try {
      raw = await file.text()
    } catch {
      toast.error(`\u201C${file.name}\u201D could not be read \u2014 the browser refused the file`)
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      toast.error(`import refused: \u201C${file.name}\u201D is not valid JSON`)
      return
    }
    const r = validateStore(parsed)
    if (!r.ok) {
      toast.error(`import refused: ${r.defect}`)
      return
    }
    const nS = r.store.students.length
    const nA = r.store.assignments.length
    setState(r.store)
    toast.success(`Imported \u2014 ${nS} ${nS === 1 ? 'student' : 'students'} and ${nA} ${nA === 1 ? 'assignment' : 'assignments'} \u2014 it replaced what was here`)
  }

  const { pick, input: fileInput } = useFilePick('.json,application/json', false, false, (files) => {
    void importFile(files[0])
  })

  // One renderer, two consumers: the preview injects the same sheet the
  // export writes, and the export writes the very same functions' output
  // into the standalone document.
  const docBody = useMemo(() => (hasContent ? docBodyMarkup(state, view) : ''), [state, view, hasContent])
  const exportHtml = useMemo(() => (hasContent ? buildGradebookDocument(state, view) : ''), [state, view, hasContent])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'gradebook.html')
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

  const exportJson = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' }), 'gradebook.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  // The editing grid: flexible minmax tracks (never fixed px), a sticky
  // name column on phones, and enough min-width that twenty columns still
  // scroll instead of crushing.
  const gridCols = `minmax(7rem,1.4fr) repeat(${nAssignments}, minmax(0,1fr)) minmax(4.75rem,1fr)`
  const gridMinWidth = `${11 + nAssignments * 4.5}rem`

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-9" onClick={loadSample} data-testid="gradebook-sample">
            <RotateCcw className="size-4" aria-hidden="true" /> Load the sample gradebook
          </Button>
          <p className="text-xs tabular-nums text-muted-foreground">
            {nStudents} of {MAX_STUDENTS} students &middot; {nAssignments} of {MAX_ASSIGNMENTS} assignments &middot; {view.enteredMarks}{' '}
            {view.enteredMarks === 1 ? 'mark' : 'marks'} entered
          </p>
        </div>
        {hasContent && (
          <TwoStepClear
            question={`Erase the gradebook \u2014 ${nStudents} ${nStudents === 1 ? 'student' : 'students'} and ${nAssignments} ${nAssignments === 1 ? 'assignment' : 'assignments'}?`}
            confirmLabel="Erase"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="gradebook-clear"
            trigger={
              <>
                <Trash2 className="size-4" aria-hidden="true" /> Erase everything
              </>
            }
          />
        )}
      </div>

      {/* The hero: the marks grid itself — students down the side, assignments
          across the top, every cell clickable and typed as written. The name
          column sticks on phones; the grid scrolls when twenty columns ask for
          more width than the card has. */}
      <div className="rounded-xl border bg-card p-4" data-testid="gradebook-grid">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <GraduationCap className="size-3.5" aria-hidden="true" /> The marks grid &mdash; click a cell to type the score as written
          </p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {nStudents} {nStudents === 1 ? 'student' : 'students'} &middot; {nAssignments} {nAssignments === 1 ? 'assignment' : 'assignments'} &middot;{' '}
            {view.enteredMarks} {view.enteredMarks === 1 ? 'mark' : 'marks'} entered &middot; {view.blankCells} {view.blankCells === 1 ? 'blank' : 'blanks'}
          </p>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          A blank cell is not graded yet &mdash; never a zero. A blank weight counts as 1. Averages run only over what is written; everything else prints a dash.
        </p>
        {nStudents === 0 || nAssignments === 0 ? (
          <div className="mt-3 flex min-h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-background p-6 text-center">
            <GraduationCap className="size-5 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              The grid starts when both exist &mdash; students down the side, assignments across the top. Add them below, or load the sample.
            </p>
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-lg border bg-background">
            <div className="grid items-stretch" style={{ gridTemplateColumns: gridCols, minWidth: gridMinWidth }}>
              {/* header row */}
              <div className="sticky left-0 z-10 bg-background px-2 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Student
              </div>
              {view.assignments.map((am) => (
                <div key={am.assignment.id} className="min-w-0 px-1 pt-2 text-center">
                  <p className="truncate text-[11px] font-semibold leading-tight" title={am.name}>
                    {am.name}
                  </p>
                  <p className="text-[10px] leading-tight text-muted-foreground">
                    {am.maxBlank ? (
                      <span className="text-amber-600">no max</span>
                    ) : am.max !== null ? (
                      `/ ${am.maxRaw}`
                    ) : (
                      <span className="text-amber-600">&ldquo;{am.maxRaw}&rdquo; as written</span>
                    )}{' '}
                    &middot;{' '}
                    {am.wBlank ? (
                      'w \u2014'
                    ) : am.weight !== null ? (
                      `w ${am.wRaw}`
                    ) : (
                      <span className="text-amber-600">w &ldquo;{am.wRaw}&rdquo;</span>
                    )}
                  </p>
                </div>
              ))}
              <div className="px-1 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Average</div>

              {/* student rows */}
              {view.students.map((sm, si) => (
                <Fragment key={sm.student.id}>
                  <div className="sticky left-0 z-10 flex min-w-0 items-center gap-1.5 border-b border-border/60 bg-background px-2 py-1">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: sm.dot }} aria-hidden="true" />
                    <Input
                      value={sm.student.name}
                      onChange={(e) => patchStudent(sm.student.id, { name: e.target.value.slice(0, NAME_CAP) })}
                      placeholder={`Student ${si + 1}`}
                      maxLength={NAME_CAP}
                      aria-label={`Name for student ${si + 1}`}
                      className="h-11 min-w-0 flex-1 border-transparent bg-transparent px-1 text-sm shadow-none sm:h-9"
                    />
                  </div>
                  {view.assignments.map((am, c) => {
                    const cell = sm.cells[c]
                    return (
                      <div key={am.assignment.id} className="min-w-0 border-b border-border/60 px-1 py-1">
                        <Input
                          value={sm.student.scores[am.assignment.id] ?? ''}
                          onChange={(e) => setScore(sm.student.id, am.assignment.id, e.target.value.slice(0, SCORE_CAP))}
                          placeholder={'\u2014'}
                          aria-label={`Score for ${sm.name} on ${am.name}`}
                          className={cn(SELECT_CLS, 'w-full text-center tabular-nums', cell.over && 'border-amber-500/60')}
                        />
                      </div>
                    )
                  })}
                  <div
                    className="flex min-w-0 items-center justify-center border-b border-border/60 px-1 py-1"
                    title={
                      sm.average !== null
                        ? `${sm.name}: weighted over ${sm.counted} ${sm.counted === 1 ? 'column' : 'columns'} where the mark and the max both parse`
                        : `${sm.name}: no average \u2014 nothing to run the math on yet`
                    }
                  >
                    {sm.average !== null ? (
                      <span className="text-xs font-semibold tabular-nums">{fmtPct(sm.average)}</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">&mdash;</span>
                    )}
                  </div>
                </Fragment>
              ))}

              {/* class mean row */}
              <div className="sticky left-0 z-10 bg-background px-2 py-1.5 text-left text-[11px] font-semibold text-muted-foreground">Class mean</div>
              {view.assignments.map((am) => (
                <div key={am.assignment.id} className="px-1 py-1.5 text-center">
                  {am.classMean !== null ? (
                    <span className="text-xs font-medium tabular-nums">{fmtPct(am.classMean)}</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">&mdash;</span>
                  )}
                </div>
              ))}
              <div className="px-1 py-1.5 text-center">
                <span className="text-xs text-muted-foreground">&mdash;</span>
              </div>
            </div>
          </div>
        )}

        {view.flags.length > 0 && (
          <div
            className="mt-3 rounded-lg border border-[#b45309]/40 bg-[#b45309]/5 px-3 py-2 text-xs leading-relaxed text-[#b45309]"
            aria-live="polite"
            data-testid="gradebook-flags"
          >
            <p className="flex items-center gap-1.5 font-semibold">
              <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" /> {view.flags.length} {view.flags.length === 1 ? 'flag' : 'flags'} &mdash; counted,
              never blocking; the sheet still exports and prints.
            </p>
            {view.flags.map((f, i) => (
              <p key={`${i}-${f.where}`}>
                {f.where} &mdash; {f.reason}
              </p>
            ))}
          </div>
        )}

        <div className="mt-3 border-t pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 gap-1.5 px-2.5 text-xs sm:h-8"
            onClick={() => setMathOpen((o) => !o)}
            aria-expanded={mathOpen}
            data-testid="gradebook-math-toggle"
          >
            {mathOpen ? <ChevronUp className="size-4" aria-hidden="true" /> : <ChevronDown className="size-4" aria-hidden="true" />} How the averages are computed
          </Button>
          {mathOpen && (
            <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
              <p>
                Per student: &Sigma;(score &divide; max &times; weight) &divide; &Sigma;(weights), over the columns where that student&rsquo;s mark and the max
                both parse &mdash; times 100 for the percent. A blank weight counts as 1; a weight that does not parse sits its column out of the math.
              </p>
              <p>Per column: the mean of the parsed marks &divide; the max, printed under the grid as the class mean.</p>
              <p>
                A blank cell is not graded yet &mdash; never a zero. Nothing rounds up, nothing is invented; when the math cannot honestly run, the cell prints a
                dash.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="gradebook-meta">
            <p className="text-xs font-medium text-muted-foreground">The header</p>
            <div className="mt-3 space-y-3">
              <TextField id="gk-f-course" label="Course" value={state.course} onChange={(v) => patchHeader({ course: v })} placeholder={'Algebra II \u2014 Period 3'} max={80} />
              <TextField id="gk-f-term" label="Term" value={state.term} onChange={(v) => patchHeader({ term: v })} placeholder="Fall term" max={40} />
              <TextField
                id="gk-f-owner"
                label="Owner line (optional)"
                hint="Carried onto the export and the printout."
                value={state.owner}
                onChange={(v) => patchHeader({ owner: v })}
                placeholder={'Ms. D. Ortega \u2014 room 214'}
                max={120}
              />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="gradebook-students">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The students</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {nStudents} of {MAX_STUDENTS}
              </p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Up to {MAX_STUDENTS} students in manual order &mdash; no auto-sorting. The dot is the student&rsquo;s own color, hashed from the student and stable
              through renames. Deleting a student takes its marks with it.
            </p>
            {nStudents === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No students yet &mdash; add one, or load the sample gradebook.</p>
            ) : (
              <div className="gk-list mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
                {state.students.map((st, i) => (
                  <div key={st.id} className="flex items-center gap-1.5 rounded-lg border bg-background p-2">
                    <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: dotFor(st.id) }} aria-hidden="true" />
                    <Input
                      value={st.name}
                      onChange={(e) => patchStudent(st.id, { name: e.target.value.slice(0, NAME_CAP) })}
                      placeholder={`Student ${i + 1} \u2014 full name`}
                      maxLength={NAME_CAP}
                      aria-label={`Name for student ${i + 1}`}
                      className="h-11 min-w-0 flex-1 text-sm sm:h-9"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-11 shrink-0 text-muted-foreground sm:size-8"
                      aria-label={`Delete student ${i + 1}${st.name.trim() !== '' ? ` \u2014 ${st.name.trim()}` : ''}, and its marks`}
                      onClick={() => removeStudent(st.id)}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 gap-1.5 px-2.5 text-xs sm:h-8"
                onClick={addStudent}
                aria-label="Add a student"
                data-testid="gradebook-add-student"
              >
                <Plus className="size-4" aria-hidden="true" /> Add a student
              </Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="gradebook-assignments">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The assignments</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {nAssignments} of {MAX_ASSIGNMENTS}
              </p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Up to {MAX_ASSIGNMENTS} assignments. The max is a plain number &mdash; commas are fine; a blank max sits the column out of the percentage math,
              flagged amber, its scores still shown as written. The weight is optional &mdash; a blank weight counts as 1.
            </p>
            {nAssignments === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No assignments yet &mdash; add one, or load the sample gradebook.</p>
            ) : (
              <div className="gk-list mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
                {state.assignments.map((a, i) => {
                  const am = amById.get(a.id)
                  const maxFlagged = am !== undefined && (am.maxBlank || am.maxWritten)
                  return (
                    <div key={a.id} className="rounded-lg border bg-background p-2">
                      <div className="flex items-center gap-1.5">
                        <span className="w-6 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden="true">
                          {i + 1}
                        </span>
                        <Input
                          value={a.name}
                          onChange={(e) => patchAssignment(a.id, { name: e.target.value.slice(0, NAME_CAP) })}
                          placeholder={`Assignment ${i + 1} \u2014 e.g. \u201CQuiz 1\u201D`}
                          maxLength={NAME_CAP}
                          aria-label={`Name for assignment ${i + 1}`}
                          className="h-11 min-w-0 flex-1 text-sm sm:h-9"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-11 shrink-0 text-muted-foreground sm:size-8"
                          aria-label={`Delete assignment ${i + 1}${a.name.trim() !== '' ? ` \u2014 ${a.name.trim()}` : ''}, and its marks`}
                          onClick={() => removeAssignment(a.id)}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5 pl-7">
                        <Input
                          value={a.max}
                          onChange={(e) => patchAssignment(a.id, { max: e.target.value.slice(0, NUM_CAP) })}
                          placeholder={'max \u2014 blank sits out'}
                          inputMode="decimal"
                          maxLength={NUM_CAP}
                          aria-label={`Max score for assignment ${i + 1}`}
                          className={cn('h-11 min-w-0 font-mono text-xs tabular-nums sm:h-9', maxFlagged && 'border-amber-500/60')}
                        />
                        <Input
                          value={a.weight}
                          onChange={(e) => patchAssignment(a.id, { weight: e.target.value.slice(0, NUM_CAP) })}
                          placeholder={'weight \u2014 blank is 1'}
                          inputMode="decimal"
                          maxLength={NUM_CAP}
                          aria-label={`Weight for assignment ${i + 1}`}
                          className="h-11 min-w-0 font-mono text-xs tabular-nums sm:h-9"
                        />
                      </div>
                      {am !== undefined && am.maxBlank && (
                        <p className="mt-1 pl-7 text-xs text-amber-600" aria-live="polite">
                          No max &mdash; this column sits out of the percentage math; its scores still show as written.
                        </p>
                      )}
                      {am !== undefined && am.maxWritten && (
                        <p className="mt-1 pl-7 text-xs text-amber-600" aria-live="polite">
                          &ldquo;{a.max.trim()}&rdquo; did not parse as a number &mdash; the column sits out of the percentage math.
                        </p>
                      )}
                      {am !== undefined && am.weightWritten && (
                        <p className="mt-1 pl-7 text-xs text-amber-600" aria-live="polite">
                          &ldquo;{a.weight.trim()}&rdquo; did not parse as a number &mdash; kept as written; the column sits out of the weighted averages.
                        </p>
                      )}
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
                className="h-11 gap-1.5 px-2.5 text-xs sm:h-8"
                onClick={addAssignment}
                aria-label="Add an assignment"
                data-testid="gradebook-add-assignment"
              >
                <Plus className="size-4" aria-hidden="true" /> Add an assignment
              </Button>
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="gradebook-sheet-preview">
            <p className="text-xs font-medium text-muted-foreground">The sheet preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40">
              {hasContent ? (
                <div id={PREVIEW_ROOT} data-testid="gradebook-sheet" dangerouslySetInnerHTML={{ __html: docBody }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <GraduationCap className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No gradebook yet. Add students and assignments on the left, or load the sample.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes &mdash; the header, the whole grid with averages and class means, the totals band and the
              flags.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="gradebook-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the sheet
              </Button>
              <Button type="button" variant="outline" onClick={() => void copyHtml()} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header, the totals band, the flags and the whole grid with every mark exactly as typed &mdash; the
              averages were computed when the file was written. Print the file and it lays A4 landscape.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="gradebook-json">
            <p className="text-xs font-medium text-muted-foreground">The JSON</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={exportJson} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the JSON
              </Button>
              <Button type="button" variant="outline" onClick={pick}>
                <Upload className="size-4" aria-hidden="true" /> Import a JSON file
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The JSON is the full persisted shape &mdash; course, term, owner, students with their marks, assignments with maxes and weights. Import validates
              the whole document first and refuses by name (&ldquo;import refused: student 5 has no name&rdquo;) rather than half-apply.
            </p>
            {fileInput}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="gradebook-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the gradebook
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The same sheet, straight to the browser&rsquo;s own dialog: A4 landscape &mdash; the grid needs the width &mdash; with student rows kept whole
              across page breaks and the header row repeating on every page.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: this page is not a report card and not grading advice &mdash; it is arithmetic over what is written, and the grade book never grades
        the teacher. Attendance Register marks who showed up, Syllabus Builder plans the course, the CGPA and Grade tools convert one student&rsquo;s number
        &mdash; nothing kept the term&rsquo;s marks; this one does. Nothing here touches the network: the grid is built, averaged, exported and printed locally,
        and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything stays in this browser: the course, the students, the assignments and every mark are built, averaged, exported and printed locally, and the only thing stored is the gradebook itself under one localStorage key here." />

      {/* Print-only: the whole sheet, laid out from the same renderer output
          as the preview and the export — A4 landscape, the grid needs the
          width. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent && <div dangerouslySetInnerHTML={{ __html: docBody }} />}
      </div>
    </div>
  )
}
