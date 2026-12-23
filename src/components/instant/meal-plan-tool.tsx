'use client'

// Meal Plan Studio — plan a week of meals in this tab: a recipe library (up
// to thirty recipes, each with free-text quantities and an aisle per line),
// a 7×4 week grid (Monday to Sunday, breakfast to snack) where every slot
// holds one recipe and a servings count, and one grocery list aggregated
// from all of it — quantities scaled by servings ÷ base servings, lines
// merged by item and unit across the week, and quantities that refuse to
// become numbers ("to taste") listed verbatim and flagged. One renderer
// draws the plan header, the week grid and every recipe card and feeds every
// consumer — the live preview, the standalone HTML export (zero JavaScript:
// header, grid, recipe cards, the grocery list by aisle, and a footer that
// says the file carries no script) and the print pages all drink from the
// same well, so the plan you look at is the plan you get. Storage is this
// browser only, under one localStorage key; nothing uploads, nothing syncs.
// The neighbors are named: Recipe Converter turns one recipe's cups into
// grams and scales one line at a time, Expense Tracker keeps score after the
// money is spent, and Event Planner runs ONE event's dashboard — nothing
// planned the week's meals and walked you out the door with one list, so
// this does.

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, ChevronRight, Copy, Download, Plus, Printer, ShoppingBasket, Trash2, Utensils } from 'lucide-react'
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
  /** Free text on purpose: "Week of 4 January". No calendar picker. */
  week: string
  /** Who the food is for — "feeds four", "two adults, one toddler". */
  household: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** Six fixed aisles. The dot color is constant per aisle across the panel,
 *  the preview, the export and the printout. */
type Aisle = 'produce' | 'proteins' | 'dairy' | 'pantry' | 'frozen' | 'other'

/** One line of one recipe: a free-text quantity ("2", "1.5", "1 1/2", "½",
 *  "to taste"), a unit, an item, and the aisle its merged line lands in. */
interface Ingredient {
  id: string
  /** Kept as typed; parsed by parseQty() at every read. */
  qty: string
  unit: string
  item: string
  aisle: Aisle
}

interface Recipe {
  id: string
  name: string
  /** What the ingredient lines are written for — clamped to 1–24. */
  baseServings: number
  ingredients: Ingredient[]
  note: string
}

/** One of the 28 week slots: 7 days × 4 meals, positional — index is
 *  day × 4 + meal. Null recipeId is an honest empty slot. */
interface Slot {
  recipeId: string | null
  servings: number
}

/** One merged grocery line. asWritten lines were never numbers — qtyText
 *  lists every occurrence verbatim, joined with " + ". */
interface GroceryLine {
  item: string
  unit: string
  qtyText: string
  asWritten: boolean
  aisle: Aisle
}

interface AisleGroup {
  aisle: Aisle
  name: string
  dot: string
  lines: GroceryLine[]
}

/** The aggregation, computed from the recipes and the slots and never
 *  stored — it is always re-derived, so the list cannot disagree with the
 *  plan. */
interface GroceryResult {
  groups: AisleGroup[]
  lineCount: number
  asWrittenCount: number
  filledSlots: number
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-meal-plan-v1'
const MAX_RECIPES = 30
const MAX_INGREDIENTS = 15
const MAX_SERVINGS = 24
const DEFAULT_SERVINGS = 4

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const
const TOTAL_SLOTS = DAYS.length * MEALS.length // 28

const AISLES: ReadonlyArray<{ key: Aisle; name: string; dot: string }> = [
  { key: 'produce', name: 'Produce', dot: '#3f6212' },
  { key: 'proteins', name: 'Proteins', dot: '#b45309' },
  // Fuchsia, like the house stay dot — blue-violet is banned here.
  { key: 'dairy', name: 'Dairy', dot: '#86198f' },
  { key: 'pantry', name: 'Pantry', dot: '#8b5e2a' },
  { key: 'frozen', name: 'Frozen', dot: '#0e7490' },
  { key: 'other', name: 'Other', dot: '#57534e' },
]
const AISLE_KEYS: Aisle[] = AISLES.map((a) => a.key)

// The plan's fixed look: the house paper ground, ink text, one green accent
// — not a theme panel on purpose; the brief is the meals, not the skins.
const PLAN_BG = '#fbf7ee'
const PLAN_TEXT = '#241c11'
const PLAN_MUTED = '#6f6455'
const PLAN_ACCENT = '#33604a'
const PLAN_EDGE = 'rgba(36,28,17,.14)'
const MONO_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'mealplan-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'mealplan-print-root'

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

function isAisle(v: unknown): v is Aisle {
  return typeof v === 'string' && (AISLE_KEYS as readonly string[]).includes(v)
}

/** Servings clamp to 1–24 everywhere — the grid, the base, the stored plan —
 *  so the scale factor can never escape ×¼–×24. */
function clampServings(n: number): number {
  const r = Math.round(n)
  return Number.isFinite(r) ? Math.min(MAX_SERVINGS, Math.max(1, r)) : DEFAULT_SERVINGS
}

function emptySlots(): Slot[] {
  return Array.from({ length: TOTAL_SLOTS }, () => ({ recipeId: null, servings: DEFAULT_SERVINGS }))
}

/** The vulgar glyphs a kitchen actually writes, mapped once. */
const VULGAR: Record<string, number> = {
  '½': 1 / 2,
  '¼': 1 / 4,
  '¾': 3 / 4,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 1 / 8,
}

/** A quantity is a plain decimal (2, 1.5), a plain fraction (1/2), a mixed
 *  fraction (1 1/2) or a vulgar glyph alone or after a whole number (½, 1 ½).
 *  Anything else — "to taste", "a pinch" — parses to null and stays as
 *  written, on purpose. */
function parseQty(raw: string): number | null {
  const t = raw.trim()
  if (t === '') return null
  const glyph = /^(\d+)?\s*([½¼¾⅓⅔⅛])$/.exec(t)
  if (glyph) {
    const whole = glyph[1] ? Number(glyph[1]) : 0
    return whole + VULGAR[glyph[2]]
  }
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(t)
  if (mixed) {
    const den = Number(mixed[3])
    if (den === 0) return null
    return Number(mixed[1]) + Number(mixed[2]) / den
  }
  const frac = /^(\d+)\/(\d+)$/.exec(t)
  if (frac) {
    const den = Number(frac[2])
    if (den === 0) return null
    return Number(frac[1]) / den
  }
  if (/^\d*\.?\d+$/.test(t)) return Number(t)
  return null
}

/** Quantities re-emit cleanly: integers as integers, clean halves, thirds
 *  and quarters as vulgar glyphs ("2½", "1⅓", "¾"), decimals otherwise with
 *  trailing zeros stripped. Float noise is rounded away before the clean
 *  fraction test, so ⅓ scaled by 3 comes back "1", not "1.00". */
function scaleQty(n: number): string {
  const r = Math.round(n * 1e9) / 1e9
  if (Number.isInteger(r)) return String(r)
  const whole = Math.floor(r)
  const rem = r - whole
  const glyphFor = (den: number): string | null => {
    const numer = rem * den
    if (Math.abs(numer - Math.round(numer)) > 1e-6) return null
    const k = Math.round(numer)
    if (k <= 0 || k >= den) return null
    if (den === 2) return k === 1 ? '½' : null
    if (den === 3) return k === 1 ? '⅓' : k === 2 ? '⅔' : null
    if (den === 4) return k === 1 ? '¼' : k === 2 ? '½' : k === 3 ? '¾' : null
    return null
  }
  for (const den of [2, 3, 4]) {
    const g = glyphFor(den)
    if (g) return whole > 0 ? `${whole}${g}` : g
  }
  let s = r.toFixed(2)
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '')
  return s
}

