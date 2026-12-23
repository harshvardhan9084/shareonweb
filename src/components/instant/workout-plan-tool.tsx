'use client'

// Workout Plan Builder — build the week before it happens, in this tab: a
// header for the plan's facts, seven fixed days (you fill or empty them, you
// never add or remove them), each day holding up to ten exercises with sets,
// reps, load, rest and a note, and a volume card that counts the week's sets
// per muscle group — counted openly, never prescribed. One renderer draws
// every day card and feeds every consumer — the live preview, the standalone
// HTML export (zero JavaScript: the plan header with the goal, a week
// overview table, every day's exercise table, the volume table, and a footer
// that says the file carries no script) and the print pages (one day per
// page) all drink from the same well, so the plan you look at is the plan
// you get. Storage is this browser only, under one localStorage key; nothing
// uploads, nothing syncs. The neighbors are named: One-Rep Max computes one
// number from weight and reps, Heart-Rate Zones computes five zones from an
// age and a resting rate, BMI computes an index — nothing built the week
// those numbers feed into, so this does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Calculator, Check, Copy, Download, Dumbbell, Eraser, Plus, Printer, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface PlanMeta {
  title: string
  /** Who the week is written for — a name or a one-line description. */
  athlete: string
  /** Free text on purpose: "Week 1 of 6" or "deload" — no date picker. */
  week: string
  /** What the week is for, printed under the title in every consumer. */
  goal: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** Seven ways an exercise sorts. The dot color is constant per group across
 *  the panel, the preview, the export and the printout. */
type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core' | 'other'

/** One exercise on one day: a name (typed or picked from the library),
 *  a muscle group, sets 1–10, and free-text reps, load and rest — no
 *  pickers, no unit police; whatever you'd write on a whiteboard. */
interface Exercise {
  id: string
  name: string
  group: MuscleGroup
  sets: number
  reps: string
  load: string
  rest: string
  note: string
}

interface Day {
  id: string
  /** Free text, defaults to the weekday; the week overview prints it as is. */
  label: string
  /** One focus line, e.g. "push — chest, shoulders, triceps". */
  focus: string
  exercises: Exercise[]
}

/** The week's volume math, computed from the exercises and never stored —
 *  it is always re-derived, so the card cannot disagree with the plan. */
