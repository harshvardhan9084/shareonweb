'use client'

// Citation Generator — APA 7th, MLA 9th, Chicago 17th (author–date) and IEEE.
// The whole formatter is a pure function: buildCitation(style, type, fields)
// returns the reference list entry (with real italics) and the in-text form.
// Nothing leaves the page — no network code exists in this file — and the
// draft (style, source type, fields, bibliography list) autosaves to this
// browser's localStorage (key sow-citation-v1) so a reload keeps your work;
// Clear all wipes it and Load sample restores the sample entries.

import { useMemo, useState } from 'react'
import { Check, Copy, Download, Eraser, Info, ListPlus, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useDraft } from '@/hooks/use-draft'

// --------------------------------------------------------------------- types

type CiteStyle = 'apa' | 'mla' | 'chicago' | 'ieee'
type SourceType = 'website' | 'book' | 'journal' | 'news' | 'video'

interface CiteAuthor {
  first: string
  last: string
}

interface CiteFields {
  authors: CiteAuthor[]
  title: string
  container: string
  publisher: string
  city: string
  edition: string
  volume: string
  issue: string
  pages: string
  year: string
  month: string // '1'..'12' or ''
  day: string
  url: string
  doi: string
  accessed: string // yyyy-mm-dd, '' when unset
  timestamp: string // video position, e.g. '12:34'
}

interface CitePart {
  text: string
  italic: boolean
}

interface Citation {
  parts: CitePart[]
  full: string
  inText: string
}

interface BibEntry {
  id: number
  style: CiteStyle
  parts: CitePart[]
  full: string
}

// ------------------------------------------------------------------- tables

const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
// MLA and IEEE abbreviate months; APA and Chicago spell them out.
const MONTHS_SHORT = [
  'Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June',
  'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.',
]

const STYLE_LABELS: Record<CiteStyle, string> = {
  apa: 'APA 7th',
  mla: 'MLA 9th',
  chicago: 'Chicago 17th (author–date)',
  ieee: 'IEEE',
}

const LIST_LABELS: Record<CiteStyle, string> = {
  apa: 'References',
  mla: 'Works cited',
  chicago: 'References',
  ieee: 'References',
}

const TYPE_NOTES: Record<SourceType, string> = {
  website: 'A page on a site — the site name is the container.',
  book: 'A whole book — publisher, edition, and a city for Chicago and IEEE.',
  journal: 'An article inside a journal — volume, issue and pages.',
  news: 'A story in a newspaper or on a news site.',
  video: 'A YouTube video — the channel counts as the author.',
}

type SimpleFieldKey =
  | 'title' | 'container' | 'publisher' | 'city' | 'edition'
  | 'volume' | 'issue' | 'pages' | 'year' | 'month' | 'day'
  | 'url' | 'doi' | 'accessed' | 'timestamp'

interface FieldDef {
  key: SimpleFieldKey
  label: string
  wide?: boolean
}

// Which fields each source type shows, in display order.
const FIELD_SETS: Record<SourceType, FieldDef[]> = {
  website: [
    { key: 'title', label: 'Page title', wide: true },
    { key: 'container', label: 'Site name' },
    { key: 'publisher', label: 'Publisher (optional)' },
    { key: 'year', label: 'Year' },
    { key: 'month', label: 'Month published' },
    { key: 'day', label: 'Day' },
    { key: 'url', label: 'URL', wide: true },
    { key: 'accessed', label: 'Accessed on' },
  ],
  book: [
    { key: 'title', label: 'Book title', wide: true },
    { key: 'publisher', label: 'Publisher' },
    { key: 'city', label: 'Publication city (Chicago, IEEE)' },
    { key: 'edition', label: 'Edition (e.g. 2nd)' },
    { key: 'year', label: 'Year' },
    { key: 'doi', label: 'DOI (if it has one)', wide: true },
    { key: 'url', label: 'URL (e-book)', wide: true },
  ],
  journal: [
    { key: 'title', label: 'Article title', wide: true },
    { key: 'container', label: 'Journal name', wide: true },
    { key: 'volume', label: 'Volume' },
    { key: 'issue', label: 'Issue' },
    { key: 'pages', label: 'Pages (e.g. 123-130)' },
    { key: 'year', label: 'Year' },
    { key: 'month', label: 'Month (IEEE uses it)' },
    { key: 'doi', label: 'DOI', wide: true },
    { key: 'url', label: 'URL (if no DOI)', wide: true },
    { key: 'accessed', label: 'Accessed on' },
  ],
  news: [
    { key: 'title', label: 'Headline', wide: true },
    { key: 'container', label: 'Newspaper name' },
    { key: 'pages', label: 'Pages (optional)' },
    { key: 'year', label: 'Year' },
    { key: 'month', label: 'Month published' },
    { key: 'day', label: 'Day' },
    { key: 'url', label: 'URL', wide: true },
    { key: 'accessed', label: 'Accessed on' },
  ],
  video: [
    { key: 'title', label: 'Video title', wide: true },
    { key: 'container', label: 'Platform' },
    { key: 'timestamp', label: 'Timestamp (e.g. 12:34)' },
    { key: 'year', label: 'Year' },
    { key: 'month', label: 'Month published' },
    { key: 'day', label: 'Day' },
    { key: 'url', label: 'URL', wide: true },
    { key: 'accessed', label: 'Accessed on' },
  ],
}