/** Where one recipe appears in the week, as "Tue dinner ×6" strings — the
 *  note every recipe card carries so the base-servings lines stay honest. */
function scheduleFor(recipeId: string, slots: Slot[]): string[] {
  const out: string[] = []
  for (let d = 0; d < DAYS.length; d++) {
    for (let m = 0; m < MEALS.length; m++) {
      const slot = slots[d * MEALS.length + m]
      if (slot && slot.recipeId === recipeId) out.push(`${DAYS[d]} ${MEALS[m].toLowerCase()} ×${slot.servings}`)
    }
  }
  return out
}

/** The grocery list, the whole point: for every filled slot, scale the
 *  recipe's lines by servings ÷ base servings; merge lines by item + unit
 *  (lowercased, so "Onion" and "onion" land together) summing parseable
 *  quantities across the week. If any occurrence of a line refuses to
 *  parse, the line is never summed — every occurrence is listed verbatim,
 *  joined with " + ", and flagged. Output is grouped by aisle in the fixed
 *  aisle order; empty aisles simply do not appear. */
function groceryList(recipes: Recipe[], slots: Slot[]): GroceryResult {
  interface Acc {
    item: string
    unit: string
    aisle: Aisle
    sum: number | null
    raws: string[]
    anyWritten: boolean
  }
  const acc = new Map<string, Acc>()
  let filledSlots = 0
  for (let day = 0; day < DAYS.length; day++) {
    for (let meal = 0; meal < MEALS.length; meal++) {
      const slot = slots[day * MEALS.length + meal]
      if (!slot || slot.recipeId === null) continue
      const recipe = recipes.find((r) => r.id === slot.recipeId)
      if (!recipe) continue
      filledSlots++
      const factor = slot.servings / recipe.baseServings
      for (const g of recipe.ingredients) {
        const item = g.item.trim()
        if (item === '') continue // an empty item buys nothing
        const unit = g.unit.trim()
        const key = `${item.toLowerCase()}|${unit.toLowerCase()}`
        let a = acc.get(key)
        if (!a) {
          a = { item, unit, aisle: g.aisle, sum: null, raws: [], anyWritten: false }
          acc.set(key, a)
        }
        const raw = g.qty.trim()
        a.raws.push(raw === '' ? '—' : raw)
        const parsed = parseQty(raw)
        if (parsed === null) {
          a.anyWritten = true
        } else {
          a.sum = (a.sum ?? 0) + parsed * factor
        }
      }
    }
  }
  const groups: AisleGroup[] = []
  for (const aisleDef of AISLES) {
    const lines: GroceryLine[] = []
    for (const a of acc.values()) {
      if (a.aisle !== aisleDef.key) continue
      const asWritten = a.anyWritten
      const qtyText = asWritten ? a.raws.join(' + ') : scaleQty(a.sum ?? 0)
      lines.push({ item: a.item, unit: a.unit, qtyText, asWritten, aisle: a.aisle })
    }
    if (lines.length > 0) groups.push({ aisle: aisleDef.key, name: aisleDef.name, dot: aisleDef.dot, lines })
  }
  const lineCount = groups.reduce((n, grp) => n + grp.lines.length, 0)
  const asWrittenCount = groups.reduce((n, grp) => n + grp.lines.filter((l) => l.asWritten).length, 0)
  return { groups, lineCount, asWrittenCount, filledSlots }
}

// ---------- the renderer: one renderer, every consumer ----------
// planCss(), headerMarkup(), weekGridMarkup(), recipeCardMarkup() and
// groceryMarkup() are the single source for what this plan is. The live
// preview, the exported document and the print pages all render their
// output, so nothing about a recipe card is ever implemented twice and the
// panel cannot drift from the file.

function planCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${PLAN_BG};color:${PLAN_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.mp-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${PLAN_BG}}`,
    `${prefix}.mp-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${PLAN_ACCENT}}${prefix}.mp-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.mp-rule{width:4rem;height:3px;border-radius:999px;background:${PLAN_ACCENT};margin:.9rem 0 1rem}${prefix}.mp-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${PLAN_MUTED};overflow-wrap:anywhere}${prefix}.mp-meta-line strong{color:${PLAN_TEXT};font-weight:600}`,
    `${prefix}.mp-section{margin:0;padding-top:1.2rem;border-top:1px solid ${PLAN_EDGE}}${prefix}.mp-section-title{margin:0 0 .9rem;font-size:1.3rem;font-weight:700}`,
    `${prefix}.mp-week{width:100%;border-collapse:collapse;font-size:.9rem;margin:0 0 1.3rem}`,
    `${prefix}.mp-week th{font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${PLAN_MUTED};padding:.35rem .4rem;border-bottom:2px solid rgba(36,28,17,.25);text-align:left}${prefix}.mp-week th.mp-meal{text-transform:none;letter-spacing:0;font-size:.8rem;color:${PLAN_ACCENT};white-space:nowrap}`,
    `${prefix}.mp-week td{padding:.45rem .4rem;border-bottom:1px solid ${PLAN_EDGE};vertical-align:top}${prefix}.mp-empty{color:${PLAN_MUTED}}`,
    `${prefix}.mp-slot-name{display:block;font-weight:600;overflow-wrap:anywhere}${prefix}.mp-slot-serv{display:block;font-size:.78rem;color:${PLAN_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.mp-recipe{margin:0 0 1.2rem;padding:1rem 1.1rem;border:1px solid ${PLAN_EDGE};border-radius:.75rem;background:rgba(255,255,255,.45)}`,
    `${prefix}.mp-recipe-name{margin:0;font-size:1.15rem;font-weight:700;overflow-wrap:anywhere}${prefix}.mp-recipe-sub{margin:.2rem 0 0;font-size:.82rem;color:${PLAN_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.mp-sched{margin:.5rem 0 0;font-size:.85rem;color:${PLAN_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.mp-ings{margin:.8rem 0 0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.3rem 1.4rem}`,
    `${prefix}.mp-ing{position:relative;padding-left:1rem;font-size:.92rem;overflow-wrap:anywhere}${prefix}.mp-dot{position:absolute;left:0;top:.42em;width:.55rem;height:.55rem;border-radius:999px}`,
    `${prefix}.mp-ing-qty{font-family:${MONO_STACK};font-size:.82rem;color:${PLAN_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.mp-aisle{margin:0 0 1rem}${prefix}.mp-aisle-name{margin:0 0 .4rem;font-size:.72rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${PLAN_MUTED}}`,
    `${prefix}.mp-aisle-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.5rem}${prefix}.mp-aisle-count{color:${PLAN_MUTED};letter-spacing:0;text-transform:none;font-weight:400}`,
    `${prefix}.mp-glist{margin:0;padding:0;list-style:none}${prefix}.mp-gline{margin:0;padding:.28rem 0;border-bottom:1px dashed rgba(36,28,17,.16);display:flex;gap:.8rem;align-items:baseline;font-size:.93rem}`,
    `${prefix}.mp-gitem{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}${prefix}.mp-gqty{flex:0 0 auto;font-family:${MONO_STACK};font-size:.85rem;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.mp-gqty-written{flex:1 1 auto;min-width:0;font-family:${MONO_STACK};font-size:.8rem;color:#b45309;overflow-wrap:anywhere;white-space:normal}`,
    `${prefix}.mp-note{margin:.2rem 0 0;font-size:.82rem;color:${PLAN_MUTED};font-style:italic}${prefix}.mp-contact{margin:0 0 1rem;font-size:.9rem;color:${PLAN_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.mp-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${PLAN_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${PLAN_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The plan header: the kicker with the live counts, the title, and the
 *  week and household lines only when they are typed. */
function headerMarkup(meta: PlanMeta, recipeCount: number, filledSlots: number): string {
  const title = meta.title.trim() || 'Untitled week'
  const week = meta.week.trim()
  const household = meta.household.trim()
  return [
    `<header class="mp-cover"><p class="mp-kicker">Meal plan · ${recipeCount} ${recipeCount === 1 ? 'recipe' : 'recipes'} · ${filledSlots} of ${TOTAL_SLOTS} slots filled</p><h1 class="mp-cover-title">${escapeHtml(title)}</h1><div class="mp-rule" aria-hidden="true"></div>`,
    week ? `<p class="mp-meta-line"><strong>Week</strong> ${escapeHtml(week)}</p>` : '',
    household ? `<p class="mp-meta-line"><strong>Household</strong> ${escapeHtml(household)}</p>` : '',
    '</header>',
  ].filter((l) => l !== '').join('\n')
}

/** The week grid as one table: meals down the side, days across the top,
 *  one cell per slot — the recipe, its servings, or an honest dash. */
function weekGridMarkup(recipes: Recipe[], slots: Slot[]): string {
  const head = DAYS.map((d) => `<th scope="col">${d}</th>`).join('')
  const body = MEALS.map((meal, mi) => {
    const cells = DAYS.map((_, di) => {
      const slot = slots[di * MEALS.length + mi]
      const recipe = slot && slot.recipeId !== null ? recipes.find((r) => r.id === slot.recipeId) : undefined
      if (!slot || slot.recipeId === null || !recipe) return `<td class="mp-empty">—</td>`
      const name = recipe.name.trim() || 'Untitled recipe'
      return `<td><span class="mp-slot-name">${escapeHtml(name)}</span><span class="mp-slot-serv">×${slot.servings}</span></td>`
    }).join('\n')
    return `<tr><th scope="row" class="mp-meal">${meal}</th>${cells}</tr>`
  }).join('\n')
  return [
    '<table class="mp-week">',
    `<thead><tr><th aria-hidden="true"></th>${head}</tr></thead>`,
    `<tbody>${body}</tbody>`,
    '</table>',
  ].join('\n')
}

/** The markup for ONE recipe card: the name, the counts, the schedule note,
 *  and the ingredient lines at base servings — quantities re-emitted clean
 *  when they parse, verbatim when they do not, each with its aisle dot. */
function recipeCardMarkup(recipe: Recipe, index: number, total: number, scheduled: string[]): string {
  const name = recipe.name.trim() || `Recipe ${index + 1}`
  const ings =
    recipe.ingredients.length > 0
      ? `<ul class="mp-ings">${recipe.ingredients
          .map((g) => {
            const dot = AISLES.find((a) => a.key === g.aisle) ?? AISLES[5]
            const raw = g.qty.trim()
            const parsed = parseQty(raw)
            // At base servings the factor is 1: clean quantities are
            // re-emitted ("1 1/2" prints as "1½"); the rest print as typed.
            const qtyText = raw === '' ? '' : parsed !== null ? scaleQty(parsed) : raw
            const unit = g.unit.trim()
            return `<li class="mp-ing"><span class="mp-dot" style="background:${dot.dot}" aria-hidden="true"></span>${qtyText ? `<span class="mp-ing-qty">${escapeHtml(qtyText)}</span> ` : ''}${escapeHtml(unit ? `${unit} — ` : '')}${escapeHtml(g.item.trim() || '—')}</li>`
          })
          .join('\n')}</ul>`
      : '<p class="mp-note">No ingredients yet — the card and the grocery list both wait.</p>'
  const sched =
    scheduled.length > 0
      ? `Scheduled ${scheduled.join(', ')} — the grocery list scales it; these lines stay at the base ${recipe.baseServings} servings.`
      : 'Not scheduled this week.'
  return [
    `<section class="mp-recipe">`,
    `<h3 class="mp-recipe-name">${escapeHtml(name)}</h3>`,
    `<p class="mp-recipe-sub">Recipe ${index + 1} of ${total} · base ${recipe.baseServings} servings · ${recipe.ingredients.length} ${recipe.ingredients.length === 1 ? 'ingredient' : 'ingredients'}</p>`,
    `<p class="mp-sched">${escapeHtml(sched)}</p>`,
    ings,
    recipe.note.trim() ? `<p class="mp-note">${escapeHtml(recipe.note.trim())}</p>` : '',
    '</section>',
  ].filter((l) => l !== '').join('\n')
}

/** The grocery list as it prints: one block per non-empty aisle, in the
 *  fixed aisle order, each with its line subtotal; as-written lines carry
 *  their verbatim quantities under the item name. */
function groceryMarkup(g: GroceryResult): string {
  const blocks = g.groups
    .map((grp) => {
      const lines = grp.lines
        .map((l) =>
          l.asWritten
            ? `<li class="mp-gline"><span class="mp-gitem">${escapeHtml(l.item)}</span><span class="mp-gqty-written">${escapeHtml(l.qtyText)}${l.unit ? ` ${escapeHtml(l.unit)}` : ''} — qty as written</span></li>`
            : `<li class="mp-gline"><span class="mp-gitem">${escapeHtml(l.item)}</span><span class="mp-gqty">${escapeHtml(l.qtyText)}${l.unit ? ` ${escapeHtml(l.unit)}` : ''}</span></li>`,
        )
        .join('\n')
      return [
        `<section class="mp-aisle">`,
        `<h3 class="mp-aisle-name"><span class="mp-aisle-dot" style="background:${grp.dot}" aria-hidden="true"></span>${grp.name} <span class="mp-aisle-count">· ${grp.lines.length} ${grp.lines.length === 1 ? 'line' : 'lines'}</span></h3>`,
        `<ul class="mp-glist">${lines}</ul>`,
        `</section>`,
      ].join('\n')
    })
    .join('\n')
  return [
    '<section class="mp-section" id="mp-grocery">',
    '<h2 class="mp-section-title">The grocery list</h2>',
    `<p class="mp-note">${g.lineCount} ${g.lineCount === 1 ? 'line' : 'lines'} · ${g.asWrittenCount} ${g.asWrittenCount === 1 ? 'line' : 'lines'} kept as written</p>`,
    blocks,
    '<p class="mp-note">Quantities scale by servings ÷ base servings and merge by item and unit across the week; lines flagged qty as written never became numbers — they are listed as typed.</p>',
    '</section>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the plan header and
// the week grid, every recipe card, the grocery list by aisle — and zero
// JavaScript, because a shopping list's navigation is a walking route, not a
// script. The footer says so, plainly.
function buildPlanDocument(meta: PlanMeta, recipes: Recipe[], slots: Slot[], grocery: GroceryResult): string {
  const title = escapeHtml(meta.title.trim() || 'Meal plan')
  const pages = [
    `<div class="mp-page">${headerMarkup(meta, recipes.length, grocery.filledSlots)}${weekGridMarkup(recipes, slots)}</div>`,
    ...recipes.map((r, i) => `<div class="mp-page">${recipeCardMarkup(r, i, recipes.length, scheduleFor(r.id, slots))}</div>`),
    `<div class="mp-page">${groceryMarkup(grocery)}</div>`,
  ].join('\n')
  const contact = meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'body{margin:0;display:flex;justify-content:center}',
    '.mp-root{max-width:44rem;width:100%}',
    planCss('.mp-root', '.mp-root '),
    '</style></head><body><main class="mp-root">',
    pages,
    contact ? `<p class="mp-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="mp-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Meal Plan Studio</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the lists to their caps, keep a slot's recipeId only when
 *  that recipe still exists, and fall back to the sample — a corrupt or
 *  half-written key never becomes a broken page. */
function loadStored(): { meta: PlanMeta; recipes: Recipe[]; slots: Slot[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
    if (!Array.isArray(e.recipes)) return null
    const m = isObj(e.meta) ? e.meta : {}
    const recipes: Recipe[] = (e.recipes as unknown[])
      .filter(isObj)
      .slice(0, MAX_RECIPES)
      .map((r) => {
        const ingredients: Ingredient[] = (Array.isArray(r.ingredients) ? (r.ingredients as unknown[]) : [])
          .filter(isObj)
          .slice(0, MAX_INGREDIENTS)
          .map((g) => ({
            id: str(g.id) || mkId(),
            qty: str(g.qty).slice(0, 16),
            unit: str(g.unit).slice(0, 20),
            item: str(g.item).slice(0, 60),
            aisle: isAisle(g.aisle) ? g.aisle : 'other',
          }))
        return {
          id: str(r.id) || mkId(),
          name: str(r.name).slice(0, 80),
          baseServings: clampServings(num(r.baseServings, DEFAULT_SERVINGS)),
          ingredients,
          note: str(r.note).slice(0, 160),
        }
      })
    const ids = new Set(recipes.map((r) => r.id))
    const rawSlots = Array.isArray(e.slots) ? (e.slots as unknown[]) : []
    const slots: Slot[] = emptySlots().map((fallback, i) => {
      const s = rawSlots[i]
      if (!isObj(s)) return fallback
      const rid = str(s.recipeId)
      return {
        // A slot keeps its recipe only while that recipe exists; a deleted
        // recipe's stale id would otherwise become a silent ghost row.
        recipeId: rid !== '' && ids.has(rid) ? rid : null,
        servings: clampServings(num(s.servings, DEFAULT_SERVINGS)),
      }
    })
    return {
      meta: {
        title: str(m.title).slice(0, 160),
        week: str(m.week).slice(0, 80),
        household: str(m.household).slice(0, 80),
        footer: str(m.footer).slice(0, 160),
      },
      recipes,
      slots,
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
// everything else is made invisible and the root lays the header and the
// week grid, one recipe per page and the grocery list — the browser's own
// dialog turns that into the PDF.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.mp-print-page{page-break-after:always}',
  '.mp-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  planCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// A Week of 4 January sample whose content doubles as the tool's own
// documentation: all six aisles, the vulgar fractions (½, ¼, 1 ½), the ×1.5
// and ×2 scalings, one "to taste" line that refuses to become a number, and
// ten honest empty slots are all exercised before a word is typed. Snack
// slots stay open on purpose — the fruit bowl is not a recipe.
function samplePlan(): { meta: PlanMeta; recipes: Recipe[]; slots: Slot[] } {
  const meta: PlanMeta = {
    title: 'Week of 4 January — household of four',
    week: 'Week of 4 January',
    household: 'Feeds four; the fruit bowl handles snacks',
    footer: 'Shop Saturday morning; the sabzi walla comes at seven.',
  }
  const ing = (qty: string, unit: string, item: string, aisle: Aisle): Ingredient => ({ id: mkId(), qty, unit, item, aisle })
  const recipes: Recipe[] = [
    {
      id: 'sample-poha',
      name: 'Poha',
      baseServings: 4,
      note: 'The Monday, Wednesday and Friday breakfast. Flattened rice forgives every measurement — and the black salt refuses to become a number, on purpose.',
      ingredients: [
        ing('3', 'cup', 'poha (flattened rice)', 'pantry'),
        ing('2', '', 'onion', 'produce'),
        ing('1', '', 'potato', 'produce'),
        ing('½', 'cup', 'peanuts', 'pantry'),
        ing('10', '', 'curry leaves', 'produce'),
        ing('1', 'tsp', 'mustard seeds', 'pantry'),
        ing('½', 'tsp', 'turmeric', 'pantry'),
        ing('1', '', 'lemon', 'produce'),
        ing('2', 'tbsp', 'oil', 'pantry'),
        ing('to taste', '', 'black salt', 'pantry'),
      ],
    },
    {
      id: 'sample-chole',
      name: 'Chole',
      baseServings: 4,
      note: 'Dinner four nights this week. The tea bag is for color, not for drinking; the papad needs no measuring.',
      ingredients: [
        ing('2', 'cup', 'chickpeas, dried', 'pantry'),
        ing('2', '', 'onion', 'produce'),
        ing('3', '', 'tomato', 'produce'),
        ing('1', 'tbsp', 'ginger-garlic paste', 'pantry'),
        ing('2', 'tbsp', 'chole masala', 'pantry'),
        ing('1', '', 'tea bag', 'pantry'),
        ing('3', 'tbsp', 'oil', 'pantry'),
        ing('4', '', 'papad, to fry alongside', 'other'),
        ing('1 ½', 'tsp', 'salt', 'pantry'),
      ],
    },
    {
      id: 'sample-pulao',
      name: 'Paneer pulao',
      baseServings: 4,
      note: 'Tuesday and Friday lunch, cooked for six — watch the rice and the paneer double in the grocery list.',
      ingredients: [
        ing('2', 'cup', 'basmati rice', 'pantry'),
        ing('150', 'g', 'paneer', 'proteins'),
        ing('2', 'cup', 'mixed vegetables', 'frozen'),
        ing('2', '', 'onion', 'produce'),
        ing('1', 'tbsp', 'whole spices (bay, cardamom, clove)', 'pantry'),
        ing('2', 'tbsp', 'ghee', 'dairy'),
        ing('1 ½', 'tsp', 'salt', 'pantry'),
      ],
    },
    {
      id: 'sample-upma',
      name: 'Upma',
      baseServings: 4,
      note: 'Tuesday, Saturday and Sunday breakfast; the semolina roasts while the kettle boils.',
      ingredients: [
        ing('1 ½', 'cup', 'semolina', 'pantry'),
        ing('1', '', 'onion', 'produce'),
        ing('1', '', 'carrot', 'produce'),
        ing('½', 'cup', 'peas', 'frozen'),
        ing('1', 'tsp', 'mustard seeds', 'pantry'),
        ing('1', 'tsp', 'urad dal', 'pantry'),
        ing('8', '', 'curry leaves', 'produce'),
        ing('2', 'tbsp', 'ghee', 'dairy'),
        ing('1', 'tsp', 'salt', 'pantry'),
      ],
    },
    {
      id: 'sample-rajma',
      name: 'Rajma',
      baseServings: 3,
      note: 'Cooked for six on Tuesday and Friday — base three servings, doubled. The beans soak overnight; plan for it.',
      ingredients: [
        ing('1 ½', 'cup', 'kidney beans, dried', 'pantry'),
        ing('2', '', 'onion', 'produce'),
        ing('3', '', 'tomato', 'produce'),
        ing('1', 'tbsp', 'ginger-garlic paste', 'pantry'),
        ing('2', 'tsp', 'rajma masala', 'pantry'),
        ing('3', 'tbsp', 'oil', 'pantry'),
        ing('¼', 'cup', 'coriander', 'produce'),
        ing('1 ¼', 'tsp', 'salt', 'pantry'),
      ],
    },
    {
      id: 'sample-curd-rice',
      name: 'Curd rice',
      baseServings: 4,
      note: 'The lunch that ends every other lunch. No cooking beyond the tempering.',
      ingredients: [
        ing('2', 'cup', 'cooked rice', 'pantry'),
        ing('2', 'cup', 'curd', 'dairy'),
        ing('¼', 'cup', 'milk', 'dairy'),
        ing('1', 'tsp', 'ginger, grated', 'produce'),
        ing('1', '', 'green chili', 'produce'),
        ing('6', '', 'curry leaves', 'produce'),
        ing('1', 'tsp', 'mustard seeds', 'pantry'),
        ing('1', 'tbsp', 'oil', 'pantry'),
        ing('½', 'tsp', 'salt', 'pantry'),
      ],
    },
  ]
  const slots = emptySlots()
  const put = (day: number, meal: number, recipeId: string, servings: number) => {
    slots[day * MEALS.length + meal] = { recipeId, servings }
  }
  // Eighteen of twenty-eight filled, the rest honestly empty — Thursday's
  // breakfast and every snack slot included.
  put(0, 0, 'sample-poha', 4)
  put(0, 1, 'sample-curd-rice', 4)
  put(0, 2, 'sample-chole', 4)
  put(1, 0, 'sample-upma', 4)
  put(1, 1, 'sample-pulao', 6)
  put(1, 2, 'sample-rajma', 6)
  put(2, 0, 'sample-poha', 4)
  put(3, 1, 'sample-curd-rice', 4)
  put(3, 2, 'sample-chole', 4)
  put(4, 0, 'sample-poha', 4)
  put(4, 1, 'sample-pulao', 6)
  put(4, 2, 'sample-rajma', 6)
  put(5, 0, 'sample-upma', 4)
  put(5, 1, 'sample-curd-rice', 4)
  put(5, 2, 'sample-chole', 4)
  put(6, 0, 'sample-upma', 4)
  put(6, 1, 'sample-curd-rice', 4)
  put(6, 2, 'sample-chole', 4)
  return { meta, recipes, slots }
}

// ---------- small JSX economy helpers ----------
// The labeled fields, the quiet icon actions and the week's slot editor
// repeat a lot; these keep the file inside its house line budget without
// hiding any behavior.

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

/** One slot's editor: the recipe select ("— empty —" is a first-class
 *  option) and, once a recipe is assigned, the servings input. An empty slot
 *  carries no servings — nothing is cooking, so nothing scales. */
function SlotEditor({ recipes, slot, onPatch, label, className }: {
  recipes: Recipe[]
  slot: Slot
  onPatch: (patch: Partial<Pick<Slot, 'recipeId' | 'servings'>>) => void
  label: string
  className?: string
}) {
  return (
    <div className={cn('flex min-w-0 items-center gap-1.5', className)}>
      <select
        value={slot.recipeId ?? ''}
        onChange={(e) => onPatch({ recipeId: e.target.value === '' ? null : e.target.value })}
        aria-label={`Recipe for ${label}`}
        className={cn(SELECT_CLS, 'min-w-0 flex-1')}
      >
        <option value="">— empty —</option>
        {recipes.map((r) => (
          <option key={r.id} value={r.id}>{r.name.trim() || 'Untitled recipe'}</option>
        ))}
      </select>
      {slot.recipeId !== null && (
        <Input type="number" min={1} max={MAX_SERVINGS} value={slot.servings} onChange={(e) => onPatch({ servings: clampServings(Number(e.target.value)) })} aria-label={`Servings for ${label}`} className="w-14 shrink-0 text-xs tabular-nums" />
      )}
    </div>
  )
}

// ---------- the tool ----------

export function MealPlanTool() {
  // Defaults on both server and client for the first render; the stored plan
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [meta, setMeta] = useState<PlanMeta>({ title: '', week: '', household: '', footer: '' })
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [slots, setSlots] = useState<Slot[]>(emptySlots)
  const [openRecipeId, setOpenRecipeId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty plan.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, recipes, slots }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, recipes, slots, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a plan is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && stored.recipes.length > 0) {
        setMeta(stored.meta)
        setRecipes(stored.recipes)
        setSlots(stored.slots)
        setOpenRecipeId(null)
      } else {
        const sample = samplePlan()
        setMeta(sample.meta)
        setRecipes(sample.recipes)
        setSlots(sample.slots)
        setOpenRecipeId(sample.recipes[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const grocery = useMemo(() => groceryList(recipes, slots), [recipes, slots])

  const updateMeta = (patch: Partial<PlanMeta>) => setMeta((m) => ({ ...m, ...patch }))
  const patchRecipe = (id: string, patch: Partial<Omit<Recipe, 'id' | 'ingredients'>>) =>
    setRecipes((cur) => cur.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const patchIngredient = (recipeId: string, ingId: string, patch: Partial<Omit<Ingredient, 'id'>>) =>
    setRecipes((cur) => cur.map((r) => (r.id === recipeId ? { ...r, ingredients: r.ingredients.map((g) => (g.id === ingId ? { ...g, ...patch } : g)) } : r)))
  const removeIngredient = (recipeId: string, ingId: string) =>
    setRecipes((cur) => cur.map((r) => (r.id === recipeId ? { ...r, ingredients: r.ingredients.filter((g) => g.id !== ingId) } : r)))

  const patchRecipeList = (id: string, ingredients: Ingredient[]) =>
    setRecipes((cur) => cur.map((r) => (r.id === id ? { ...r, ingredients } : r)))

  const addIngredient = (recipeId: string) => {
    const recipe = recipes.find((r) => r.id === recipeId)
    if (!recipe) return
    if (recipe.ingredients.length >= MAX_INGREDIENTS) {
      toast.error(`${MAX_INGREDIENTS} ingredients is the cap for one recipe — a longer list wants two recipes`)
      return
    }
    patchRecipeList(recipeId, [...recipe.ingredients, { id: mkId(), qty: '', unit: '', item: '', aisle: 'produce' }])
  }

  const addRecipe = () => {
    if (recipes.length >= MAX_RECIPES) {
      toast.error(`${MAX_RECIPES} recipes is the cap — a library that big wants two files anyway`)
      return
    }
    const r: Recipe = {
      id: mkId(),
      name: '',
      baseServings: DEFAULT_SERVINGS,
      ingredients: [{ id: mkId(), qty: '', unit: '', item: '', aisle: 'produce' }],
      note: '',
    }
    setRecipes([...recipes, r])
    setOpenRecipeId(r.id)
  }

  const duplicateRecipe = (id: string) => {
    const idx = recipes.findIndex((r) => r.id === id)
    if (idx < 0) return
    if (recipes.length >= MAX_RECIPES) {
      toast.error(`${MAX_RECIPES} recipes is the cap — a library that big wants two files anyway`)
      return
    }
    const src = recipes[idx]
    const copy: Recipe = {
      id: mkId(),
      name: src.name,
      baseServings: src.baseServings,
      ingredients: src.ingredients.map((g) => ({ ...g, id: mkId() })),
      note: src.note,
    }
    const next = [...recipes]
    next.splice(idx + 1, 0, copy)
    setRecipes(next)
    setOpenRecipeId(copy.id)
  }

  // Deleting a recipe empties its slots — a dangling recipeId in the grid
  // would be a ghost the grocery list can see but the library cannot.
  const removeRecipe = (id: string) => {
    setRecipes((cur) => cur.filter((r) => r.id !== id))
    setSlots((cur) => cur.map((s) => (s.recipeId === id ? { ...s, recipeId: null } : s)))
    setOpenRecipeId((cur) => (cur === id ? null : cur))
  }

  const patchSlot = (day: number, meal: number, patch: Partial<Pick<Slot, 'recipeId' | 'servings'>>) =>
    setSlots((cur) => cur.map((s, i) => (i === day * MEALS.length + meal ? { ...s, ...patch } : s)))

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', week: '', household: '', footer: '' })
    setRecipes([])
    setSlots(emptySlots())
    setOpenRecipeId(null)
  }

  const loadSample = () => {
    const sample = samplePlan()
    setMeta(sample.meta)
    setRecipes(sample.recipes)
    setSlots(sample.slots)
    setOpenRecipeId(sample.recipes[0]?.id ?? null)
  }

  // One renderer, two consumers: the preview injects the same header, grid,
  // recipe and grocery markup the export writes, and the export writes the
  // very same functions' output into the standalone document.
  const previewMarkup = useMemo(() => {
    if (recipes.length === 0) return ''
    return [
      `<div class="mp-page">${headerMarkup(meta, recipes.length, grocery.filledSlots)}${weekGridMarkup(recipes, slots)}</div>`,
      ...recipes.map((r, i) => `<div class="mp-page">${recipeCardMarkup(r, i, recipes.length, scheduleFor(r.id, slots))}</div>`),
      `<div class="mp-page">${groceryMarkup(grocery)}</div>`,
    ].join('\n')
  }, [meta, recipes, slots, grocery])

  const exportHtml = useMemo(() => (recipes.length > 0 ? buildPlanDocument(meta, recipes, slots, grocery) : ''), [meta, recipes, slots, grocery])

  const hasPlan = recipes.length > 0
  const atRecipeCap = recipes.length >= MAX_RECIPES

  const downloadHtml = () => {
    if (!hasPlan) return
    try {
      const name = meta.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'meal-plan'
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${name}.html`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasPlan) return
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
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="mealplan-sample">
            <Utensils className="size-4" aria-hidden="true" /> Load the sample week
          </Button>
          {hasPlan && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {recipes.length} {recipes.length === 1 ? 'recipe' : 'recipes'} · {grocery.filledSlots} of {TOTAL_SLOTS} slots filled
            </p>
          )}
        </div>
        {hasPlan && (
          <TwoStepClear
            question="Delete every recipe, slot and the stored plan from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="mealplan-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. minmax(0,1fr) respects the track. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="mealplan-meta">
            <p className="text-xs font-medium text-muted-foreground">The plan header</p>
            <div className="mt-3 space-y-3">
              <TextField id="mp-f-title" label="Title" value={meta.title} onChange={(v) => updateMeta({ title: v })} placeholder="Week of 4 January — household of four" max={160} />
              <TextField id="mp-f-week" label="Week (free text)" hint="No calendar picker on purpose: you type exactly what you mean, and the plan prints it as typed." value={meta.week} onChange={(v) => updateMeta({ week: v })} placeholder="Week of 4 January" max={80} />
              {/* One column below 480px: two side-by-side inputs have an
                  intrinsic min width the card cannot shrink below on a phone. */}
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <TextField id="mp-f-household" label="Household" hint="Who the food is for." value={meta.household} onChange={(v) => updateMeta({ household: v })} placeholder="Feeds four" max={80} />
                <TextField id="mp-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Shop Saturday morning" max={160} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="mealplan-recipes">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The recipe library</p>
              <p className="text-xs tabular-nums text-muted-foreground">{recipes.length} of {MAX_RECIPES}</p>
            </div>
            {recipes.length > 0 ? (
              <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {recipes.map((r, i) => {
                  const open = r.id === openRecipeId
                  const rname = r.name.trim() || `Recipe ${i + 1}`
                  return (
                    <div key={r.id} className={cn('rounded-lg border p-2.5', open ? 'border-primary/60 bg-primary/5' : 'bg-background')}>
                      <div className="flex items-start gap-1.5">
                        <button
                          type="button"
                          onClick={() => setOpenRecipeId(open ? null : r.id)}
                          aria-expanded={open}
                          className="min-w-0 flex-1 rounded-md text-left"
                        >
                          <span className="block truncate text-sm font-medium">{rname}</span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            base {r.baseServings} servings · {r.ingredients.length} {r.ingredients.length === 1 ? 'ingredient' : 'ingredients'}
                            {r.note.trim() ? ` · ${r.note.trim()}` : ''}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconAction label={open ? `Collapse ${rname}` : `Edit ${rname}`} onClick={() => setOpenRecipeId(open ? null : r.id)}>
                            {open ? <ChevronDown className="size-4" aria-hidden="true" /> : <ChevronRight className="size-4" aria-hidden="true" />}
                          </IconAction>
                          <IconAction label={`Duplicate ${rname}`} disabled={atRecipeCap} onClick={() => duplicateRecipe(r.id)}>
                            <Copy className="size-4" aria-hidden="true" />
                          </IconAction>
                          <IconAction label={`Delete ${rname}`} onClick={() => removeRecipe(r.id)}>
                            <Trash2 className="size-4" aria-hidden="true" />
                          </IconAction>
                        </div>
                      </div>

                      {open && (
                        <div className="mt-3 border-t pt-3">
                          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                            <TextField id={`mp-f-name-${r.id}`} label="Name" value={r.name} onChange={(v) => patchRecipe(r.id, { name: v })} placeholder="Poha" max={80} />
                            <div>
                              <Label htmlFor={`mp-f-base-${r.id}`}>Base servings</Label>
                              <Input id={`mp-f-base-${r.id}`} type="number" min={1} max={MAX_SERVINGS} value={r.baseServings} onChange={(e) => patchRecipe(r.id, { baseServings: clampServings(Number(e.target.value)) })} className="mt-1.5 w-24" />
                              <p className="mt-1.5 text-xs text-muted-foreground">What the ingredient lines are written for; the week grid scales from here.</p>
                            </div>
                          </div>
                          <div className="mt-3">
                            <Label htmlFor={`mp-f-note-${r.id}`}>Note (optional)</Label>
                            <Textarea id={`mp-f-note-${r.id}`} value={r.note} onChange={(e) => patchRecipe(r.id, { note: e.target.value.slice(0, 160) })} rows={2} placeholder="One line about how this recipe actually cooks." className="mt-1.5 min-h-16" />
                          </div>
                          <div className="mt-3 border-t pt-3">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-muted-foreground">The ingredients</p>
                              <p className="text-xs tabular-nums text-muted-foreground">{r.ingredients.length} of {MAX_INGREDIENTS}</p>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Qty is free text on purpose: 2, 1.5, 1 1/2 and ½ all parse; anything else — &ldquo;to taste&rdquo; — stays as written and is flagged in the grocery list.
                            </p>
                            {r.ingredients.length > 0 ? (
                              <div className="mt-3 space-y-2">
                                {r.ingredients.map((g, gi) => (
                                  <div key={g.id} className="rounded-lg border bg-background p-2.5">
                                    <div className="flex items-center justify-between gap-1.5">
                                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Ingredient {gi + 1}</p>
                                      <IconAction label={`Delete ingredient ${gi + 1} of ${rname}`} onClick={() => removeIngredient(r.id, g.id)}>
                                        <Trash2 className="size-4" aria-hidden="true" />
                                      </IconAction>
                                    </div>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      <Input value={g.qty} onChange={(e) => patchIngredient(r.id, g.id, { qty: e.target.value })} placeholder="Qty" maxLength={16} aria-label={`Quantity for ingredient ${gi + 1} of ${rname}`} className="w-16 shrink-0 font-mono text-xs" />
                                      <Input value={g.unit} onChange={(e) => patchIngredient(r.id, g.id, { unit: e.target.value })} placeholder="Unit" maxLength={20} aria-label={`Unit for ingredient ${gi + 1} of ${rname}`} className="w-20 shrink-0 text-xs" />
                                      <Input value={g.item} onChange={(e) => patchIngredient(r.id, g.id, { item: e.target.value })} placeholder="Item" maxLength={60} aria-label={`Item for ingredient ${gi + 1} of ${rname}`} className="min-w-0 flex-1" />
                                      <select value={g.aisle} onChange={(e) => patchIngredient(r.id, g.id, { aisle: e.target.value as Aisle })} aria-label={`Aisle for ingredient ${gi + 1} of ${rname}`} className={SELECT_CLS}>
                                        {AISLES.map((a) => (
                                          <option key={a.key} value={a.key}>{a.name}</option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="mt-3 text-sm text-muted-foreground">No ingredients yet — an empty recipe buys nothing, honestly.</p>
                            )}
                            <div className="mt-3">
                              <Button type="button" variant="outline" size="sm" onClick={() => addIngredient(r.id)} disabled={r.ingredients.length >= MAX_INGREDIENTS}>
                                <Plus className="size-4" aria-hidden="true" /> Add an ingredient
                              </Button>
                            </div>
                            {r.ingredients.length >= MAX_INGREDIENTS && (
                              <p className="mt-2 text-xs text-amber-600" aria-live="polite">{MAX_INGREDIENTS} ingredients is the cap for one recipe; a longer list wants two recipes.</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No recipes yet. Add one below, or load the sample week to see the shape.</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addRecipe} disabled={atRecipeCap}>
                <Plus className="size-4" aria-hidden="true" /> Add a recipe
              </Button>
            </div>
            {atRecipeCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">{MAX_RECIPES} recipes is the cap; a library that big wants two files anyway.</p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">Up to {MAX_RECIPES} recipes. Rows collapse, duplicate and delete; a deleted recipe leaves its slots empty, honestly.</p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="mealplan-week">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The week</p>
              <p className="text-xs tabular-nums text-muted-foreground">{grocery.filledSlots} of {TOTAL_SLOTS} slots filled</p>
            </div>
            {/* Wide: one 8-column grid — a corner, seven day headers, then a
                label + seven cells per meal. Every child is min-w-0 and every
                track is minmax(0,1fr) except the auto label column, or the
                widest recipe name would size the track and blow the card. */}
            <div className="mt-3 hidden gap-1.5 lg:grid lg:grid-cols-[auto_repeat(7,minmax(0,1fr))]">
              <div aria-hidden="true" />
              {DAYS.map((day) => (
                <p key={day} className="min-w-0 truncate pb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{day}</p>
              ))}
              {MEALS.map((meal, mi) => (
                <Fragment key={meal}>
                  <p className="min-w-0 self-center pr-1 text-xs font-medium text-muted-foreground">{meal}</p>
                  {DAYS.map((day, di) => (
                    <SlotEditor
                      key={`${day}-${meal}`}
                      recipes={recipes}
                      slot={slots[di * MEALS.length + mi] ?? { recipeId: null, servings: DEFAULT_SERVINGS }}
                      onPatch={(patch) => patchSlot(di, mi, patch)}
                      label={`${day} ${meal}`}
                    />
                  ))}
                </Fragment>
              ))}
            </div>
            {/* Narrow: the same slots, stacked as one card per day. */}
            <div className="mt-3 space-y-2 lg:hidden">
              {DAYS.map((day, di) => (
                <div key={day} className="rounded-lg border bg-background p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{day}</p>
                  <div className="mt-2 space-y-2">
                    {MEALS.map((meal, mi) => (
                      <div key={meal} className="flex items-center gap-2">
                        <p className="w-20 shrink-0 text-xs text-muted-foreground">{meal}</p>
                        <SlotEditor
                          className="min-w-0 flex-1"
                          recipes={recipes}
                          slot={slots[di * MEALS.length + mi] ?? { recipeId: null, servings: DEFAULT_SERVINGS }}
                          onPatch={(patch) => patchSlot(di, mi, patch)}
                          label={`${day} ${meal}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Servings appear once a recipe is assigned — they default to 4 and clamp to 1–{MAX_SERVINGS}. Empty slots are honest: Thursday&rsquo;s breakfast and every snack slot can stay open.
            </p>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="mealplan-grocery">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><ShoppingBasket className="size-3.5" aria-hidden="true" /> The grocery list</p>
              {grocery.lineCount > 0 && (
                <p className="text-xs tabular-nums text-muted-foreground">
                  {grocery.lineCount} {grocery.lineCount === 1 ? 'line' : 'lines'}{grocery.asWrittenCount > 0 ? ` · ${grocery.asWrittenCount} as written` : ''}
                </p>
              )}
            </div>
            {grocery.groups.length > 0 ? (
              <>
                <div className="mt-3 max-h-96 space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {grocery.groups.map((grp) => (
                    <div key={grp.aisle}>
                      <p className="flex items-center gap-1.5 text-xs font-semibold">
                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: grp.dot }} aria-hidden="true" />
                        {grp.name}
                        <span className="font-normal tabular-nums text-muted-foreground">· {grp.lines.length} {grp.lines.length === 1 ? 'line' : 'lines'}</span>
                      </p>
                      <div className="mt-1.5 space-y-1">
                        {grp.lines.map((l, li) =>
                          l.asWritten ? (
                            <p key={li} className="text-xs">
                              <span className="block truncate">{l.item}</span>
                              <span className="block font-mono text-amber-600">{l.qtyText}{l.unit ? ` ${l.unit}` : ''} — qty as written</span>
                            </p>
                          ) : (
                            <p key={li} className="flex items-baseline justify-between gap-3 text-xs">
                              <span className="min-w-0 flex-1 truncate">{l.item}</span>
                              <span className="shrink-0 tabular-nums">{l.qtyText}{l.unit ? ` ${l.unit}` : ''}</span>
                            </p>
                          ),
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  Lines merge by item and unit across the week; quantities scale by servings ÷ base servings — arithmetic, not cooking judgment. Flagged lines never became numbers; they are listed as typed.
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No slots filled yet — assign a recipe to a day and the list builds itself, scaled and merged by aisle.</p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The plan preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="mealplan-preview">
              {hasPlan ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: previewMarkup }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Utensils className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No recipes yet. Add one, or load the sample week.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes, plan header to grocery list.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="mealplan-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasPlan}>
                <Download className="size-4" aria-hidden="true" /> Download the plan
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasPlan} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the plan header, the week grid, every recipe card at base servings with its schedule note, and the grocery list by
              aisle, and a footer that says it carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="mealplan-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasPlan}>
                <Printer className="size-4" aria-hidden="true" /> Print the plan
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header and the week grid, one recipe per page and the grocery list; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        {`The honest limits: ${MAX_RECIPES} recipes, ${MAX_INGREDIENTS} ingredients per recipe and ${MAX_SERVINGS} servings are the caps, each named where it binds; a recipe at 1 base serving cooked for 24 scales its lines ×24, and at 24 cooked for 1 it scales ×¼. Recipe Converter turns one recipe's cups into grams and scales one ingredient line at a time; Expense Tracker keeps score of food money after it is spent; Event Planner runs one event's dashboard — nothing planned the week's meals and walked you out the door with one list, so this does. Quantities scale by arithmetic, not cooking judgment — salt, spices and 'to taste' stay as written on purpose. Nothing here touches the network: the plan is built, aggregated, exported and printed locally, and persists under ${STORAGE_KEY} in this browser only.`}
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the recipes, the week grid and the grocery list are built, scaled, aggregated, exported and printed locally, and the only thing stored is the plan itself in this browser under one localStorage key." />

      {/* Print-only: the header and the week grid, one recipe per page and
          the grocery list, laid out from the same renderer output as the
          preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasPlan && (
          <>
            <div className="mp-print-page" dangerouslySetInnerHTML={{ __html: `${headerMarkup(meta, recipes.length, grocery.filledSlots)}${weekGridMarkup(recipes, slots)}` }} />
            {recipes.map((r, i) => (
              <div key={r.id} className="mp-print-page" dangerouslySetInnerHTML={{ __html: recipeCardMarkup(r, i, recipes.length, scheduleFor(r.id, slots)) }} />
            ))}
            <div className="mp-print-page" dangerouslySetInnerHTML={{ __html: groceryMarkup(grocery) }} />
          </>
        )}
      </div>
    </div>
  )
}
