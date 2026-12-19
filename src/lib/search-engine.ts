// TF-IDF cosine search over the tool catalog (R29, owner directive: a real
// similarity engine, not substring counting).
//
// Why: the old substring scorers could not rank "make my picture smaller"
// above tools that merely contain the letters "picture", and they could never
// bridge the gap between what people type (intentions) and what the docs say
// (product words). This module builds one TF-IDF vector per tool — name,
// tagline, description, intents, features, variants and category, each field
// boosted by repeating its tokens into a shared bag — and one per query, then
// ranks by cosine similarity with a modest exact-name and exact-phrase bonus.
//
// CYCLE SAFETY: the registry imports rankApps back from this file (its
// searchApps wrapper), so the two modules form a genuine import cycle. The
// index is therefore built LAZILY on the first query — never at module
// evaluation — and registry data is only read inside ensureIndex(), by which
// point the registry module has fully evaluated under every load order.
//
// Pure TypeScript, no 'use client': importable from server routes and client
// components alike. Deterministic — no randomness, no clock.

import { APPS, getCategory, type AppDef } from '@/lib/registry'

export interface SearchHit {
  app: AppDef
  score: number
}

/**
 * Function words only. Domain words (file, pdf, photo, code, ...) are the
 * actual search vocabulary and must never land in this list — dropping them
 * would make queries like "compress a file" weaker, not cleaner.
 */
const STOPWORDS = new Set([
  'a', 'an', 'the', 'to', 'for', 'of', 'in', 'on', 'my', 'me', 'i', 'is',
  'are', 'with', 'and', 'or', 'how', 'do', 'can', 'from', 'into', 'without',
  'upload', 'uploads', 'online', 'free', 'tool', 'tools', 'best', 'need',
  'want',
])

/**
 * Query-side synonym expansion — the point of this engine. A visitor types
 * the real-life word ("picture", "movie", "song"); the docs use the product
 * word ("image", "video", "audio"). Synonyms are added to the QUERY vector
 * at half weight, so an exact doc match on the typed word still outranks a
 * synonym-only match. Keys are plain (singular) tokens; values are stemmed
 * before entering the vector, matching document tokenization.
 */
const SYNONYMS: Record<string, readonly string[]> = {
  photo: ['image', 'picture', 'jpg', 'png', 'compress'],
  image: ['photo', 'picture', 'png', 'jpg', 'webp'],
  picture: ['image', 'photo', 'png', 'jpg', 'webp'],
  movie: ['video', 'clip', 'film'],
  video: ['movie', 'clip', 'mp4'],
  song: ['audio', 'music', 'mp3'],
  audio: ['sound', 'music', 'mp3', 'wav'],
  voice: ['audio', 'speech', 'microphone'],
  mic: ['microphone', 'audio'],
  screen: ['display', 'monitor', 'record'],
  record: ['recorder', 'capture'],
  scan: ['ocr', 'scanner'],
  ocr: ['scan', 'text', 'recognition'],
  pdf: ['document', 'page'],
  zip: ['compress', 'archive', 'unzip', 'extract'],
  compress: ['resize', 'shrink', 'zip'],
  resize: ['scale', 'dimensions', 'size'],
  crop: ['trim', 'cut'],
  cut: ['trim', 'crop', 'split'],
  merge: ['join', 'combine'],
  join: ['merge', 'combine'],
  meeting: ['call', 'room', 'conference'],
  call: ['meeting', 'talk', 'video'],
  talk: ['call', 'chat'],
  chat: ['message', 'talk'],
  draw: ['whiteboard', 'canvas', 'sketch'],
  sketch: ['draw', 'canvas'],
  whiteboard: ['canvas', 'draw'],
  poll: ['vote', 'survey'],
  vote: ['poll'],
  password: ['generator', 'random'],
  encrypt: ['encryption', 'cipher', 'aes'],
  hash: ['checksum', 'sha', 'md5'],
  convert: ['converter', 'transform'],
  converter: ['convert'],
  translate: ['translation', 'language'],
  subtitle: ['caption', 'srt'],
  caption: ['subtitle'],
  webcam: ['camera'],
  camera: ['webcam'],
  unit: ['measurement', 'converter'],
  currency: ['money'],
  color: ['colour', 'palette'],
  palette: ['color'],
  qr: ['qrcode', 'barcode'],
  barcode: ['qr', 'scan'],
  json: ['format', 'validate'],
  csv: ['spreadsheet', 'xlsx'],
  spreadsheet: ['csv', 'excel', 'xlsx'],
  excel: ['xlsx', 'spreadsheet', 'workbook'],
  word: ['docx', 'document'],
  docx: ['word', 'document'],
  send: ['transfer', 'share'],
  transfer: ['send', 'share'],
  share: ['send', 'transfer'],
  website: ['web', 'url'],
  screenshot: ['capture', 'screen'],
  timer: ['stopwatch', 'countdown'],
  calculator: ['math', 'calculate'],
}