// ------------------------------------------------------------- small helpers

function validAuthors(f: CiteFields): CiteAuthor[] {
  return f.authors.filter((a) => a.first.trim() || a.last.trim())
}

function initialsOf(first: string): string {
  return first
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => `${p.charAt(0).toUpperCase()}.`)
    .join(' ')
}

function plainName(a: CiteAuthor): string {
  return `${a.first.trim()} ${a.last.trim()}`.trim()
}

/** Last name, or the first name when only that was given (channels). */
function surnameOf(a: CiteAuthor): string {
  return a.last.trim() || a.first.trim()
}

function stripTrailingDots(s: string): string {
  return s.trim().replace(/\.+$/, '')
}

/** Append a closing period unless the text already ends with one ('et al.'). */
function withDot(s: string): string {
  return s.endsWith('.') ? s : `${s}.`
}

function enDash(pages: string): string {
  return pages.replace(/-/g, '–')
}

/** First page of a range — for in-text locators. */
function firstPage(pages: string): string {
  return pages.split(/[-–,]/)[0].trim()
}

/** 'pp. 45-67' for ranges, 'p. 45' for a single page. */
function pagesPrefix(pages: string): string {
  return /[-–,]/.test(pages) ? 'pp.' : 'p.'
}

/** Normalises user edition text: '2nd' → '2nd ed.'; leaves '2nd ed.' alone. */
function withEdition(ed: string): string {
  const t = ed.trim()
  return /\s*(?:ed\.?|edition)$/i.test(t) ? t : `${t} ed.`
}

