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

  index = { docs, idf }
  return index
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
    if (!related) continue
    for (const synonym of related) {
      const stemmed = stem(synonym)
      raw.set(stemmed, (raw.get(stemmed) ?? 0) + 0.5)
    }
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