/** Light suffix stripping, applied identically to documents and queries so
 *  the stems always meet: photos→photo, videos→video, boxes→box. Words of
 *  three characters or fewer are left alone (was→was, not wa). */
function stem(token: string): string {
  if (token.length <= 3) return token
  if (token.endsWith('es')) return token.slice(0, -2)
  if (token.endsWith('s')) return token.slice(0, -1)
  return token
}

/** Lowercase, split on anything that is not a letter, digit or '+', drop
 *  one-character fragments and stopwords, stem the rest. */
function tokenize(text: string): string[] {
  const out: string[] = []
  for (const raw of text.toLowerCase().split(/[^a-z0-9+]+/)) {
    if (raw.length < 2 || STOPWORDS.has(raw)) continue
    out.push(stem(raw))
  }
  return out
}

interface IndexedDoc {
  app: AppDef
  /** TF-IDF weights, L2-normalized once at build time. */
  weights: Map<string, number>
  /** Raw name + tagline + intents text, for the exact-phrase bonus. */
  haystack: string
  nameLower: string
}

interface SearchIndex {
  docs: IndexedDoc[]
  idf(token: string): number
  /** Token to document frequency: the vocabulary the fuzzy layer draws on. */
  df: Map<string, number>
}

let index: SearchIndex | null = null

/**
 * One tool, one bag of tokens. Field boosting is literal token repetition —
 * the name bag holds each name token four times, each intent line's tokens
 * three times, and so on — so repetition feeds term frequency exactly the
 * way it should instead of living in an opaque per-field multiplier that
 * cosine could not see.
 */
function buildBag(app: AppDef): Map<string, number> {
  const bag = new Map<string, number>()
  const add = (text: string, boost: number) => {
    for (const token of tokenize(text)) {
      bag.set(token, (bag.get(token) ?? 0) + boost)
    }
  }
  add(app.name, 4)
  for (const intent of app.intents) add(intent, 3)
  add(app.tagline, 3)
  for (const variant of app.variants ?? []) {
    add(variant.name, 2)
    add(variant.tagline, 2)
    for (const feature of variant.features) add(feature, 2)
  }
  add(getCategory(app.category).label, 2)
  add(getCategory(app.category).purpose, 1)
  add(app.description, 1)
  for (const feature of app.features) add(feature, 1)
  return bag
}

function ensureIndex(): SearchIndex {
  if (index) return index

  // First query, not first import: APPS and getCategory are fully evaluated
  // here under every possible module load order.
  const bags = APPS.map((app) => ({ app, bag: buildBag(app) }))

  // Document frequency over the whole corpus — planned tools included,
  // because they are searchable too and must rank, just below live ones.
  const df = new Map<string, number>()
  for (const { bag } of bags) {
    for (const token of bag.keys()) df.set(token, (df.get(token) ?? 0) + 1)
  }
  const n = APPS.length
  const idf = (token: string): number => {
    // Smooth IDF, log(N / (1 + df)). The Math.max guard exists because the
    // term only goes negative if a token appeared in every single document;
    // that would drag cosine scores below zero for no honest reason.
    return Math.max(0, Math.log(n / (1 + (df.get(token) ?? 0))))
  }

  const docs: IndexedDoc[] = bags.map(({ app, bag }) => {
    const weights = new Map<string, number>()
    let normSq = 0
    for (const [token, tf] of bag) {
      const w = tf * idf(token)
      if (w <= 0) continue
      weights.set(token, w)
      normSq += w * w
    }
    const norm = Math.sqrt(normSq)
    if (norm > 0) {
      for (const [token, w] of weights) weights.set(token, w / norm)
    }
    return {
      app,
      weights,
      haystack: [app.name, app.tagline, ...app.intents].join(' ').toLowerCase(),
      nameLower: app.name.toLowerCase(),
    }
  })

  index = { docs, idf, df }
  correctionCache.clear()
  return index
}