function todayISO(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function emptyFields(): CiteFields {
  return {
    authors: [{ first: '', last: '' }],
    title: '',
    container: '',
    publisher: '',
    city: '',
    edition: '',
    volume: '',
    issue: '',
    pages: '',
    year: '',
    month: '',
    day: '',
    url: '',
    doi: '',
    accessed: todayISO(),
    timestamp: '',
  }
}

// -------------------------------------------------------------------- draft

/** The tool's whole authored state — style, source type, the working form
 *  and the bibliography list — persisted under one key. */
interface CitationDraft {
  style: CiteStyle
  type: SourceType
  fields: CiteFields
  entries: BibEntry[]
}

const DRAFT_KEY = 'sow-citation-v1'

// ------------------------------------------------------------------ builder

interface CiteBuilder {
  add(text: string, italic?: boolean): CiteBuilder
  /** Strip trailing spaces/commas from the tail — before appending a link. */
  cut(): CiteBuilder
  /** End the entry with a period, unless it already ends with one. */
  period(): CiteBuilder
  result(inText: string): Citation
}

function makeBuilder(): CiteBuilder {
  const parts: CitePart[] = []
  const tail = (): CitePart | undefined => parts[parts.length - 1]
  const b: CiteBuilder = {
    add(text, italic = false) {
      if (text) parts.push({ text, italic })
      return b
    },
    cut() {
      const l = tail()
      if (l) {
        l.text = l.text.replace(/[\s,]+$/, '')
        if (!l.text) parts.pop()
      }
      return b
    },
    period() {
      const l = tail()
      if (!l) return b
      if (l.text.endsWith('.')) return b
      b.cut()
      if (parts.length) parts.push({ text: '.', italic: false })
      return b
    },
    result(inText) {
      return { parts, full: parts.map((p) => p.text).join(''), inText }
    },
  }
  return b
}

// ------------------------------------------------------- author list styles

function apaAuthorList(authors: CiteAuthor[]): string {
  const fmt = (a: CiteAuthor): string => {
    const ini = initialsOf(a.first)
    const last = a.last.trim()
    return ini && last ? `${last}, ${ini}` : last || ini
  }
  if (authors.length > 20) {
    // APA 7 lists up to 20; 21+ keeps the first 19, an ellipsis, and the last.
    return `${authors.slice(0, 19).map(fmt).join(', ')}, … ${fmt(authors[authors.length - 1])}`
  }
  if (authors.length === 1) return fmt(authors[0])
  return `${authors.slice(0, -1).map(fmt).join(', ')}, & ${fmt(authors[authors.length - 1])}`
}

function mlaInverted(a: CiteAuthor): string {
  const last = a.last.trim()
  const first = a.first.trim()
  return last && first ? `${last}, ${first}` : last || first
}

function mlaAuthorList(authors: CiteAuthor[]): string {
  if (authors.length === 1) return mlaInverted(authors[0])
  if (authors.length === 2) return `${mlaInverted(authors[0])}, and ${plainName(authors[1])}`
  return `${mlaInverted(authors[0])}, et al.`
}

function chicagoAuthorList(authors: CiteAuthor[]): string {
  if (authors.length === 1) return mlaInverted(authors[0])
  if (authors.length === 2) return `${mlaInverted(authors[0])}, and ${plainName(authors[1])}`
  if (authors.length > 10) {
    const head = [mlaInverted(authors[0]), ...authors.slice(1, 7).map(plainName)].join(', ')
    return `${head}, et al.`
  }
  const rest = authors.slice(1, -1).map(plainName)
  return [mlaInverted(authors[0]), ...rest, plainName(authors[authors.length - 1])].join(', ')
}

function ieeeAuthorList(authors: CiteAuthor[]): string {
  const fmt = (a: CiteAuthor): string => {
    const ini = initialsOf(a.first)
    const last = a.last.trim()
    return ini && last ? `${ini} ${last}` : last || ini
  }
  if (authors.length > 6) return `${fmt(authors[0])} et al.`
  if (authors.length === 1) return fmt(authors[0])
  if (authors.length === 2) return `${fmt(authors[0])} and ${fmt(authors[1])}`
  return `${authors.slice(0, -1).map(fmt).join(', ')}, and ${fmt(authors[authors.length - 1])}`
}

// ------------------------------------------------------------- date helpers

function apaDateOf(f: CiteFields): string {
  const y = f.year.trim()
  if (!y) return 'n.d.'
  const m = f.month ? MONTHS_FULL[Number(f.month) - 1] : ''
  if (!m) return y
  return f.day.trim() ? `${y}, ${m} ${f.day.trim()}` : `${y}, ${m}`
}

function mlaDateOf(f: CiteFields): string {
  const y = f.year.trim()
  const m = f.month ? MONTHS_SHORT[Number(f.month) - 1] : ''
  const d = f.day.trim()
  if (m && d) return `${d} ${m} ${y}`.trim()
  if (m) return `${m} ${y}`.trim()
  return y
}

function chicagoMonthDayOf(f: CiteFields): string {
  const m = f.month ? MONTHS_FULL[Number(f.month) - 1] : ''
  const d = f.day.trim()
  if (m && d) return `${m} ${d}`
  return m
}

function ieeeDateOf(f: CiteFields): string {
  const y = f.year.trim()
  const m = f.month ? MONTHS_SHORT[Number(f.month) - 1] : ''
  const d = f.day.trim()
  if (m && d && y) return `${m} ${d}, ${y}`
  if (m && y) return `${m} ${y}`
  return y
}

/** APA never prints access dates; MLA, Chicago and IEEE do, in their own forms. */
function accessedSentence(f: CiteFields, style: 'mla' | 'chicago'): string | null {
  if (!f.accessed) return null
  const d = new Date(`${f.accessed}T00:00:00`)
  if (Number.isNaN(d.getTime())) return null
  if (style === 'mla') return `Accessed ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}.`
  return `Accessed ${MONTHS_FULL[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}.`
}

function ieeeAccessedDate(f: CiteFields): string | null {
  if (!f.accessed) return null
  const d = new Date(`${f.accessed}T00:00:00`)
  if (Number.isNaN(d.getTime())) return null
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}

// ------------------------------------------------------------- in-text forms

function apaInText(type: SourceType, f: CiteFields): string {
  const authors = validAuthors(f)
  const year = f.year.trim() || 'n.d.'
  const ts = type === 'video' && f.timestamp.trim() ? `, ${f.timestamp.trim()}` : ''
  if (authors.length === 1) return `(${surnameOf(authors[0])}, ${year}${ts})`
  if (authors.length === 2) return `(${surnameOf(authors[0])} & ${surnameOf(authors[1])}, ${year}${ts})`
  if (authors.length > 2) return `(${surnameOf(authors[0])} et al., ${year}${ts})`
  const t = stripTrailingDots(f.title)
  if (!t) return ''
  // No author: quoted title for works inside containers, plain for books.
  return type === 'book' ? `(${t}, ${year}${ts})` : `("${t}," ${year}${ts})`
}

function mlaInText(type: SourceType, f: CiteFields): string {
  const authors = validAuthors(f)
  const ts = type === 'video' && f.timestamp.trim() ? ` ${f.timestamp.trim()}` : ''
  const page = !ts && f.pages.trim() ? ` ${firstPage(f.pages)}` : ''
  const loc = ts || page
  if (authors.length === 1) return `(${surnameOf(authors[0])}${loc})`
  if (authors.length === 2) return `(${surnameOf(authors[0])} and ${surnameOf(authors[1])}${loc})`
  if (authors.length > 2) return `(${surnameOf(authors[0])} et al.${loc})`
  const t = stripTrailingDots(f.title)
  return t ? `("${t}"${loc})` : ''
}

function chicagoInText(type: SourceType, f: CiteFields): string {
  const authors = validAuthors(f)
  const year = f.year.trim()
  const ts = type === 'video' && f.timestamp.trim() ? `, ${f.timestamp.trim()}` : ''
  const page = !ts && f.pages.trim() ? `, ${firstPage(f.pages)}` : ''
  const loc = ts || page
  const yr = year ? ` ${year}` : ''
  if (authors.length === 1) return `(${surnameOf(authors[0])}${yr}${loc})`
  if (authors.length === 2) return `(${surnameOf(authors[0])} and ${surnameOf(authors[1])}${yr}${loc})`
  if (authors.length > 2) return `(${surnameOf(authors[0])} et al.${yr}${loc})`
  const t = stripTrailingDots(f.title)
  if (!t) return ''
  return type === 'book' ? `(${t}${yr}${loc})` : `("${t}"${yr}${loc})`
}

function ieeeInText(type: SourceType, f: CiteFields): string {
  const ts = type === 'video' && f.timestamp.trim() ? `, ${f.timestamp.trim()}` : ''
  return `[1${ts}]`
}

// ------------------------------------------------------------ style builders

function buildApa(type: SourceType, f: CiteFields): Citation {
  const authors = validAuthors(f)
  const title = stripTrailingDots(f.title)
  const container = stripTrailingDots(f.container)
  const publisher = stripTrailingDots(f.publisher)
  const doi = f.doi.trim()
  const url = f.url.trim()
  const link = doi ? `https://doi.org/${doi}` : url
  const dateChunk = `(${apaDateOf(f)}). `
  const b = makeBuilder()
  const inText = apaInText(type, f)

  // Author first; when there is no author the title moves to the front.
  if (authors.length) {
    b.add(`${apaAuthorList(authors)} `).add(dateChunk)
    if (title) {
      if (type === 'book') {
        b.add(title, true).add(f.edition.trim() ? ` (${withEdition(f.edition)}). ` : '. ')
      } else if (type === 'video') {
        b.add(title, true).add(' [Video]. ')
      } else {
        b.add(`${title}. `)
      }
    }
  } else if (title) {
    if (type === 'book') {
      b.add(title, true).add('. ').add(dateChunk)
    } else if (type === 'video') {
      b.add(title, true).add(' [Video]. ').add(dateChunk)
    } else {
      b.add(`${title}. `).add(dateChunk)
    }
  } else {
    b.add(dateChunk)
  }

  // Container slot.
  if (type === 'journal') {
    if (container) {
      b.add(container, true)
      const vol = f.volume.trim()
      const iss = f.issue.trim()
      const pages = f.pages.trim()
      if (vol) {
        b.add(', ').add(vol, true) // APA italicises the volume too
        if (iss) b.add(`(${iss})`)
        if (pages) b.add(`, ${enDash(pages)}`)
      } else if (pages) {
        b.add(`, ${enDash(pages)}`)
      }
      b.add('. ')
    }
    if (link) b.add(link)
  } else if (type === 'video') {
    if (container) b.add(`${container}. `)
    if (link) b.add(link)
  } else if (type === 'book') {
    if (publisher) b.add(publisher)
    if (link) {
      if (publisher) b.add('. ')
      b.add(link)
    }
  } else {
    // Website / news: the site or paper name is italic; publisher as fallback.
    const site = container || publisher
    if (site) b.add(site, true)
    if (link) {
      if (site) b.add('. ')
      b.add(link)
    }
  }
  return b.result(inText)
}

function buildMla(type: SourceType, f: CiteFields): Citation {
  const authors = validAuthors(f)
  const title = stripTrailingDots(f.title)
  const container = stripTrailingDots(f.container)
  const publisher = stripTrailingDots(f.publisher)
  const doi = f.doi.trim()
  const url = f.url.trim()
  const link = doi ? `https://doi.org/${doi}` : url
  const accessed = accessedSentence(f, 'mla')
  const dateStr = mlaDateOf(f)
  const b = makeBuilder()
  const inText = mlaInText(type, f)

  if (authors.length) b.add(`${withDot(mlaAuthorList(authors))} `)
  if (type === 'book') {
    if (title) b.add(title, true).add('. ')
    if (f.edition.trim()) b.add(`${withEdition(f.edition)}, `)
    if (publisher) b.add(`${publisher}, `)
    if (f.year.trim()) b.add(`${f.year.trim()}, `)
  } else {
    if (title) b.add(`"${title}." `)
    if (container) b.add(container, true).add(', ')
    if (type === 'journal') {
      const vol = f.volume.trim()
      const iss = f.issue.trim()
      const pages = f.pages.trim()
      // MLA 9 element order: volume, issue, year, pages.
      if (vol) b.add(`vol. ${vol}, `)
      if (iss) b.add(`no. ${iss}, `)
      if (dateStr) b.add(`${dateStr}, `)
      if (pages) b.add(`${pagesPrefix(pages)} ${pages}, `)
    } else if (dateStr) {
      b.add(`${dateStr}, `)
    }
  }

  // MLA prints no period after a DOI or URL; the comma already on the tail
  // introduces it, and an access date follows where the style wants one.
  const wantsAccessed = accessed && (type === 'website' || type === 'news' || type === 'video')
  if (link) {
    b.add(link)
    if (wantsAccessed && accessed) b.add('. ').add(accessed)
  } else if (wantsAccessed && accessed) {
    b.cut().add('. ').add(accessed)
  } else {
    b.period()
  }
  return b.result(inText)
}

function buildChicago(type: SourceType, f: CiteFields): Citation {
  const authors = validAuthors(f)
  const title = stripTrailingDots(f.title)
  const container = stripTrailingDots(f.container)
  const publisher = stripTrailingDots(f.publisher)
  const city = stripTrailingDots(f.city)
  const year = f.year.trim()
  const doi = f.doi.trim()
  const url = f.url.trim()
  const link = doi ? `https://doi.org/${doi}` : url
  const accessed = accessedSentence(f, 'chicago')
  const monthDay = chicagoMonthDayOf(f)
  const b = makeBuilder()
  const inText = chicagoInText(type, f)

  if (authors.length) b.add(`${withDot(chicagoAuthorList(authors))} `)
  if (year) b.add(`${year}. `)

  if (type === 'book') {
    if (title) b.add(title, true).add(f.edition.trim() ? `. ${withEdition(f.edition)} ` : '. ')
    if (publisher) b.add(city ? `${city}: ${publisher}` : publisher)
    if (link) b.add('. ').add(link).add('.')
    else b.period()
  } else if (type === 'journal') {
    if (title) b.add(`"${title}." `)
    if (container) {
      b.add(container, true)
      if (f.volume.trim()) b.add(` ${f.volume.trim()}`)
      if (f.issue.trim()) b.add(` (${f.issue.trim()})`)
      if (f.pages.trim()) b.add(`: ${enDash(f.pages.trim())}`)
      b.add('. ')
    }
    // Access dates go before the URL in Chicago, and only when no DOI stands in.
    if (accessed && !doi) b.add(`${accessed} `)
    if (link) b.add(link).add('.')
    else b.period()
  } else {
    // Website / news / video. Newspapers are italic; site names stay roman.
    if (title) b.add(`"${title}." `)
    if (container) b.add(container, type === 'news')
    if (container && monthDay) b.add(`, ${monthDay}. `)
    else if (container) b.add('. ')
    else if (monthDay) b.add(`${monthDay}. `)
    // Chicago wants an access date mainly when the source carries no date.
    if (accessed && !monthDay) b.add(`${accessed} `)
    if (link) b.add(link).add('.')
    else b.period()
  }
  return b.result(inText)
}

function buildIeee(type: SourceType, f: CiteFields): Citation {
  const authors = validAuthors(f)
  const title = stripTrailingDots(f.title)
  const container = stripTrailingDots(f.container)
  const publisher = stripTrailingDots(f.publisher)
  const city = stripTrailingDots(f.city)
  const vol = f.volume.trim()
  const iss = f.issue.trim()
  const pages = f.pages.trim()
  const doi = f.doi.trim()
  const url = f.url.trim()
  const dateStr = ieeeDateOf(f)
  const accDate = ieeeAccessedDate(f)
  const b = makeBuilder()
  const inText = ieeeInText(type, f)

  if (type === 'book') {
    if (authors.length) b.add(`${ieeeAuthorList(authors)}, `)
    if (title) b.add(title, true).add(', ')
    if (f.edition.trim()) b.add(`${withEdition(f.edition)}. `)
    if (publisher) {
      if (city) b.add(`${city}: `)
      b.add(`${publisher}, `)
    }
    if (f.year.trim()) b.add(`${f.year.trim()}.`)
    if (doi) b.add(` doi: ${doi}.`)
    else if (url) b.add(' [Online]. Available: ').add(url)
  } else if (type === 'journal') {
    if (authors.length) b.add(`${ieeeAuthorList(authors)}, `)
    if (title) b.add(`"${title}," `)
    if (container) b.add(container, true)
    if (vol) b.add(`, vol. ${vol}`)
    if (iss) b.add(`, no. ${iss}`)
    if (pages) b.add(`, ${pagesPrefix(pages)} ${enDash(pages)}`)
    if (dateStr) b.add(`, ${dateStr}`)
    if (doi) b.add(`, doi: ${doi}.`)
    else {
      if (container || dateStr) b.add('. ')
      else b.cut()
      if (url) b.add('[Online]. Available: ').add(url)
    }
  } else {
    // Website / news / video.
    if (authors.length) b.add(`${ieeeAuthorList(authors)}, `)
    if (title) b.add(`"${title}," `)
    if (container) b.add(container)
    if (dateStr) b.add(`, ${dateStr}. `)
    else if (container) b.add('. ')
    if (url) {
      b.add(type === 'video' ? '[Online video]. Available: ' : '[Online]. Available: ').add(url)
      if (accDate) b.add(` [Accessed: ${accDate}].`)
    } else {
      b.period()
    }
  }
  return b.result(inText)
}

/**
 * The one entry point: style + source type + fields → formatted citation.
 * `parts` carries the italic runs, `full` is the plain-text form, `inText`
 * is the parenthetical / bracketed citation used in running prose.
 */
function buildCitation(style: CiteStyle, type: SourceType, fields: CiteFields): Citation {
  switch (style) {
    case 'apa':
      return buildApa(type, fields)
    case 'mla':
      return buildMla(type, fields)
    case 'chicago':
      return buildChicago(type, fields)
    case 'ieee':
      return buildIeee(type, fields)
  }
}

// ------------------------------------------------------------------- samples

const SAMPLE_WEBSITE_FIELDS: CiteFields = {
  authors: [{ first: 'Aisha', last: 'Sharma' }],
  title: 'The quiet rise of local-first software',
  container: 'The Daily Byte',
  publisher: '',
  city: '',
  edition: '',
  volume: '',
  issue: '',
  pages: '',
  year: '2025',
  month: '10',
  day: '14',
  url: 'https://example.com/local-first-software',
  doi: '',
  accessed: '2026-01-05',
  timestamp: '',
}

const SAMPLE_BOOK_FIELDS: CiteFields = {
  authors: [{ first: 'Kavya', last: 'Rao' }],
  title: 'Patterns in Offline-First Web Apps',
  container: '',
  publisher: 'Riverbend Press',
  city: 'Portland',
  edition: '2nd',
  volume: '',
  issue: '',
  pages: '',
  year: '2023',
  month: '',
  day: '',
  url: '',
  doi: '10.1234/offline-first.2023',
  accessed: '',
  timestamp: '',
}

function sampleEntry(id: number, type: SourceType, fields: CiteFields): BibEntry {
  const built = buildCitation('apa', type, fields)
  return { id, style: 'apa', parts: built.parts, full: built.full }
}

/** First-visit prefill: the working form carries a real website source and
 *  the list already shows two formatted APA entries. */
const DEFAULT_CITATION_DRAFT: CitationDraft = {
  style: 'apa',
  type: 'website',
  fields: SAMPLE_WEBSITE_FIELDS,
  entries: [
    sampleEntry(1, 'website', SAMPLE_WEBSITE_FIELDS),
    sampleEntry(2, 'book', SAMPLE_BOOK_FIELDS),
  ],
}

const emptyDraft = (): CitationDraft => ({
  style: 'apa',
  type: 'website',
  fields: emptyFields(),
  entries: [],
})

/** Gentle, style-aware nudges — not blockers. */
function validationHints(style: CiteStyle, type: SourceType, f: CiteFields): string[] {
  const hints: string[] = []
  const hasAuthors = validAuthors(f).length > 0
  const title = f.title.trim()
  const container = f.container.trim()

  if (!hasAuthors && !title) {
    return ['Start with an author or a title — every style needs at least one of them.']
  }
  if (!title) hints.push('No title given — the citation will be hard to match to a source.')
  if ((type === 'website' || type === 'news') && !container) {
    if (style === 'mla') {
      hints.push('MLA needs the container — add the site or newspaper name when citing a page from it.')
    } else {
      hints.push('No site or paper name — the citation will end after the title.')
    }
  }
  if (type === 'journal' && !container) {
    hints.push('The journal name is the container — without it the citation cannot be resolved.')
  }
  if (type === 'journal' && !f.volume.trim() && style !== 'mla') {
    hints.push('No volume — most journal citations carry one.')
  }
  if (!f.year.trim() && style === 'apa') {
    hints.push('No year — APA prints (n.d.) in its place.')
  } else if (!f.year.trim()) {
    hints.push('No year — the date will be left out of the citation.')
  }
  if (!f.doi.trim() && !f.url.trim() && (type === 'website' || type === 'news' || type === 'video')) {
    hints.push('No URL — add one so readers can actually reach this source.')
  }
  if (type === 'journal' && !f.doi.trim() && style === 'apa') {
    hints.push('APA prefers a DOI for journal articles when one exists.')
  }
  return hints.slice(0, 3)
}

// -------------------------------------------------------------------- pieces

function CiteText({ parts }: { parts: CitePart[] }) {
  return (
    <>
      {parts.map((p, i) => (p.italic ? <em key={i}>{p.text}</em> : <span key={i}>{p.text}</span>))}
    </>
  )
}

function CopyButton({ text, label, disabled }: { text: string; label: string; disabled?: boolean }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={disabled || !text}
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1600)
        })
      }}
    >
      {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      {copied ? 'Copied' : label}
    </Button>
  )
}

