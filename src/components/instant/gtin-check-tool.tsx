'use client'

// GTIN Check — validate GS1 check digits by hand and decode GS1 element
// strings, all with two small parsers written in this file.
//
// The check-digit engine is the GS1 mod-10 rule, shown stepwise: payload
// digits are multiplied from the right with weights alternating 3, 1, the
// products accumulate, and the check digit is (10 - sum mod 10) mod 10.
// Families are named by length — GTIN-8 (EAN-8), GTIN-12 (UPC-A), GTIN-13
// (EAN-13, with the ISBN-13 bookland note when it starts 978/979) and
// GTIN-14 (ITF-14). An invalid number states the exact expected digit.
//
// The GS1 string decoder walks an element string the way a scanner hands it
// over: an application identifier (2-4 digits) is matched at the cursor
// (4-digit decimal families like 310n-339n and 390n-399n win over 3-digit
// 400-403, which win over 2-digit AIs), fixed-length values are cut at their
// documented size, and variable-length values run until a GS separator —
// ASCII 29 or the typeable | — or until the standard AI-lookahead heuristic
// fires: the next 2-4 digits that form a known AI start the next field. That
// heuristic is exactly how every offline decoder behaves without a
// separator, and it is honest about its one failure mode: a lot number
// containing a digit run that looks like an AI can be split early, which the
// result panel says in words. Dates decode with GS1's 51-year window rule,
// decimal-point AIs insert the implied decimal, and embedded GTIN/SSCC
// values get their check digits re-verified with the same mod-10 engine.
//
// The prefix table is the published GS1 prefix ranges, abridged to the
// entries named on the tool page — it is a lookup aid, not the registry.
// Everything runs in this tab; nothing is sent anywhere.