/** Corrections are query-time work on every keystroke of the search box; the
 *  cache remembers each stem's verdict for the life of the index. Cleared
 *  when the index rebuilds (it never does at runtime today, but the registry
 *  owns that decision). */
const correctionCache = new Map<string, string | null>()

/* ------------------------------------------------------------------ */
/* The fuzzy layer: what happens when a word is misspelled.            */
/* ------------------------------------------------------------------ */

// A TF-IDF engine is exact by construction: "reszie" shares zero tokens with
// every document, so a typo returns a blank page. The fuzzy layer closes that
// gap the honest way: only a token that matches NO document (df = 0) is a
// correction candidate, it can only correct to a real vocabulary word within
// a small Damerau-Levenshtein budget (transpositions cost 1, which is what
// "reszie" is), and the corrected token enters the query vector at the same
// half weight synonyms carry. Tokens that match something are never touched,
// so a query that already works behaves exactly as before.

/** Damerau-Levenshtein (restricted: adjacent transpositions) with an early
 *  exit once the cheapest row already exceeds `max`. Small strings only: the
 *  vocabulary holds stems a few characters long, so the full DP is cheap. */
function editDistance(a: string, b: string, max: number): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > max) return max + 1
  const m = a.length
  const n = b.length
  const prev2 = new Array<number>(n + 1).fill(0)
  const prev = new Array<number>(n + 1)
  const cur = new Array<number>(n + 1)
  for (let j = 0; j <= n; j++) prev[j] = j
  for (let i = 1; i <= m; i++) {
    cur[0] = i
    let rowMin = cur[0]
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cur[j] = Math.min(cur[j], prev2[j - 2] + 1)
      }
      if (cur[j] < rowMin) rowMin = cur[j]
    }
    if (rowMin > max) return max + 1
    for (let j = 0; j <= n; j++) {
      prev2[j] = prev[j]
      prev[j] = cur[j]
    }
  }
  return prev[n]
}

/** Correction budget by length: words of three characters or fewer are never
 *  corrected (too little signal: "cat" would land on any three-letter stem),
 *  short words get 1 edit, longer words get 2. "cmpress" is 2 edits away from
 *  compress and still lands; the guard only refuses guesses, not fixes. */
function correctionBudget(len: number): number {
  if (len <= 3) return 0
  if (len <= 4) return 1
  return 2
}

/** The closest real vocabulary token for a token that matched nothing, or
 *  null when nothing sits within budget. Ties resolve by document frequency
 *  (the commoner word is the likelier intent), then alphabetically, so the
 *  answer is the same every time the question is asked. */
function correctToken(stemmed: string): string | null {
  if (!index) return null
  const budget = correctionBudget(stemmed.length)
  if (budget === 0) return null
  if (correctionCache.has(stemmed)) return correctionCache.get(stemmed) ?? null
  if ((index.df.get(stemmed) ?? 0) > 0) return null // matches something: leave it alone
  let best: string | null = null
  let bestDist = budget + 1
  let bestDf = -1
  for (const [token, tokenDf] of index.df) {
    // Two-character stems make garbage corrections: "cat" would land on
    // "at". A correction target must be a word worth typing.
    if (token.length < 3) continue
    // The early-exit ceiling tightens to the best distance found so far; the
    // first pass still sees the full budget.
    const d = editDistance(stemmed, token, Math.min(bestDist, budget))
    if (d > budget) continue
    const better =
      d < bestDist ||
      (d === bestDist && tokenDf > bestDf) ||
      (d === bestDist && tokenDf === bestDf && best !== null && token < best)
    if (better) {
      best = token
      bestDist = d
      bestDf = tokenDf
    }
  }
  const answer = bestDist <= budget ? best : null
  correctionCache.set(stemmed, answer)
  return answer
}