interface Volume {
  byGroup: Record<MuscleGroup, number>
  totalSets: number
  totalExercises: number
  restDays: number
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-workout-plan-v1'
const MAX_DAYS = 7
const MAX_EXERCISES = 10
const MIN_SETS = 1
const MAX_SETS = 10

// The week is the week: seven rows, labeled Monday..Sunday until you retype
// them. There is no add-day button and no delete-day button on purpose.
const WEEK_LABELS: ReadonlyArray<string> = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const GROUPS: ReadonlyArray<{ key: MuscleGroup; name: string; dot: string }> = [
  { key: 'chest', name: 'Chest', dot: '#a14536' },
  { key: 'back', name: 'Back', dot: '#33604a' },
  { key: 'legs', name: 'Legs', dot: '#8b5e2a' },
  { key: 'shoulders', name: 'Shoulders', dot: '#b45309' },
  { key: 'arms', name: 'Arms', dot: '#86198f' },
  { key: 'core', name: 'Core', dot: '#0f766e' },
  { key: 'other', name: 'Other', dot: '#57534e' },
]
const GROUP_KEYS: MuscleGroup[] = GROUPS.map((g) => g.key)

// The library is a shortcut, not a whitelist: a click inserts the movement
// with defaults, and custom names stay fully allowed.
const LIBRARY: ReadonlyArray<{ name: string; group: MuscleGroup }> = [
  { name: 'Bench Press', group: 'chest' },
  { name: 'Incline DB Press', group: 'chest' },
  { name: 'Push-Up', group: 'chest' },
  { name: 'Pull-Up', group: 'back' },
  { name: 'Lat Pulldown', group: 'back' },
  { name: 'Bent-Over Row', group: 'back' },
  { name: 'Seated Cable Row', group: 'back' },
  { name: 'Deadlift', group: 'back' },
  { name: 'Squat', group: 'legs' },
  { name: 'Front Squat', group: 'legs' },
  { name: 'Goblet Squat', group: 'legs' },
  { name: 'Romanian Deadlift', group: 'legs' },
  { name: 'Leg Press', group: 'legs' },
  { name: 'Lunge', group: 'legs' },
  { name: 'Hip Thrust', group: 'legs' },
  { name: 'Calf Raise', group: 'legs' },
  { name: 'Overhead Press', group: 'shoulders' },
  { name: 'Lateral Raise', group: 'shoulders' },
  { name: 'Rear-Delt Fly', group: 'shoulders' },
  { name: 'Face Pull', group: 'shoulders' },
  { name: 'Biceps Curl', group: 'arms' },
  { name: 'Hammer Curl', group: 'arms' },
  { name: 'Triceps Pushdown', group: 'arms' },
  { name: 'Skull Crusher', group: 'arms' },
  { name: 'Dips', group: 'arms' },
  { name: 'Plank', group: 'core' },
  { name: 'Side Plank', group: 'core' },
  { name: 'Hanging Leg Raise', group: 'core' },
  { name: 'Russian Twist', group: 'core' },
  { name: 'Bird Dog', group: 'core' },
  { name: 'Dead Bug', group: 'core' },
  { name: 'Farmer Carry', group: 'other' },
  { name: 'KB Swing', group: 'other' },
  { name: 'Burpee', group: 'other' },
  { name: 'Jump Rope', group: 'other' },
  { name: 'Walk', group: 'other' },
]

// Defaults a library click inserts — nothing magic, just a starting point.
const DEFAULT_SETS = 3
const DEFAULT_REPS = '8–12'
const DEFAULT_REST = '90 s'

// The plan's fixed look: the house paper ground, ink text, one green accent
// — not a theme panel on purpose; the brief is the week, not the skins.
const PLAN_BG = '#fbf7ee'
const PLAN_TEXT = '#241c11'
const PLAN_MUTED = '#6f6455'
const PLAN_ACCENT = '#33604a'
const PLAN_EDGE = 'rgba(36,28,17,.14)'
const MONO_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'workout-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'workout-print-root'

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

function isMuscleGroup(v: unknown): v is MuscleGroup {
  return typeof v === 'string' && (GROUP_KEYS as readonly string[]).includes(v)
}

function newExercise(name: string, group: MuscleGroup): Exercise {
  return { id: mkId(), name, group, sets: DEFAULT_SETS, reps: DEFAULT_REPS, load: '', rest: DEFAULT_REST, note: '' }
}

/** Sets clamp to 1–10 at every read and every keystroke — the volume math
 *  can never see a set count the panel would refuse. */
function clampSets(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(typeof v === 'string' ? v.trim() : '')
  if (!Number.isFinite(n)) return DEFAULT_SETS
  return Math.min(MAX_SETS, Math.max(MIN_SETS, Math.round(n)))
}

function groupMeta(group: MuscleGroup): { key: MuscleGroup; name: string; dot: string } {
  return GROUPS.find((g) => g.key === group) ?? GROUPS[GROUPS.length - 1]
}

/** Seven fresh days, Monday through Sunday. This is the only way a week
 *  comes into existence in this file — full, not partial. */
function emptyDays(): Day[] {
  return WEEK_LABELS.map((label) => ({ id: mkId(), label, focus: '', exercises: [] }))
}

function weekLabel(day: Day, index: number): string {
  return day.label.trim() || WEEK_LABELS[index] || `Day ${index + 1}`
}

function volumeFor(days: Day[]): Volume {
  const byGroup: Record<MuscleGroup, number> = { chest: 0, back: 0, legs: 0, shoulders: 0, arms: 0, core: 0, other: 0 }
  let totalSets = 0
  let totalExercises = 0
  let restDays = 0
  for (const d of days) {
    if (d.exercises.length === 0) restDays += 1
    for (const x of d.exercises) {
      byGroup[x.group] += x.sets
      totalSets += x.sets
      totalExercises += 1
    }
  }
  return { byGroup, totalSets, totalExercises, restDays }
}

function planSlug(title: string): string {
  return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'workout-plan'
}

// ---------- the renderer: one renderer, every consumer ----------
// planCss(), headerMarkup(), weekOverviewMarkup(), dayCardMarkup(),
// volumeMarkup(), planPageList() and buildPlanDocument() are the single
// source for what this plan is. The live preview, the exported document and
// the print pages all render their output, so nothing about a day card is
// ever implemented twice and the panel cannot drift from the file.

function planCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${PLAN_BG};color:${PLAN_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.wp-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${PLAN_BG}}`,
    `${prefix}.wp-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${PLAN_ACCENT}}${prefix}.wp-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.wp-rule{width:4rem;height:3px;border-radius:999px;background:${PLAN_ACCENT};margin:.9rem 0 1rem}${prefix}.wp-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${PLAN_MUTED};overflow-wrap:anywhere}${prefix}.wp-meta-line strong{color:${PLAN_TEXT};font-weight:600}`,
    `${prefix}.wp-ov-title{margin:1.2rem 0 .9rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${PLAN_EDGE}}`,
    `${prefix}.wp-table{width:100%;border-collapse:collapse;font-size:.93rem;margin:0 0 1.3rem}`,
    `${prefix}.wp-table th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${PLAN_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.wp-table td{padding:.38rem .55rem;border-bottom:1px solid ${PLAN_EDGE};overflow-wrap:anywhere;vertical-align:top}${prefix}.wp-table th.num,.wp-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.wp-table tfoot td{font-weight:700;border-bottom:none;border-top:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.wp-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.5rem;vertical-align:baseline}`,
    `${prefix}.wp-day{margin:0}${prefix}.wp-day-num{margin:0 0 .25rem;font-size:.72rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:${PLAN_ACCENT}}${prefix}.wp-day-label{margin:0;font-size:1.5rem;line-height:1.25;font-weight:700;overflow-wrap:anywhere}`,
    `${prefix}.wp-day-focus{margin:.2rem 0 1.2rem;font-size:.95rem;font-style:italic;color:${PLAN_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.wp-rest{margin:.3rem 0 0;font-size:.92rem;color:${PLAN_MUTED};font-style:italic}${prefix}.wp-day-count{margin:1.2rem 0 0;padding-top:.7rem;border-top:1px dashed rgba(36,28,17,.22);text-align:right;font-size:.9rem;color:${PLAN_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.wp-ex-note{display:block;margin-top:.15rem;font-size:.82rem;color:${PLAN_MUTED}}${prefix}.wp-sets{font-family:${MONO_STACK};font-size:.85rem;font-variant-numeric:tabular-nums}`,
    `${prefix}.wp-vol-title{margin:0 0 .9rem;font-size:1.3rem;font-weight:700}${prefix}.wp-vol-note{margin:.2rem 0 0;font-size:.82rem;color:${PLAN_MUTED};font-style:italic}`,
    `${prefix}.wp-totals{margin:0 0 1.2rem;font-size:.95rem;color:${PLAN_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.wp-contact{margin:0 0 1rem;font-size:.9rem;color:${PLAN_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.wp-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${PLAN_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${PLAN_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The markup for the plan header: the title, then the goal, athlete and
 *  week lines when they are typed — the plan says what it is for. */
function headerMarkup(meta: PlanMeta, totalDays: number): string {
  const title = meta.title.trim() || 'Untitled plan'
  const athlete = meta.athlete.trim()
  const week = meta.week.trim()
  const goal = meta.goal.trim()
  return [
    `<header class="wp-cover"><p class="wp-kicker">Training week · ${totalDays} days</p><h1 class="wp-cover-title">${escapeHtml(title)}</h1><div class="wp-rule" aria-hidden="true"></div>`,
    athlete ? `<p class="wp-meta-line"><strong>Athlete</strong> ${escapeHtml(athlete)}</p>` : '',
    week ? `<p class="wp-meta-line"><strong>Week</strong> ${escapeHtml(week)}</p>` : '',
    goal ? `<p class="wp-meta-line"><strong>Goal</strong> ${escapeHtml(goal)}</p>` : '',
    '</header>',
  ].filter((l) => l !== '').join('\n')
}

/** The week overview table: day, focus, exercise count — rest days named
 *  "Rest", never padded with filler. */
function weekOverviewMarkup(days: Day[]): string {
  const rows = days
    .map((d, i) => {
      const focus = d.focus.trim()
      const count = d.exercises.length
      const countTxt = count > 0 ? `${count} ${count === 1 ? 'exercise' : 'exercises'}` : 'Rest'
      return `<tr><td>${escapeHtml(weekLabel(d, i))}</td><td>${focus ? escapeHtml(focus) : '—'}</td><td class="num">${escapeHtml(countTxt)}</td></tr>`
    })
    .join('\n')
  return [
    '<h2 class="wp-ov-title">The week</h2>',
    '<table class="wp-table"><thead><tr><th scope="col">Day</th><th scope="col">Focus</th><th scope="col" class="num">Exercises</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    '</table>',
  ].join('\n')
}

/** The markup for ONE day card: the day's number, its label, the focus
 *  line, the exercise table — name with its group dot, sets × reps, load,
 *  rest, and the note under the name — or the honest rest-day line. */
function dayCardMarkup(day: Day, index: number, total: number): string {
  const focus = day.focus.trim()
  const rows = day.exercises
    .map((x) => {
      const g = groupMeta(x.group)
      const name = x.name.trim() || 'Unnamed exercise'
      const reps = x.reps.trim()
      const setsTxt = reps ? `${x.sets} × ${reps}` : `${x.sets}`
      const note = x.note.trim()
      return [
        '<tr>',
        `<td><span class="wp-dot" style="background:${g.dot}" aria-hidden="true"></span>${escapeHtml(name)}${note ? `<span class="wp-ex-note">${escapeHtml(note)}</span>` : ''}</td>`,
        `<td class="num wp-sets">${escapeHtml(setsTxt)}</td>`,
        `<td>${x.load.trim() ? escapeHtml(x.load.trim()) : '—'}</td>`,
        `<td>${x.rest.trim() ? escapeHtml(x.rest.trim()) : '—'}</td>`,
        '</tr>',
      ].join('')
    })
    .join('\n')
  const body =
    day.exercises.length > 0
      ? [
          '<table class="wp-table"><thead><tr><th scope="col">Exercise</th><th scope="col" class="num">Sets × reps</th><th scope="col">Load</th><th scope="col">Rest</th></tr></thead>',
          `<tbody>${rows}</tbody>`,
          '</table>',
        ].join('\n')
      : '<p class="wp-rest">Rest day — nothing planned, and the plan says so honestly.</p>'
  return [
    `<section class="wp-day" id="wp-day-${index + 1}">`,
    `<p class="wp-day-num">Day ${index + 1} of ${total}</p>`,
    `<h2 class="wp-day-label">${escapeHtml(weekLabel(day, index))}</h2>`,
    focus ? `<p class="wp-day-focus">${escapeHtml(focus)}</p>` : '',
    body,
    day.exercises.length > 0 ? `<p class="wp-day-count">${day.exercises.length} ${day.exercises.length === 1 ? 'exercise' : 'exercises'}</p>` : '',
    '</section>',
  ].filter((l) => l !== '').join('\n')
}

/** The volume table: sets per muscle group, the total, and the line that
 *  says what the numbers are — arithmetic, not a recommendation. */
function volumeMarkup(volume: Volume): string {
  const rows = GROUPS.map((g) => {
    const sets = volume.byGroup[g.key]
    return `<tr><td><span class="wp-dot" style="background:${g.dot}" aria-hidden="true"></span>${g.name.toLowerCase()}</td><td class="num">${sets > 0 ? sets : '—'}</td></tr>`
  }).join('\n')
  return [
    '<section class="wp-vol" id="wp-volume">',
    '<h2 class="wp-vol-title">The weekly volume</h2>',
    '<table class="wp-table"><thead><tr><th scope="col">Muscle group</th><th scope="col" class="num">Sets</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    `<tfoot><tr><td>All groups</td><td class="num">${volume.totalSets}</td></tr></tfoot></table>`,
    `<p class="wp-totals">${volume.totalSets} ${volume.totalSets === 1 ? 'set' : 'sets'} · ${volume.totalExercises} ${volume.totalExercises === 1 ? 'exercise' : 'exercises'} · ${volume.restDays} rest ${volume.restDays === 1 ? 'day' : 'days'}</p>`,
    '<p class="wp-vol-note">Counted, not prescribed — this is arithmetic over what the week holds, not a recommendation.</p>',
    '</section>',
  ].join('\n')
}

/** One page per consumer slice: the header with the week overview, one page
 *  per day, and the volume page. Preview, export and print all eat from
 *  this list. */
function planPageList(meta: PlanMeta, days: Day[], volume: Volume): string[] {
  return [
    `<div class="wp-page">${headerMarkup(meta, days.length)}${weekOverviewMarkup(days)}</div>`,
    ...days.map((d, i) => `<div class="wp-page">${dayCardMarkup(d, i, days.length)}</div>`),
    `<div class="wp-page">${volumeMarkup(volume)}</div>`,
  ]
}

// The standalone document: doctype, inline stylesheet, the plan header with
// the week overview, every day card, the volume table — and zero JavaScript,
// because a training plan's navigation is scrolling, which is what pages do
// without script. The footer says so, plainly.
function buildPlanDocument(meta: PlanMeta, days: Day[], volume: Volume): string {
  const title = escapeHtml(meta.title.trim() || 'Workout plan')
  const pages = planPageList(meta, days, volume).join('\n')
  const contact = meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.wp-root{max-width:44rem;width:100%}',
    planCss('.wp-root', '.wp-root '),
    '</style></head><body><main class="wp-root">',
    pages,
    contact ? `<p class="wp-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="wp-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Workout Plan Builder</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the numbers to their ranges — and enforce the week's own
 *  shape: exactly seven days, more dropped, fewer padded with empty days, so
 *  a half-written key still opens as a full week. */
function loadStored(): { meta: PlanMeta; days: Day[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    if (!Array.isArray(e.days)) return null
    const m = isObj(e.meta) ? e.meta : {}
    const rawDays: unknown[] = e.days
    const days: Day[] = WEEK_LABELS.map((_, i) => {
      const r = isObj(rawDays[i]) ? (rawDays[i] as Record<string, unknown>) : {}
      const exercises: Exercise[] = (Array.isArray(r.exercises) ? (r.exercises as unknown[]) : [])
        .filter(isObj)
        .slice(0, MAX_EXERCISES)
        .map((x) => {
          const ex = x as Record<string, unknown>
          return {
            id: str(ex.id) || mkId(),
            name: str(ex.name).slice(0, 80),
            group: isMuscleGroup(ex.group) ? ex.group : 'other',
            sets: clampSets(ex.sets),
            reps: str(ex.reps).slice(0, 24),
            load: str(ex.load).slice(0, 24),
            rest: str(ex.rest).slice(0, 24),
            note: str(ex.note).slice(0, 160),
          }
        })
      return {
        id: str(r.id) || mkId(),
        label: str(r.label).slice(0, 40),
        focus: str(r.focus).slice(0, 80),
        exercises,
      }
    })
    return {
      meta: {
        title: str(m.title).slice(0, 160),
        athlete: str(m.athlete).slice(0, 80),
        week: str(m.week).slice(0, 80),
        goal: str(m.goal).slice(0, 120),
        footer: str(m.footer).slice(0, 160),
      },
      days,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  planCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header, the week
// overview, one day per page and the volume table — the browser's own
// dialog turns that into the PDF.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.wp-print-page{page-break-after:always}',
  '.wp-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  planCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// A three-day home-dumbbell week whose content doubles as the tool's own
// documentation: every field — free-text reps written as holds and carries,
// loads with whatever unit the writer means, days left honestly empty — is
// exercised before a word is typed. Fourteen exercises across all seven
// groups, the seventh ("other") hit by one Farmer Carry because grip does
// not pretend to be a muscle group.
type ExerciseSeed = Partial<Omit<Exercise, 'id'>> & { name: string; group: MuscleGroup }

function samplePlan(): { meta: PlanMeta; days: Day[] } {
  const meta: PlanMeta = {
    title: 'Base strength — three days, home dumbbells',
    athlete: 'One lifter, two dumbbells, a bar with plates',
    week: 'Week 1 of 6 — the base block',
    goal: 'Eight clean pull-ups by the end of the block; every session under an hour.',
    footer: 'Rest is part of the week, not the absence of it.',
  }
  const days = emptyDays()
  const fill = (i: number, focus: string, list: ReadonlyArray<ExerciseSeed>) => {
    days[i] = { ...days[i], focus, exercises: list.map((x) => ({ ...newExercise(x.name, x.group), ...x })) }
  }
  fill(0, 'push — chest, shoulders, triceps', [
    { name: 'Bench Press', group: 'chest', sets: 4, reps: '6–8', load: '2×20 kg DBs', rest: '120 s', note: 'No bench? The floor press is the same lift with a shorter range.' },
    { name: 'Overhead Press', group: 'shoulders', sets: 3, reps: '8–10', load: '20 kg bar', rest: '90 s' },
    { name: 'Incline DB Press', group: 'chest', sets: 3, reps: '8–12', load: '2×12.5 kg DBs', rest: '90 s', note: 'One book under the head end of the bench is an incline.' },
    { name: 'Lateral Raise', group: 'shoulders', sets: 3, reps: '12–15', load: '2×5 kg DBs', rest: '60 s' },
    { name: 'Triceps Pushdown', group: 'arms', sets: 3, reps: '10–12', load: 'band, anchored high', rest: '60 s', note: 'No cable tower — the band does the same job.' },
  ])
  fill(2, 'legs — quads, hamstrings, calves', [
    { name: 'Squat', group: 'legs', sets: 4, reps: '5–8', load: '40 kg bar', rest: '120 s', note: 'Depth first, plates second.' },
    { name: 'Romanian Deadlift', group: 'legs', sets: 3, reps: '8–10', load: '30 kg bar', rest: '90 s' },
    { name: 'Leg Press', group: 'legs', sets: 3, reps: '10–12', load: '60 kg', rest: '90 s' },
    { name: 'Calf Raise', group: 'legs', sets: 3, reps: '12–15', load: 'bodyweight', rest: '45 s', note: 'On a step, full stretch at the bottom.' },
    { name: 'Plank', group: 'core', sets: 3, reps: '40 s holds', load: 'bodyweight', rest: '45 s', note: 'Reps are free text — a hold is written as a hold.' },
  ])
  fill(4, 'pull — back, biceps, grip', [
    { name: 'Pull-Up', group: 'back', sets: 4, reps: '5–8', load: 'bodyweight', rest: '120 s', note: 'Bands or feet on a chair while the count builds.' },
    { name: 'Bent-Over Row', group: 'back', sets: 3, reps: '8–10', load: '25 kg bar', rest: '90 s' },
    { name: 'Biceps Curl', group: 'arms', sets: 3, reps: '10–12', load: '2×8 kg DBs', rest: '60 s' },
    { name: 'Farmer Carry', group: 'other', sets: 3, reps: '40 m', load: '2×16 kg KBs', rest: '90 s', note: 'Grouped under “other” — carries and grip do not pretend to be a muscle group.' },
  ])
  // Tuesday, Thursday, Saturday, Sunday stay empty on purpose: rest days,
  // named as rest days everywhere the week renders.
  return { meta, days }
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

export function WorkoutPlanTool() {
  // Seven empty days on both server and client for the first render; the
  // stored week arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the week is never less than whole.
  const [meta, setMeta] = useState<PlanMeta>({ title: '', athlete: '', week: '', goal: '', footer: '' })
  const [days, setDays] = useState<Day[]>(() => emptyDays())
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null)
  const [libGroup, setLibGroup] = useState<MuscleGroup | 'all'>('all')
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty week.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, days }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, days, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a plan is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setMeta(stored.meta)
        setDays(stored.days)
        setSelectedDayId(stored.days[0]?.id ?? null)
      } else {
        const sample = samplePlan()
        setMeta(sample.meta)
        setDays(sample.days)
        setSelectedDayId(sample.days[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const volume = useMemo(() => volumeFor(days), [days])
  const hasContent = volume.totalExercises > 0
  const restDays = volume.restDays

  const currentIdx = Math.max(0, days.findIndex((d) => d.id === selectedDayId))
  const current = days[currentIdx] ?? null

  const updateMeta = (patch: Partial<PlanMeta>) => setMeta((m) => ({ ...m, ...patch }))
  const updateDay = (id: string, patch: Partial<Pick<Day, 'label' | 'focus'>>) =>
    setDays((cur) => cur.map((d) => (d.id === id ? { ...d, ...patch } : d)))

  // The rows swap whole — label, focus and exercises travel together. The
  // overview and the export print in this row order, so a Friday that trains
  // before Monday prints in that order; the labels stay as you typed them.
  const moveDay = (id: string, dir: -1 | 1) => {
    setDays((cur) => {
      const idx = cur.findIndex((d) => d.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  // The rest-day shortcut: empty the day in one press. Empty means rest,
  // and the plan names it so everywhere it renders.
  const clearDayExercises = (id: string) => {
    setDays((cur) => cur.map((d) => (d.id === id ? { ...d, exercises: [] } : d)))
  }

  const addExercise = (dayId: string, name = '', group: MuscleGroup = 'other') => {
    const day = days.find((d) => d.id === dayId)
    if (!day) return
    if (day.exercises.length >= MAX_EXERCISES) {
      toast.error(`${MAX_EXERCISES} exercises is the cap for a day — a day that full is two days anyway`)
      return
    }
    setDays((cur) => cur.map((d) => (d.id === dayId ? { ...d, exercises: [...d.exercises, newExercise(name, group)] } : d)))
  }

  const insertFromLibrary = (movement: { name: string; group: MuscleGroup }) => {
    if (!current) return
    addExercise(current.id, movement.name, movement.group)
  }

  const updateExercise = (dayId: string, exId: string, patch: Partial<Omit<Exercise, 'id'>>) =>
    setDays((cur) => cur.map((d) => (d.id === dayId ? { ...d, exercises: d.exercises.map((x) => (x.id === exId ? { ...x, ...patch } : x)) } : d)))

  const moveExercise = (dayId: string, exId: string, dir: -1 | 1) => {
    setDays((cur) =>
      cur.map((d) => {
        if (d.id !== dayId) return d
        const idx = d.exercises.findIndex((x) => x.id === exId)
        const to = idx + dir
        if (idx < 0 || to < 0 || to >= d.exercises.length) return d
        const exercises = [...d.exercises]
        ;[exercises[idx], exercises[to]] = [exercises[to], exercises[idx]]
        return { ...d, exercises }
      }),
    )
  }

  const removeExercise = (dayId: string, exId: string) =>
    setDays((cur) => cur.map((d) => (d.id === dayId ? { ...d, exercises: d.exercises.filter((x) => x.id !== exId) } : d)))

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', athlete: '', week: '', goal: '', footer: '' })
    setDays(emptyDays())
    setSelectedDayId(null)
  }

  const loadSample = () => {
    const sample = samplePlan()
    setMeta(sample.meta)
    setDays(sample.days)
    setSelectedDayId(sample.days[0]?.id ?? null)
  }

  // One renderer, two consumers: the preview injects the same header, week
  // overview, day and volume markup the export writes, and the export writes
  // the very same functions' output into the standalone document.
  const planPages = useMemo(() => planPageList(meta, days, volume), [meta, days, volume])

  const exportHtml = useMemo(() => (hasContent ? buildPlanDocument(meta, days, volume) : ''), [meta, days, volume, hasContent])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${planSlug(meta.title)}.html`)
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

  const filteredLibrary = libGroup === 'all' ? LIBRARY : LIBRARY.filter((m) => m.group === libGroup)

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="workout-sample">
            <Dumbbell className="size-4" aria-hidden="true" /> Load the sample week
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {MAX_DAYS} days &middot; {volume.totalExercises} {volume.totalExercises === 1 ? 'exercise' : 'exercises'} &middot; {volume.totalSets}{' '}
              {volume.totalSets === 1 ? 'set' : 'sets'} &middot; {restDays} rest {restDays === 1 ? 'day' : 'days'}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question="Delete every exercise, day fill and the stored plan from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="workout-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="workout-meta">
            <p className="text-xs font-medium text-muted-foreground">The plan header</p>
            <div className="mt-3 space-y-3">
              <TextField id="wp-f-title" label="Title" value={meta.title} onChange={(v) => updateMeta({ title: v })} placeholder="Base strength — three days, home dumbbells" max={160} />
              <TextField id="wp-f-athlete" label="Athlete" value={meta.athlete} onChange={(v) => updateMeta({ athlete: v })} placeholder="Who the week is written for" max={80} />
              {/* One column below 480px: two side-by-side inputs have an
                  intrinsic min width the card cannot shrink below on a phone. */}
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <TextField id="wp-f-week" label="Week (free text)" hint="No date picker on purpose: “Week 1 of 6” or “deload”, printed exactly as typed." value={meta.week} onChange={(v) => updateMeta({ week: v })} placeholder="Week 1 of 6 — the base block" max={80} />
                <TextField id="wp-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Questions? Find me on the gym floor" max={160} />
              </div>
              <div className="min-w-0">
                <Label htmlFor="wp-f-goal">Goal (free text)</Label>
                <Textarea id="wp-f-goal" value={meta.goal} onChange={(e) => updateMeta({ goal: e.target.value.slice(0, 120) })} rows={2} placeholder="What the week is for — the header prints it under the title." className="mt-1.5 min-h-16" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="workout-days">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The days</p>
              <p className="text-xs tabular-nums text-muted-foreground">{MAX_DAYS} of {MAX_DAYS}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              The week is the week — seven days, always. You fill or empty them; you do not add or remove them. A day with no exercises is a rest day.
            </p>
            <div className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
              {days.map((d, i) => {
                const selected = d.id === selectedDayId
                const count = d.exercises.length
                return (
                  <div key={d.id} className={cn('rounded-lg border p-2.5', selected ? 'border-primary/60 bg-primary/5' : 'bg-background')}>
                    <div className="flex items-start gap-1.5">
                      <button type="button" onClick={() => setSelectedDayId(d.id)} aria-current={selected ? 'true' : undefined} aria-label={`Edit day ${i + 1}: ${weekLabel(d, i)}`} className="min-w-0 flex-1 rounded-md text-left">
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Day {i + 1}</span>
                        <span className="mt-0.5 block truncate text-sm">{count > 0 ? `${count} of ${MAX_EXERCISES} exercises` : 'Rest day'}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{d.focus.trim() ? d.focus.trim() : 'no focus line'}</span>
                      </button>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <IconAction label={`Move day ${i + 1} up`} disabled={i === 0} onClick={() => moveDay(d.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                        <IconAction label={`Move day ${i + 1} down`} disabled={i === days.length - 1} onClick={() => moveDay(d.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                        <IconAction label={`Clear every exercise from ${weekLabel(d, i)} — it becomes a rest day`} disabled={count === 0} onClick={() => clearDayExercises(d.id)}><Eraser className="size-4" aria-hidden="true" /></IconAction>
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2 min-[480px]:grid-cols-2">
                      <Input value={d.label} onChange={(e) => updateDay(d.id, { label: e.target.value.slice(0, 40) })} placeholder={WEEK_LABELS[i]} maxLength={40} aria-label={`Label for day ${i + 1}`} className="min-w-0 text-sm" />
                      <Input value={d.focus} onChange={(e) => updateDay(d.id, { focus: e.target.value.slice(0, 80) })} placeholder="push — chest, shoulders, triceps" maxLength={80} aria-label={`Focus line for day ${i + 1}`} className="min-w-0 text-xs" />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="workout-library">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The movement library</p>
              <p className="text-xs tabular-nums text-muted-foreground">{LIBRARY.length} movements</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Button type="button" variant={libGroup === 'all' ? 'secondary' : 'ghost'} size="sm" className="h-7 px-2 text-xs" onClick={() => setLibGroup('all')} aria-pressed={libGroup === 'all'}>
                All
              </Button>
              {GROUPS.map((g) => (
                <Button key={g.key} type="button" variant={libGroup === g.key ? 'secondary' : 'ghost'} size="sm" className="h-7 px-2 text-xs" onClick={() => setLibGroup(g.key)} aria-pressed={libGroup === g.key}>
                  <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: g.dot }} aria-hidden="true" />
                  {g.name}
                </Button>
              ))}
            </div>
            <div className="mt-3 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
              {filteredLibrary.map((m) => {
                const g = groupMeta(m.group)
                return (
                  <Button key={`${m.group}-${m.name}`} type="button" variant="outline" size="sm" className="h-7 gap-1.5 px-2 text-xs" onClick={() => insertFromLibrary(m)} aria-label={`Add ${m.name} to ${current ? weekLabel(current, currentIdx) : 'the selected day'}`}>
                    <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: g.dot }} aria-hidden="true" />
                    {m.name}
                  </Button>
                )
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              A click inserts the movement into {current ? weekLabel(current, currentIdx) : 'the selected day'} with defaults — 3 sets, 8–12 reps, 90 s rest. Custom
              names stay fully allowed; the library is a shortcut, not a whitelist.
            </p>
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="workout-editor">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">Editing day {currentIdx + 1} of {days.length} — {weekLabel(current, currentIdx)}</p>
                <p className="text-xs tabular-nums text-muted-foreground">{current.exercises.length} of {MAX_EXERCISES}</p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Sets clamp to {MIN_SETS}–{MAX_SETS}; reps, load and rest are free text — whatever you&rsquo;d write on a whiteboard.
              </p>
              {current.exercises.length > 0 ? (
                <div className="mt-3 max-h-[34rem] space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {current.exercises.map((x, i) => {
                    const g = groupMeta(x.group)
                    return (
                      <div key={x.id} className="rounded-lg border bg-background p-2.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Exercise {i + 1}</p>
                          <div className="flex items-center gap-0.5">
                            <IconAction label={`Move exercise ${i + 1} up`} disabled={i === 0} onClick={() => moveExercise(current.id, x.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                            <IconAction label={`Move exercise ${i + 1} down`} disabled={i === current.exercises.length - 1} onClick={() => moveExercise(current.id, x.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                            <IconAction label={`Delete exercise ${i + 1}`} onClick={() => removeExercise(current.id, x.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                          </div>
                        </div>
                        <div className="mt-2 flex gap-2">
                          <Input value={x.name} onChange={(e) => updateExercise(current.id, x.id, { name: e.target.value.slice(0, 80) })} placeholder="Bench Press" maxLength={80} aria-label={`Name for exercise ${i + 1}`} className="min-w-0 flex-1" />
                          <span className="inline-block size-2 shrink-0 self-center rounded-full" style={{ background: g.dot }} aria-hidden="true" />
                          <select value={x.group} onChange={(e) => updateExercise(current.id, x.id, { group: e.target.value as MuscleGroup })} aria-label={`Muscle group for exercise ${i + 1}`} className={SELECT_CLS}>
                            {GROUPS.map((gr) => (<option key={gr.key} value={gr.key}>{gr.name}</option>))}
                          </select>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
                          <Input type="number" min={MIN_SETS} max={MAX_SETS} value={String(x.sets)} onChange={(e) => updateExercise(current.id, x.id, { sets: clampSets(e.target.value) })} inputMode="numeric" aria-label={`Sets for exercise ${i + 1}`} className="font-mono text-xs tabular-nums" />
                          <Input value={x.reps} onChange={(e) => updateExercise(current.id, x.id, { reps: e.target.value.slice(0, 24) })} placeholder="8–12" maxLength={24} aria-label={`Reps for exercise ${i + 1}`} className="min-w-0 font-mono text-xs" />
                          <Input value={x.load} onChange={(e) => updateExercise(current.id, x.id, { load: e.target.value.slice(0, 24) })} placeholder="2×20 kg DBs" maxLength={24} aria-label={`Load for exercise ${i + 1}`} className="min-w-0 font-mono text-xs" />
                          <Input value={x.rest} onChange={(e) => updateExercise(current.id, x.id, { rest: e.target.value.slice(0, 24) })} placeholder="90 s" maxLength={24} aria-label={`Rest for exercise ${i + 1}`} className="min-w-0 font-mono text-xs" />
                        </div>
                        <Input value={x.note} onChange={(e) => updateExercise(current.id, x.id, { note: e.target.value.slice(0, 160) })} placeholder="Note — cue, swap, whatever you&rsquo;ll forget" maxLength={160} aria-label={`Note for exercise ${i + 1}`} className="mt-2 text-xs" />
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                  No exercises here — this day prints as a rest day, named honestly everywhere the plan renders. Add one below or click a movement in the library.
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => addExercise(current.id)} disabled={current.exercises.length >= MAX_EXERCISES}>
                  <Plus className="size-4" aria-hidden="true" /> Add exercise
                </Button>
                <p className="text-xs tabular-nums text-muted-foreground">{current.exercises.length} of {MAX_EXERCISES}</p>
              </div>
              {current.exercises.length >= MAX_EXERCISES && (
                <p className="mt-2 text-xs text-amber-600" aria-live="polite">{MAX_EXERCISES} exercises is the cap for a day; a day that full is two days anyway.</p>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The plan preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="workout-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: planPages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Dumbbell className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No exercises yet. Add one, click a library movement, or load the sample week.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes, plan header to volume table.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="workout-volume">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Calculator className="size-3.5" aria-hidden="true" /> The weekly volume</p>
              <p className="text-xs text-muted-foreground">counted, not prescribed</p>
            </div>
            {hasContent ? (
              <>
                <div className="mt-3">
                  <p className="text-xs text-muted-foreground">Total sets</p>
                  <p className="text-2xl font-bold tabular-nums">{volume.totalSets}</p>
                </div>
                <div className="mt-3 max-h-44 space-y-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {GROUPS.map((g) => (
                    <p key={g.key} className="flex items-baseline justify-between gap-3 py-0.5 text-xs">
                      <span className="flex min-w-0 items-baseline gap-1.5">
                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: g.dot }} aria-hidden="true" />
                        <span className="text-muted-foreground">{g.name.toLowerCase()}</span>
                      </span>
                      <span className="tabular-nums">{volume.byGroup[g.key] > 0 ? volume.byGroup[g.key] : '—'}</span>
                    </p>
                  ))}
                </div>
                <p className="mt-3 border-t pt-3 text-xs tabular-nums text-muted-foreground">
                  {volume.totalSets} {volume.totalSets === 1 ? 'set' : 'sets'} · {volume.totalExercises} {volume.totalExercises === 1 ? 'exercise' : 'exercises'} ·{' '}
                  {restDays} rest {restDays === 1 ? 'day' : 'days'}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No exercises yet — the counts appear here as the week fills. Days with nothing planned count as rest days.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The counts are arithmetic over what the week holds — they are not a recommendation, and this page never tells you what your volume should be.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="workout-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the plan
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the plan header with the goal, a week overview table, every day&rsquo;s exercise table, the volume table, and a
              footer that says it carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="workout-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the plan
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header, the week overview, one day per page and the volume table; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: One-Rep Max computes one number from weight and reps; Heart-Rate Zones computes five zones from an age and a resting rate; BMI computes an
        index &mdash; nothing built the week those numbers feed into, so this does. The volume table counts, it never prescribes: what your sets should be is your
        coach&rsquo;s job or your own, not a formula in this tab. Nothing here touches the network: the plan is built, counted, exported and printed locally, and
        persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the plan is built, counted, exported and printed locally, and the only thing stored is the plan itself in this browser under one localStorage key." />

      {/* Print-only: header, week overview, one day per page and the volume
          table, laid out from the same renderer output as the preview and
          the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent &&
          planPages.map((page, i) => (
            <div key={i} className="wp-print-page" dangerouslySetInnerHTML={{ __html: page }} />
          ))}
      </div>
    </div>
  )
}