// ------------------------------------------------------------------ the tool

export function CitationTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<CitationDraft>(DRAFT_KEY, DEFAULT_CITATION_DRAFT)
  const { style, type, fields, entries } = draft
  const [copiedCite, setCopiedCite] = useState(false)

  const citation = useMemo(() => buildCitation(style, type, fields), [style, type, fields])
  const hints = useMemo(() => validationHints(style, type, fields), [style, type, fields])

  function setField<K extends keyof CiteFields>(key: K, value: CiteFields[K]) {
    setDraft((prev) => ({ ...prev, fields: { ...prev.fields, [key]: value } }))
  }

  function updateAuthor(index: number, patch: Partial<CiteAuthor>) {
    setDraft((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        authors: prev.fields.authors.map((a, i) => (i === index ? { ...a, ...patch } : a)),
      },
    }))
  }

  function addAuthor() {
    setDraft((prev) => ({ ...prev, fields: { ...prev.fields, authors: [...prev.fields.authors, { first: '', last: '' }] } }))
  }

  function removeAuthor(index: number) {
    setDraft((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        authors: prev.fields.authors.length > 1
          ? prev.fields.authors.filter((_, i) => i !== index)
          : prev.fields.authors,
      },
    }))
  }

  function changeType(next: SourceType) {
    // Switching to video seeds the container with YouTube when it is empty.
    setDraft((prev) => ({
      ...prev,
      type: next,
      fields: next === 'video' && !prev.fields.container.trim()
        ? { ...prev.fields, container: 'YouTube' }
        : prev.fields,
    }))
  }

  function copyCitation() {
    void navigator.clipboard?.writeText(citation.full).then(() => {
      setCopiedCite(true)
      setTimeout(() => setCopiedCite(false), 1600)
    })
  }

  function addToList() {
    if (!citation.full) return
    setDraft((prev) => ({
      ...prev,
      entries: [
        ...prev.entries,
        {
          id: Math.max(0, ...prev.entries.map((e) => e.id)) + 1,
          style,
          parts: citation.parts,
          full: citation.full,
        },
      ],
    }))
  }

  // IEEE keeps citation order (it is a numbered style); the rest sort alphabetically.
  const ordered = useMemo(() => {
    if (entries.every((e) => e.style === 'ieee')) return entries
    return [...entries].sort((a, b) => a.full.localeCompare(b.full))
  }, [entries])

  const allText = useMemo(
    () => ordered.map((e, i) => (e.style === 'ieee' ? `[${i + 1}] ${e.full}` : e.full)).join('\n\n'),
    [ordered],
  )

  function downloadAll() {
    if (!allText) return
    downloadBlob(new Blob([allText], { type: 'text/plain;charset=utf-8' }), 'bibliography.txt')
  }

  return (
    <div>
      {/* draft controls: restore the sample, or wipe everything */}
      <div className="mb-3 flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={resetDraft}
          aria-label="Restore the sample citation and bibliography"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" /> Load sample
        </Button>
        <TwoStepClear
          question="Erase the whole bibliography?"
          onErase={() => setDraft(emptyDraft())}
          testId="citation-clear"
          trigger={
            <>
              <Eraser className="size-3.5" aria-hidden="true" /> Clear all
            </>
          }
        />
      </div>

      {/* style switch */}
      <Tabs value={style} onValueChange={(v) => setDraft((prev) => ({ ...prev, style: v as CiteStyle }))}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="apa">APA 7th</TabsTrigger>
          <TabsTrigger value="mla">MLA 9th</TabsTrigger>
          <TabsTrigger value="chicago">Chicago 17</TabsTrigger>
          <TabsTrigger value="ieee">IEEE</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* working area */}
      <div className="mt-4 rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="sm:w-56">
            <Label htmlFor="cite-type" className="text-xs text-muted-foreground">Source type</Label>
            <Select value={type} onValueChange={(v) => changeType(v as SourceType)}>
              <SelectTrigger id="cite-type" className="mt-1.5 h-13 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="website">Website</SelectItem>
                <SelectItem value="book">Book</SelectItem>
                <SelectItem value="journal">Journal article</SelectItem>
                <SelectItem value="news">News article</SelectItem>
                <SelectItem value="video">Video (YouTube)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground sm:flex-1 sm:pb-2 sm:pt-7">{TYPE_NOTES[type]}</p>
        </div>

        {/* authors */}
        <div className="mt-5">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-muted-foreground">{type === 'video' ? 'Channel or author' : 'Authors'}</Label>
            <Button type="button" size="sm" variant="ghost" onClick={addAuthor}>
              <Plus className="size-3.5" aria-hidden="true" /> Add author
            </Button>
          </div>
          {fields.authors.map((a, i) => (
            <div key={i} className="mt-1.5 flex gap-2">
              <Input
                aria-label={`Author ${i + 1}, first name`}
                value={a.first}
                onChange={(e) => updateAuthor(i, { first: e.target.value })}
                placeholder={type === 'video' ? 'Channel name or first name' : 'First name'}
                className="h-9 min-w-0 flex-1"
                autoComplete="off"
              />
              <Input
                aria-label={`Author ${i + 1}, last name`}
                value={a.last}
                onChange={(e) => updateAuthor(i, { last: e.target.value })}
                placeholder="Last name"
                className="h-9 min-w-0 flex-1"
                autoComplete="off"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0"
                aria-label={`Remove author ${i + 1}`}
                disabled={fields.authors.length === 1}
                onClick={() => removeAuthor(i)}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          ))}
          <p className="mt-1.5 text-xs text-muted-foreground">
            Typed as given — each style inverts, abbreviates and joins them its own way.
          </p>
        </div>

        {/* per-type fields */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          {FIELD_SETS[type].map((fd) => (
            <div key={fd.key} className={fd.wide ? 'col-span-2' : ''}>
              <Label htmlFor={`cite-${fd.key}`} className="text-xs text-muted-foreground">{fd.label}</Label>
              {fd.key === 'month' ? (
                <Select value={fields.month || undefined} onValueChange={(v) => setField('month', v)}>
                  <SelectTrigger id="cite-month" className="mt-1.5 h-9 w-full">
                    <SelectValue placeholder="Month" />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS_FULL.map((m, i) => (
                      <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id={`cite-${fd.key}`}
                  type={fd.key === 'accessed' ? 'date' : 'text'}
                  value={fields[fd.key]}
                  onChange={(e) => setField(fd.key, e.target.value)}
                  className="mt-1.5 h-9 w-full"
                  autoComplete="off"
                  spellCheck={fd.key === 'url' || fd.key === 'doi' ? false : undefined}
                  inputMode={fd.key === 'year' || fd.key === 'day' ? 'numeric' : undefined}
                  placeholder={fd.key === 'timestamp' ? '12:34' : undefined}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* gentle hints */}
      {hints.length > 0 && (
        <div className="mt-4 space-y-1.5 rounded-lg border bg-muted/30 px-3 py-2.5" aria-live="polite">
          {hints.map((h) => (
            <p key={h} className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" /> {h}
            </p>
          ))}
        </div>
      )}

      {/* formatted citation */}
      <section aria-label="Formatted citation" className="mt-4 rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{STYLE_LABELS[style]} citation</h2>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" disabled={!citation.full} onClick={copyCitation}>
              {copiedCite ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              {copiedCite ? 'Copied' : 'Copy'}
            </Button>
            <Button type="button" size="sm" disabled={!citation.full} onClick={addToList}>
              <ListPlus className="size-3.5" aria-hidden="true" /> Add to list
            </Button>
          </div>
        </div>
        {citation.full ? (
          <>
            <p className="mt-3 text-sm leading-relaxed">
              <CiteText parts={citation.parts} />
            </p>
            <div className="mt-3 flex items-baseline gap-2 border-t pt-3">
              <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">In text</span>
              <code className="min-w-0 break-words font-mono text-xs">{citation.inText || '—'}</code>
            </div>
            {style === 'ieee' && (
              <p className="mt-2 text-xs text-muted-foreground">
                IEEE numbers sources by list position — the list below assigns the real numbers.
              </p>
            )}
          </>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Fill in an author or a title — the citation builds itself here, italics included.
          </p>
        )}
      </section>

      {/* bibliography list */}
      <section aria-label="Bibliography" className="mt-4 rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">
            {LIST_LABELS[style]} <span className="font-normal text-muted-foreground">({ordered.length})</span>
          </h2>
          {ordered.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <CopyButton text={allText} label="Copy all" />
              <Button type="button" size="sm" variant="outline" onClick={downloadAll}>
                <Download className="size-3.5" aria-hidden="true" /> .txt
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setDraft((prev) => ({ ...prev, entries: [] }))}
              >
                Clear
              </Button>
            </div>
          )}
        </div>
        {ordered.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Nothing added yet — build a citation above and press Add to list. Entries autosave in this browser and
            survive a reload
            {style === 'ieee' ? ' and keep citation order.' : ' and sort themselves alphabetically.'}
          </p>
        ) : (
          <ol className="mt-3 max-h-96 space-y-3 overflow-y-auto pr-1">
            {ordered.map((e, i) => (
              <li key={e.id} className="flex gap-2 text-sm leading-relaxed">
                {e.style === 'ieee' && (
                  <span className="shrink-0 pt-0.5 font-mono text-xs tabular-nums text-muted-foreground">[{i + 1}]</span>
                )}
                <p className="min-w-0">
                  <CiteText parts={e.parts} />
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <PrivacyStrip detail="The formatter is pure local code — nothing is sent anywhere. Your draft (source fields and the bibliography list) autosaves to this browser's localStorage (key sow-citation-v1): it survives a reload, stays on this device, and Clear all wipes it; Load sample restores the two sample entries. The .txt download is generated in this tab too." />
    </div>
  )
}