export interface QueryCorrection {
  /** The word as the visitor typed it (lowercased). */
  from: string
  /** The catalog word it was read as. */
  to: string
}

/** Split a query into candidate words the same way tokenize does (whitespace
 *  plus punctuation), so what the UI names as "from" is what was typed. */
function queryWords(trimmed: string): string[] {
  return trimmed
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w))
}

/** The spelling corrections a query received, in order, for the results page
 *  to name honestly. Empty when every word matched the catalog as typed. */
export function correctionsFor(query: string): QueryCorrection[] {
  const trimmed = query.trim()
  if (!trimmed) return []
  ensureIndex()
  const out: QueryCorrection[] = []
  const seen = new Set<string>()
  for (const raw of queryWords(trimmed)) {
    const stemmed = stem(raw)
    if (seen.has(stemmed)) continue
    seen.add(stemmed)
    const to = correctToken(stemmed)
    if (to && to !== stemmed) out.push({ from: raw, to })
  }
  return out
}

/**
 * Rank every tool against `query`. Returns all hits that scored above zero,
 * sorted by score (live tools first on ties), sliced to `limit` (default 12).
 * The score is a cosine similarity in [0, 1] plus the phrase/name bonuses,
 * clamped to 1. A query with no usable tokens returns [].
 */
export function rankApps(query: string, limit = 12): SearchHit[] {
  const trimmed = query.trim().toLowerCase()
  const tokens = tokenize(trimmed)
  if (tokens.length === 0) return []
  const { docs, idf } = ensureIndex()

  // Query vector: token tf at weight 1, each synonym at half weight, then
  // IDF-weighted like the document side so a word that appears in every
  // tool cannot dominate a ranking it carries no information for.
  const raw = new Map<string, number>()
  for (const token of tokens) raw.set(token, (raw.get(token) ?? 0) + 1)
  for (const token of new Set(tokens)) {
    const related = SYNONYMS[token]
    if (related) {
      for (const synonym of related) {
        const stemmed = stem(synonym)
        raw.set(stemmed, (raw.get(stemmed) ?? 0) + 0.5)
      }
    }
    // The fuzzy assist, applied to every unique token regardless of whether
    // it has synonyms: a word that matched no document brings its closest
    // catalog neighbor in at the synonym weight, so a misspelled word
    // contributes what it was probably meant to be instead of nothing.
    const corrected = correctToken(token)
    if (corrected) raw.set(corrected, (raw.get(corrected) ?? 0) + 0.5)
  }

  let normSq = 0
  const queryVec = new Map<string, number>()
  for (const [token, tf] of raw) {
    const w = tf * idf(token)
    if (w <= 0) continue
    queryVec.set(token, w)
    normSq += w * w
  }
  const norm = Math.sqrt(normSq)
  if (norm > 0) {
    for (const [token, w] of queryVec) queryVec.set(token, w / norm)
  }

  // The full query phrase, whitespace-normalized, for exact-phrase bonus.
  const phrase = trimmed.replace(/\s+/g, ' ')

  const hits: SearchHit[] = []
  for (const doc of docs) {
    let dot = 0
    for (const [token, w] of queryVec) {
      const dw = doc.weights.get(token)
      if (dw !== undefined) dot += w * dw
    }
    let score = dot
    if (doc.haystack.includes(phrase)) score += 0.1
    if (doc.nameLower.startsWith(phrase)) score += 0.15
    else if (doc.nameLower.includes(phrase)) score += 0.08
    if (score > 0) hits.push({ app: doc.app, score: Math.min(1, score) })
  }

  hits.sort(
    (a, b) =>
      b.score - a.score ||
      (a.app.status === 'live' ? -1 : 1) - (b.app.status === 'live' ? -1 : 1) ||
      a.app.name.localeCompare(b.app.name),
  )
  return hits.slice(0, limit)
}