import { useMemo, useState } from 'react'
import { Check, TriangleAlert, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PasteButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DRAFT_KEY = 'sow-gtin-check-draft-v1'
const GS = '\u001D'
const BULK_CAP = 500

// ---------------------------------------------------------------- mod-10 ----

/** GS1 mod-10: multiply payload digits from the right with weights
 *  alternating 3, 1, sum the products, check = (10 - sum mod 10) mod 10. */
function gtinCheckDigit(payload: string): number {
  let sum = 0
  for (let i = payload.length - 1, w = 3; i >= 0; i--, w = w === 3 ? 1 : 3) {
    sum += Number(payload[i]) * w
  }
  return (10 - (sum % 10)) % 10
}

interface CheckStep {
  pos: number
  digit: number
  weight: number
  product: number
  running: number
}

/** Stepwise trace: one row per payload digit (positions counted from the
 *  left for reading; the weight column shows where the 3s and 1s fall), then
 *  the (10 - sum mod 10) mod 10 finish. */
function gtinSteps(payload: string): { steps: CheckStep[]; sum: number; expected: number } {
  const steps: CheckStep[] = []
  let running = 0
  for (let p = 0; p < payload.length; p++) {
    const digit = Number(payload[p])
    const weight = (payload.length - 1 - p) % 2 === 0 ? 3 : 1
    running += digit * weight
    steps.push({ pos: p + 1, digit, weight, product: digit * weight, running })
  }
  return { steps, sum: running, expected: (10 - (running % 10)) % 10 }
}

// --------------------------------------------------------------- families ---

function gtinFamily(len: number, digits: string): string | null {
  if (len === 8) return 'EAN-8 / GTIN-8'
  if (len === 12) return 'UPC-A / GTIN-12'
  if (len === 13) return /^97[89]/.test(digits) ? 'EAN-13 / GTIN-13 — ISBN-13 (bookland)' : 'EAN-13 / GTIN-13'
  if (len === 14) return 'GTIN-14 / ITF-14 (logistic)'
  return null
}

// ----------------------------------------------------------- prefix table ---
// Published GS1 prefix ranges, abridged to the commonly cited entries.

const PREFIX_RANGES: Array<[number, number, string]> = [
  [0, 19, 'United States and Canada'],
  [30, 39, 'United States and Canada'],
  [380, 380, 'Bulgaria'],
  [400, 440, 'Germany'],
  [450, 459, 'Japan'],
  [490, 499, 'Japan'],
  [500, 509, 'United Kingdom'],
  [590, 599, 'Poland'],
  [600, 601, 'South Africa'],
  [640, 649, 'Finland'],
  [690, 699, 'China'],
  [750, 750, 'Mexico'],
  [870, 879, 'Netherlands'],
  [890, 890, 'India'],
  [930, 939, 'Australia'],
  [978, 979, 'ISBN bookland (books)'],
]

/** Map a GTIN to its GS1 member-organization prefix. GTIN-13 speaks for
 *  itself; UPC-A rides inside the 13-digit space with a leading 0; GTIN-14
 *  carries an indicator digit in front of the 13-digit prefix. GTIN-8 has
 *  its own prefix registry, which this abridged table does not carry. */
function gtinPrefix(digits: string): { prefix: string; label: string } | null {
  let thirteen: string | null = null
  if (digits.length === 13) thirteen = digits
  else if (digits.length === 12) thirteen = `0${digits}`
  else if (digits.length === 14) thirteen = digits.slice(1)
  if (!thirteen) return null
  if (digits.length === 13 && /^97[89]/.test(digits)) {
    return { prefix: thirteen.slice(0, 3), label: 'ISBN bookland (books)' }
  }
  const p3 = Number(thirteen.slice(0, 3))
  for (const [lo, hi, label] of PREFIX_RANGES) {
    if (p3 >= lo && p3 <= hi) return { prefix: thirteen.slice(0, 3), label }
  }
  return { prefix: thirteen.slice(0, 3), label: 'not in the abridged table' }
}

// ------------------------------------------------------------ check mode ----

interface CheckOutcome {
  kind: 'empty' | 'chars' | 'length' | 'valid' | 'invalid'
  cleaned: string
  message: string
  family?: string
  expected?: number
  typed?: number
  prefix?: { prefix: string; label: string } | null
}

function analyzeGtin(raw: string): CheckOutcome {
  const cleaned = raw.replace(/[\s-]/g, '')
  if (!cleaned) return { kind: 'empty', cleaned, message: 'Type a GTIN — 8, 12, 13 or 14 digits.' }
  const badAt = [...cleaned].findIndex((c) => !/\d/.test(c))
  if (badAt >= 0) {
    return {
      kind: 'chars',
      cleaned,
      message: `"${cleaned[badAt]}" at position ${badAt + 1} is not a digit (after removing spaces and dashes) — GTINs use digits only.`,
    }
  }
  const family = gtinFamily(cleaned.length, cleaned)
  if (!family) {
    return {
      kind: 'length',
      cleaned,
      message: `GTINs run 8, 12, 13 or 14 digits — this one has ${cleaned.length}.`,
    }
  }
  const { expected } = gtinSteps(cleaned.slice(0, -1))
  const typed = Number(cleaned[cleaned.length - 1])
  const prefix = gtinPrefix(cleaned)
  if (typed !== expected) {
    return {
      kind: 'invalid',
      cleaned,
      family,
      expected,
      typed,
      prefix,
      message: `Check digit is wrong: position ${cleaned.length} must be ${expected}, you typed ${typed}.`,
    }
  }
  return {
    kind: 'valid',
    cleaned,
    family,
    expected,
    typed,
    prefix,
    message: `Valid check digit — the ${family} passes the GS1 mod-10 rule.`,
  }
}

// ------------------------------------------------------------ GS1 decoding --

interface AiDef {
  /** The AI code as it appears in the string: '00', '403', '7003'. Decimal
   *  families carry their 3-digit head ('310') — their full key is the head
   *  plus a decimal-position digit, so their key length is 4. */
  code: string
  keyLen: number
  name: string
  /** Exact value length, or null for variable-length (needs a separator or
   *  the AI-lookahead heuristic to know where it ends). */
  fixed: number | null
  max?: number
  date?: boolean
  gtin?: boolean
  sscc?: boolean
  /** The 4th AI digit is an implied decimal position (310n-339n, 390n-399n). */
  decimal?: boolean
}

const AI_DEFS: AiDef[] = [
  { code: '00', keyLen: 2, name: 'SSCC — serial shipping container code', fixed: 18, sscc: true },
  { code: '01', keyLen: 2, name: 'GTIN-14 — trade item identification', fixed: 14, gtin: true },
  { code: '02', keyLen: 2, name: 'GTIN of the contained trade items', fixed: 14, gtin: true },
  { code: '10', keyLen: 2, name: 'Batch or lot number', fixed: null, max: 20 },
  { code: '11', keyLen: 2, name: 'Production date', fixed: 6, date: true },
  { code: '12', keyLen: 2, name: 'Due date', fixed: 6, date: true },
  { code: '13', keyLen: 2, name: 'Packaging date', fixed: 6, date: true },
  { code: '15', keyLen: 2, name: 'Best-before date', fixed: 6, date: true },
  { code: '17', keyLen: 2, name: 'Expiration date', fixed: 6, date: true },
  { code: '20', keyLen: 2, name: 'Internal product variant', fixed: 2 },
  { code: '21', keyLen: 2, name: 'Serial number', fixed: null, max: 20 },
  { code: '30', keyLen: 2, name: 'Count of trade items', fixed: null, max: 8 },
  { code: '37', keyLen: 2, name: 'Count of trade items inside a package', fixed: null, max: 8 },
  { code: '400', keyLen: 3, name: 'Order number', fixed: null, max: 30 },
  { code: '401', keyLen: 3, name: 'Consignment number', fixed: null, max: 30 },
  { code: '402', keyLen: 3, name: 'Shipment number in a serial shipping container', fixed: null, max: 30 },
  { code: '403', keyLen: 3, name: 'Routing code', fixed: null, max: 30 },
  { code: '7003', keyLen: 4, name: 'Expiry date and time', fixed: 10 },
]

const AI_BY_CODE: Record<string, AiDef> = {}
for (const def of AI_DEFS) AI_BY_CODE[def.code] = def

const AI_7003 = AI_BY_CODE['7003']
const AI_400 = AI_BY_CODE['400']
const AI_401 = AI_BY_CODE['401']
const AI_402 = AI_BY_CODE['402']
const AI_403 = AI_BY_CODE['403']

/** Decimal-point families (abridged): 310n-316n metric measures, 320n-329n
 *  imperial measures, 330n-339n logistic measures, 390n-399n variable
 *  monetary amounts. The 4th AI digit is the decimal position. */
function decimalFamilyLabel(head3: string): string {
  if (head3 >= '321' && head3 <= '329') return 'Trade measure (imperial units)'
  if (head3 >= '331' && head3 <= '339') return 'Logistic measure (metric units)'
  const named: Record<string, string> = {
    '310': 'Net weight, kilograms',
    '311': 'Length or first dimension, metres',
    '312': 'Width, diameter or second dimension, metres',
    '313': 'Height, depth or third dimension, metres',
    '314': 'Area, square metres',
    '315': 'Net volume, litres',
    '316': 'Net volume, cubic metres',
    '320': 'Net weight, pounds',
    '330': 'Logistic weight, kilograms',
  }
  return named[head3] ?? 'Measure with implied decimals'
}

/** Match an application identifier at cursor i: 4-digit keys first (the
 *  decimal families and 7003), then 3-digit (400-403), then 2-digit. This
 *  most-specific-first order is what makes the variable-length lookahead
 *  unambiguous for the AIs this decoder carries. */
function matchAi(s: string, i: number): AiDef | null {
  const d4 = s.slice(i, i + 4)
  if (d4.length === 4) {
    if (d4 === '7003') return AI_7003
    if (/^(31[0-6]|32[0-9]|33[0-9]|39[0-9])\d$/.test(d4)) {
      return {
        code: d4.slice(0, 3),
        keyLen: 4,
        name: decimalFamilyLabel(d4.slice(0, 3)),
        fixed: d4.startsWith('39') ? null : 6,
        max: d4.startsWith('39') ? 15 : undefined,
        decimal: true,
      }
    }
  }
  const d3 = s.slice(i, i + 3)
  if (d3.length === 3 && /^40[0-3]$/.test(d3)) {
    return d3 === '400' ? AI_400 : d3 === '401' ? AI_401 : d3 === '402' ? AI_402 : AI_403
  }
  const d2 = s.slice(i, i + 2)
  if (d2.length === 2) return AI_BY_CODE[d2] ?? null
  return null
}

/** Insert the implied decimal point: AI 3101 with value 001235 means 1.235 kg. */
function withDecimal(value: string, pos: number): string {
  if (pos === 0) return value
  const head = value.slice(0, pos) || '0'
  return `${head}.${value.slice(pos)}`
}

/** Decode a YYMMDD date with GS1's 51-year window: 51-99 → 1900s, 00-50 →
 *  2000s. Returns the error text instead of a date when month or day are
 *  impossible. */
function decodeDate(value: string): string | { error: string } {
  const yy = Number(value.slice(0, 2))
  const mm = Number(value.slice(2, 4))
  const dd = Number(value.slice(4, 6))
  if (mm < 1 || mm > 12) return { error: `month "${value.slice(2, 4)}" is outside 01-12` }
  if (dd < 1 || dd > 31) return { error: `day "${value.slice(4, 6)}" is outside 01-31` }
  const year = yy >= 51 ? 1900 + yy : 2000 + yy
  return `${year}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
}

/** Verify a GTIN-14 or SSCC (both use the same mod-10 rule) and word the
 *  result. A bad embedded check digit is a warning on the field, not a
 *  failure of the whole string. */
function embeddedCheck(value: string, kind: 'GTIN' | 'SSCC'): string | null {
  const expected = gtinCheckDigit(value.slice(0, -1))
  const typed = Number(value[value.length - 1])
  if (typed !== expected) {
    return `the ${kind} inside this field fails its check digit — position ${value.length} must be ${expected}, is ${typed}`
  }
  return null
}

interface Gs1Field {
  ai: string
  name: string
  raw: string
  display: string
  warning?: string
  /** True when this variable field ended because the AI-lookahead heuristic
   *  fired — no explicit separator was typed, so a value containing digits
   *  that look like an AI may have been cut early. */
  heuristicSplit?: boolean
}

interface Gs1Outcome {
  ok: boolean
  fields: Gs1Field[]
  error?: string
  heuristicSplits: number
}

function validateValue(def: AiDef, key: string, value: string): { display: string; warning?: string } | string {
  if (def.gtin || def.sscc) {
    const kind = def.gtin ? 'GTIN' : 'SSCC'
    if (!/^\d+$/.test(value)) return `the ${kind} must be digits only, found "${value}"`
    const warning = embeddedCheck(value, kind)
    if (def.gtin) {
      const prefix = gtinPrefix(value)
      return { display: `${value}${prefix ? ` — prefix ${prefix.prefix} (${prefix.label})` : ''}`, warning: warning ?? undefined }
    }
    return { display: value, warning: warning ?? undefined }
  }
  if (def.date) {
    const decoded = decodeDate(value)
    if (typeof decoded === 'string') return { display: `${decoded} (decoded from YYMMDD "${value}")` }
    return `the date is impossible: ${decoded.error}`
  }
  if (def.decimal) {
    if (!/^\d+$/.test(value)) return `the value must be digits only, found "${value}"`
    const pos = Number(key[key.length - 1])
    return { display: `${withDecimal(value, pos)} (${pos} implied decimal place${pos === 1 ? '' : 's'})` }
  }
  if (def.fixed != null) return { display: value }
  // Variable numeric AIs (30, 37): digits only.
  if (key === '30' || key === '37') {
    if (!/^\d+$/.test(value)) return `the count must be digits only, found "${value}"`
  }
  return { display: value }
}

function buildField(def: AiDef, key: string, value: string, heuristicSplit?: boolean): Gs1Field | string {
  const checked = validateValue(def, key, value)
  if (typeof checked === 'string') return `AI (${key}) ${def.name.toLowerCase()}: ${checked}`
  return {
    ai: key,
    name: def.name,
    raw: value,
    display: checked.display,
    warning: checked.warning,
    heuristicSplit,
  }
}

/** The element-string decoder. Parenthesized form (01)...(10)... is tried
 *  first when a '(' appears — it is unambiguous by construction. The raw
 *  form walks the string with GS/| separators and the AI-lookahead
 *  heuristic, exactly as specced. */
function decodeGs1(raw: string): Gs1Outcome {
  const s = raw.trim()
  if (!s) return { ok: false, fields: [], error: 'Type an element string — for example 0109506001357538|10ABC123|17261231.', heuristicSplits: 0 }
  if (s.includes('(')) return decodeParenthesized(s)

  const fields: Gs1Field[] = []
  let i = 0
  let heuristicSplits = 0
  while (i < s.length) {
    const ch = s[i]
    if (ch === GS || ch === '|') {
      i += 1
      continue
    }
    const def = matchAi(s, i)
    if (!def) {
      const run = /^\d{2,4}/.exec(s.slice(i, i + 4))
      return {
        ok: false,
        fields,
        error: `Position ${i + 1}: ${
          run
            ? `"${run[0]}" is not an application identifier this decoder knows`
            : `expected an application identifier (2-4 digits), found "${ch}"`
        }.`,
        heuristicSplits,
      }
    }
    const key = s.slice(i, i + def.keyLen)
    i += def.keyLen
    if (def.fixed != null) {
      const value = s.slice(i, i + def.fixed)
      if (value.length < def.fixed) {
        return {
          ok: false,
          fields,
          error: `AI (${key}) ${def.name.toLowerCase()} needs ${def.fixed} characters — only ${value.length} remain.`,
          heuristicSplits,
        }
      }
      i += def.fixed
      const field = buildField(def, key, value)
      if (typeof field === 'string') return { ok: false, fields, error: field, heuristicSplits }
      fields.push(field)
    } else {
      // Variable length: run until a separator, or until the cursor lands on
      // digits that form a known AI (the standard heuristic). At least one
      // value character is consumed before the lookahead is allowed to fire.
      let end = i
      while (end < s.length && s[end] !== GS && s[end] !== '|') {
        if (end > i && matchAi(s, end)) break
        end += 1
      }
      const value = s.slice(i, end)
      if (value.length === 0) {
        return { ok: false, fields, error: `AI (${key}) ${def.name.toLowerCase()} has an empty value.`, heuristicSplits }
      }
      if (value.length > (def.max ?? 48)) {
        return {
          ok: false,
          fields,
          error: `AI (${key}) value runs ${value.length} characters — the maximum is ${def.max}. Type | between fields to be exact.`,
          heuristicSplits,
        }
      }
      i = end
      const splitByHeuristic = end < s.length && s[end] !== GS && s[end] !== '|'
      if (splitByHeuristic) heuristicSplits += 1
      const field = buildField(def, key, value, splitByHeuristic)
      if (typeof field === 'string') return { ok: false, fields, error: field, heuristicSplits }
      fields.push(field)
    }
  }
  if (fields.length === 0) {
    return { ok: false, fields, error: 'No application identifier found — start with a 2-4 digit AI such as 01.', heuristicSplits }
  }
  return { ok: true, fields, heuristicSplits }
}

function decodeParenthesized(s: string): Gs1Outcome {
  const fields: Gs1Field[] = []
  let i = 0
  while (i < s.length) {
    if (s[i] !== '(') {
      return { ok: false, fields, error: `Position ${i + 1}: expected "(AI)" — the parenthesized form starts every field with an opening bracket.`, heuristicSplits: 0 }
    }
    const close = s.indexOf(')', i)
    if (close === -1) {
      return { ok: false, fields, error: `Position ${i + 1}: the application identifier is missing its closing bracket.`, heuristicSplits: 0 }
    }
    const key = s.slice(i + 1, close)
    const def = matchAi(key, 0)
    if (!def || def.keyLen !== key.length) {
      return { ok: false, fields, error: `(${key}) is not an application identifier this decoder knows.`, heuristicSplits: 0 }
    }
    const nextOpen = s.indexOf('(', close + 1)
    const value = s.slice(close + 1, nextOpen === -1 ? s.length : nextOpen)
    if (value.length === 0) {
      return { ok: false, fields, error: `(${key}) has an empty value.`, heuristicSplits: 0 }
    }
    if (def.fixed != null && value.length !== def.fixed) {
      return {
        ok: false,
        fields,
        error: `(${key}) ${def.name.toLowerCase()} takes exactly ${def.fixed} characters — this one has ${value.length}.`,
        heuristicSplits: 0,
      }
    }
    if (def.fixed == null && value.length > (def.max ?? 48)) {
      return {
        ok: false,
        fields,
        error: `(${key}) value runs ${value.length} characters — the maximum is ${def.max}.`,
        heuristicSplits: 0,
      }
    }
    const field = buildField(def, key, value)
    if (typeof field === 'string') return { ok: false, fields, error: field, heuristicSplits: 0 }
    fields.push(field)
    i = nextOpen === -1 ? s.length : nextOpen
  }
  return { ok: true, fields, heuristicSplits: 0 }
}

// ------------------------------------------------------------- bulk mode ----

interface BulkRow {
  line: number
  digits: string
  verdict: 'valid' | 'invalid' | 'error'
  detail: string
  prefix?: { prefix: string; label: string }
}

function analyzeBulk(text: string): { rows: BulkRow[]; overflow: number } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '')
  const overflow = Math.max(0, lines.length - BULK_CAP)
  return {
    rows: lines.slice(0, BULK_CAP).map((line, idx) => {
      const cleaned = line.replace(/[\s-]/g, '')
      const badAt = [...cleaned].findIndex((c) => !/\d/.test(c))
      if (badAt >= 0) {
        return { line: idx + 1, digits: cleaned, verdict: 'error' as const, detail: `"${cleaned[badAt]}" is not a digit (position ${badAt + 1})` }
      }
      const family = gtinFamily(cleaned.length, cleaned)
      if (!family) {
        return { line: idx + 1, digits: cleaned, verdict: 'error' as const, detail: `${cleaned.length} digits — not 8, 12, 13 or 14` }
      }
      const expected = gtinCheckDigit(cleaned.slice(0, -1))
      const typed = Number(cleaned[cleaned.length - 1])
      if (typed !== expected) {
        return { line: idx + 1, digits: cleaned, verdict: 'invalid' as const, detail: `${family} — position ${cleaned.length} must be ${expected}` }
      }
      return { line: idx + 1, digits: cleaned, verdict: 'valid' as const, detail: family, prefix: gtinPrefix(cleaned) ?? undefined }
    }),
    overflow,
  }
}

// --------------------------------------------------------------- settings ---

type Mode = 'check' | 'gs1' | 'bulk'

interface GtinCheckSettings {
  mode: Mode
  showSteps: boolean
  showPrefix: boolean
}

const DEFAULTS: GtinCheckSettings = {
  mode: 'check',
  showSteps: true,
  showPrefix: true,
}

interface GtinDraft {
  check: string
  gs1: string
  bulk: string
}

// The 14-digit GTIN in the sample is completed in code — the check digit is
// computed, never hard-coded, so the sample is genuinely valid.
const SAMPLE_CHECK = '5901234123457'
const SAMPLE_GS1 = `01${'0950600135753'}${gtinCheckDigit('0950600135753')}|10ABC123|17261231`

const MODES: Array<{ id: Mode; label: string }> = [
  { id: 'check', label: 'Check digits' },
  { id: 'gs1', label: 'GS1 string' },
  { id: 'bulk', label: 'Bulk list' },
]

// ---------------------------------------------------------------- component --

export function GtinCheckTool() {
  // Settings memory (sow-gtin-check-settings-v1): the mode tab and the two
  // display toggles. The typed GTINs persist as a draft (sow-gtin-check-
  // draft-v1) — they are product numbers, not secrets.
  const [settings, set] = useToolSettings<GtinCheckSettings>('gtin-check', DEFAULTS)
  const [draft, setDraft] = useDraft<GtinDraft>(DRAFT_KEY, { check: '', gs1: '', bulk: '' })

  const check = useMemo(() => analyzeGtin(draft.check), [draft.check])
  const gs1 = useMemo(() => decodeGs1(draft.gs1), [draft.gs1])
  const bulk = useMemo(() => analyzeBulk(draft.bulk), [draft.bulk])

  const { steps, sum } = useMemo(() => {
    // Steps are meaningful only for a full-length, digit-clean GTIN.
    const cleaned = check.cleaned
    if ((check.kind === 'valid' || check.kind === 'invalid') && /^\d+$/.test(cleaned)) {
      const r = gtinSteps(cleaned.slice(0, -1))
      return { steps: r.steps, sum: r.sum }
    }
    return { steps: [], sum: 0 }
  }, [check])

  function loadSample() {
    setDraft({ check: SAMPLE_CHECK, gs1: SAMPLE_GS1, bulk: '' })
  }

  return (
    <div className="space-y-4">
      {/* mode picker + sample */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="GTIN mode">
          <h2 className="text-sm font-semibold">Mode</h2>
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              data-testid={`gtin-check-mode-${m.id}`}
              aria-pressed={settings.mode === m.id}
              onClick={() => set({ mode: m.id })}
              className={cn(
                'min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors',
                settings.mode === m.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {m.label}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="gtin-check-sample" onClick={loadSample}>
              Try a sample
            </Button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="flex items-center gap-2">
            <Switch
              id="gtin-check-show-steps"
              data-testid="gtin-check-show-steps"
              checked={settings.showSteps}
              onCheckedChange={(v) => set({ showSteps: v })}
              aria-label="Show the mod-10 algorithm stepwise"
            />
            <Label htmlFor="gtin-check-show-steps" className="text-sm font-normal">
              Show mod-10 steps
            </Label>
          </span>
          <span className="flex items-center gap-2">
            <Switch
              id="gtin-check-prefix-table"
              data-testid="gtin-check-prefix-table"
              checked={settings.showPrefix}
              onCheckedChange={(v) => set({ showPrefix: v })}
              aria-label="Show GS1 prefix information"
            />
            <Label htmlFor="gtin-check-prefix-table" className="text-sm font-normal">
              Show GS1 prefix info
            </Label>
          </span>
        </div>
      </div>

      {/* check digits mode */}
      {settings.mode === 'check' && (
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="mb-1.5 flex items-center gap-1">
              <Label htmlFor="gtin-check-input">GTIN — 8, 12, 13 or 14 digits</Label>
              <PasteButton target="the GTIN input" onPaste={(t) => setDraft((d) => ({ ...d, check: t }))} />
            </div>
            <Input
              id="gtin-check-input"
              data-testid="gtin-check-input"
              value={draft.check}
              onChange={(e) => setDraft((d) => ({ ...d, check: e.target.value }))}
              placeholder="5901234123457"
              className="font-mono text-lg tracking-wider"
              aria-label="GTIN digits to check"
              inputMode="numeric"
            />
            <p className="mt-2 text-xs text-muted-foreground">Spaces and dashes are stripped; any other non-digit is named, not silently dropped.</p>
          </div>

          <div
            data-testid="gtin-check-verdict"
            role="status"
            aria-live="polite"
            className={cn(
              'rounded-xl border p-4',
              check.kind === 'valid' && 'border-primary/40 bg-primary/5',
              check.kind === 'invalid' && 'border-destructive/40 bg-destructive/10',
              (check.kind === 'empty' || check.kind === 'chars' || check.kind === 'length') && 'border bg-card',
            )}
          >
            {check.kind === 'empty' ? (
              <p className="text-sm text-muted-foreground">{check.message}</p>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  {check.kind === 'valid' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
                      <Check className="size-3.5" aria-hidden="true" /> VALID
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive px-2.5 py-0.5 text-xs font-semibold text-white">
                      <X className="size-3.5" aria-hidden="true" /> INVALID
                    </span>
                  )}
                  {check.family && <span className="text-xs text-muted-foreground">{check.family}</span>}
                </div>
                <p className="mt-2 text-sm">{check.message}</p>
                {check.prefix && settings.showPrefix && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Prefix {check.prefix.prefix} — {check.prefix.label} (published GS1 prefix ranges, abridged).
                  </p>
                )}
              </>
            )}
          </div>

          {settings.showSteps && steps.length > 0 && (
            <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="gtin-check-steps">
              <h3 className="text-sm font-semibold">Mod-10 algorithm, stepwise</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Digits are weighted from the right with alternating 3 and 1; the check digit is (10 − sum mod 10) mod 10.
              </p>
              <div className="mt-3 max-h-96 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Position</TableHead>
                      <TableHead>Digit</TableHead>
                      <TableHead>Weight</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Running sum</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {steps.map((s) => (
                      <TableRow key={s.pos}>
                        <TableCell className="tabular-nums">{s.pos}</TableCell>
                        <TableCell className="font-mono tabular-nums">{s.digit}</TableCell>
                        <TableCell className="tabular-nums">{s.weight}</TableCell>
                        <TableCell className="tabular-nums">{s.product}</TableCell>
                        <TableCell className="tabular-nums">{s.running}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell colSpan={4} className="text-right text-xs text-muted-foreground">
                        sum {sum} → (10 − {sum} mod 10) mod 10 =
                      </TableCell>
                      <TableCell className="font-mono font-semibold tabular-nums">{(10 - (sum % 10)) % 10}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {settings.showPrefix && (
            <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="gtin-check-prefix">
              <h3 className="text-sm font-semibold">Published GS1 prefix ranges, abridged</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                The first three digits of the 13-digit part name the GS1 member organization that issued the number. A
                prefix says where the number was registered — never where the item was made.
              </p>
              <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Prefix range</TableHead>
                      <TableHead>Member organization</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {PREFIX_RANGES.map(([lo, hi, label]) => (
                      <TableRow key={`${lo}-${hi}`}>
                        <TableCell className="font-mono tabular-nums">
                          {String(lo).padStart(3, '0')}–{String(hi).padStart(3, '0')}
                        </TableCell>
                        <TableCell>{label}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                EAN-8 prefixes live in a separate registry and are not listed here; 020–029, 040–049 and 02-instore
                ranges are restricted uses, also omitted from this abridged table.
              </p>
            </div>
          )}
        </div>
      )}

      {/* GS1 string mode */}
      {settings.mode === 'gs1' && (
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="mb-1.5 flex items-center gap-1">
              <Label htmlFor="gtin-check-gs1-input">GS1 element string</Label>
              <PasteButton target="the GS1 element string" onPaste={(t) => setDraft((d) => ({ ...d, gs1: t }))} />
            </div>
            <Textarea
              id="gtin-check-gs1-input"
              data-testid="gtin-check-gs1-input"
              value={draft.gs1}
              onChange={(e) => setDraft((d) => ({ ...d, gs1: e.target.value }))}
              placeholder="0109506001357538|10ABC123|17261231   or   (01)09506001357538(10)ABC123(17)261231"
              className="min-h-20 font-mono text-sm"
              aria-label="GS1 element string to decode"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Separate variable-length fields with | or a real GS character (ASCII 29). The parenthesized form
              (01)...(10)... is decoded exactly. Without separators, the standard AI-lookahead heuristic decides where a
              variable field ends.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="gtin-check-gs1-result" role="status" aria-live="polite">
            {!draft.gs1.trim() ? (
              <p className="text-sm text-muted-foreground">
                The decoded fields appear here — each application identifier named in words, dates decoded, decimal
                points inserted.
              </p>
            ) : !gs1.ok ? (
              <p className="flex items-start gap-2 text-sm text-destructive">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {gs1.error}
              </p>
            ) : (
              <div className="space-y-3">
                <ul className="space-y-2.5">
                  {gs1.fields.map((f, i) => (
                    <li key={i} className="rounded-lg border bg-background p-3">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold">({f.ai})</span>
                        <span className="text-sm font-medium">{f.name}</span>
                      </div>
                      <p className="mt-1.5 break-all font-mono text-sm">{f.display}</p>
                      {f.warning && (
                        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-destructive">
                          <TriangleAlert className="mt-0.5 size-3 shrink-0" aria-hidden="true" /> {f.warning}
                        </p>
                      )}
                      {f.heuristicSplit && (
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          This value ended where the AI-lookahead heuristic found the next application identifier — no
                          separator was typed. If the value itself contains digits that look like an AI, type | after
                          it to be exact.
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
                {gs1.heuristicSplits > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {gs1.heuristicSplits} field{gs1.heuristicSplits === 1 ? '' : 's'} were split by the AI-lookahead
                    heuristic (no separator present) — see the notes on each field.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* bulk list mode */}
      {settings.mode === 'bulk' && (
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="mb-1.5 flex items-center gap-1">
              <Label htmlFor="gtin-check-bulk-input">One GTIN per line — up to {BULK_CAP}</Label>
              <PasteButton target="the bulk list" onPaste={(t) => setDraft((d) => ({ ...d, bulk: t }))} />
            </div>
            <Textarea
              id="gtin-check-bulk-input"
              data-testid="gtin-check-bulk-input"
              value={draft.bulk}
              onChange={(e) => setDraft((d) => ({ ...d, bulk: e.target.value }))}
              placeholder={'5901234123457\n4006381333931\n00614141000019'}
              className="min-h-32 max-h-64 overflow-y-auto font-mono text-sm [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border"
              aria-label="Bulk list of GTINs, one per line"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              {bulk.rows.length} line{bulk.rows.length === 1 ? '' : 's'} checked
              {bulk.overflow > 0 ? ` — ${bulk.overflow} more past the ${BULK_CAP}-line cap were not checked` : ''}.
            </p>
          </div>

          {bulk.rows.length > 0 && (
            <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="gtin-check-bulk-table">
              <div className="max-h-96 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Line</TableHead>
                      <TableHead>GTIN</TableHead>
                      <TableHead>Family</TableHead>
                      <TableHead>Verdict</TableHead>
                      <TableHead>Prefix</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bulk.rows.map((r) => (
                      <TableRow key={r.line}>
                        <TableCell className="tabular-nums">{r.line}</TableCell>
                        <TableCell className="break-all font-mono text-xs">{r.digits}</TableCell>
                        <TableCell className="text-xs">
                          {r.verdict === 'error' ? '—' : gtinFamily(r.digits.length, r.digits)}
                        </TableCell>
                        <TableCell>
                          {r.verdict === 'valid' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                              <Check className="size-3" aria-hidden="true" /> valid
                            </span>
                          )}
                          {r.verdict === 'invalid' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2 py-0.5 text-xs font-medium text-destructive">
                              <X className="size-3" aria-hidden="true" /> invalid
                            </span>
                          )}
                          {r.verdict === 'error' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                              <TriangleAlert className="size-3" aria-hidden="true" /> not a GTIN
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {r.prefix ? `${r.prefix.prefix} — ${r.prefix.label}` : r.detail}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Invalid rows show the digit the position needed — the detail column carries the reason; valid rows carry
                the prefix country.
              </p>
            </div>
          )}
        </div>
      )}

      <PrivacyStrip detail="Every check runs in this tab — the mod-10 arithmetic and the GS1 string parser are hand-written JavaScript on this page, and nothing is sent to a lookup service. The mode and the two toggles persist in sow-gtin-check-settings-v1; the typed GTINs and strings autosave to this browser only (sow-gtin-check-draft-v1)." />
    </div>
  )
}
