// /api/ai/[task] — the AI tools' single gateway. Tasks: summarize, chat-doc,
// email, meeting-notes, translate, grammar, flashcards, quiz, math, alt-text,
// tts-file, transcribe.
// Everything
// the owner asked of this layer lives here or in the two libs it composes
// (ai-limiter: layered rate limiting; ai-providers: the dual-key provider
// pool). Rules of the house:
//   - the input is capped before it reaches a provider (cost = bounded),
//   - responses never persist anything (no DB, no logs with content),
//   - every answer carries X-RateLimit-* headers the UI meters read,
//   - refusals are 429 with Retry-After, never silent.

import { NextRequest, NextResponse } from 'next/server'
import { consumeAiLimit, rateHeaders, acquireSlot, releaseSlot } from '@/lib/ai-limiter'
import { runAi, AiUnavailableError, type AiTask } from '@/lib/ai-providers'

// Serverless platforms kill functions at a duration cap; declare the ceiling
// explicitly so a worst-case AI request (see ai-providers.ts: 2 providers ×
// 25s × 2 passes + 2.5s retry delay ≈ 103s) can finish on our terms instead
// of dying mid-flight at the platform default.
export const maxDuration = 120

const TEXT_CAP = 24_000 // chars, per document/brief
const DOC_CAP = 30_000 // chars of document context for chat-doc
const HISTORY_CAP = 6 // chat turns kept

// Every task the gateway dispatches: the nine text tasks ride the shared
// provider pool in ai-providers.ts; 'alt-text' needs an image content part
// and rides the vision mirror below — same env pool, same guarantees (see
// its note). ai-providers.ts does not take image parts, and the route may
// not edit that lib, so the mirror lives here. 'tts-file' speaks and
// 'transcribe' listen: audio tasks that never reach the text pool either —
// each has its own block below, same guards, same limiter, same slot.
type GatewayTask = AiTask | 'alt-text' | 'tts-file' | 'transcribe'

const IMAGE_CAP_BYTES = 8_000_000 // honest ~8 MB ceiling on the decoded image

const MAX_TOKENS: Record<GatewayTask, number> = {
  summarize: 1200,
  'chat-doc': 1200,
  email: 1000,
  'meeting-notes': 1400,
  translate: 1600,
  grammar: 1600,
  flashcards: 2000,
  quiz: 2000,
  math: 1600,
  'alt-text': 1000,
  // tts-file never reaches runAi (it speaks, it does not write) — the entry
  // exists only so the Record type stays total over the task union.
  'tts-file': 0,
  // transcribe likewise never reaches runAi (it listens, it does not write).
  transcribe: 0,
}

const TASKS: GatewayTask[] = [
  'summarize',
  'chat-doc',
  'email',
  'meeting-notes',
  'translate',
  'grammar',
  'flashcards',
  'quiz',
  'math',
  'alt-text',
  'tts-file',
  'transcribe',
]

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  return req.headers.get('x-real-ip') || 'unknown'
}

interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

interface Body {
  text?: string
  docText?: string
  question?: string
  messages?: ChatTurn[]
  mode?:
    | 'write'
    | 'improve'
    | 'reply'
    | 'fix'
    | 'standard'
    | 'formal'
    | 'simple'
    | 'concise'
    | 'detailed'
    | 'steps'
    | 'quick'
  tone?: string
  brief?: string
  incoming?: string
  notes?: string
  target?: string
  count?: number
  level?: string
  length?: 'short' | 'medium' | 'long'
  // alt-text only. image: a data URL ('data:image/png;base64,...') or raw
  // base64; mime: the image's type, always image/* (guarded below). The
  // image is forwarded to the provider inside this one request and dropped
  // when the response returns — nothing about it is logged or stored.
  image?: string
  mime?: string
  // tts-file only: the voice pack name (validated against TTS_VOICES) and a
  // speaking-rate clamped to the service's 0.5-2.0 range.
  voice?: string
  speed?: number
  // transcribe only. audio: a data URL ('data:audio/wav;base64,...') or raw
  // base64; mime: the audio's type, always audio/* (guarded below). The
  // bytes are forwarded to the speech service inside this one request and
  // dropped when the response returns — nothing about them is logged or
  // stored, the same rule alt-text's image rides under.
  audio?: string
}

const SYSTEMS: Record<GatewayTask, string> = {
  summarize:
    'You are a precise summarizer inside ShareOnWeb, a privacy-first toolbox. Summarize the user document faithfully: no invented facts, no commentary about the task. Output only the summary.',
  'chat-doc':
    'You answer questions strictly from the document text the user provides, inside ShareOnWeb. If the answer is not in the document, say so plainly in one short sentence, then stop. Quote short spans when they anchor the answer. Output only the answer.',
  email:
    'You draft emails inside ShareOnWeb. Write clear, natural, professional prose in the requested tone — no placeholders like [Name] unless the brief forces it, no explanations before or after, no subject line unless asked. Output only the email body (plus a subject line first when the mode is "write" and the brief implies one, formatted as "Subject: ..." on its own line).',
  'meeting-notes':
    'You write meeting notes inside ShareOnWeb. You receive a raw transcript or rough notes and produce structured minutes: a two-sentence overview, then clear sections — Decisions, Action items (with the owner in parentheses when the transcript names one; write Unassigned otherwise), Open questions, Next steps. Use the meeting\'s own language. Never invent facts, names or numbers that are not in the input; if something was unclear, list it under Open questions. Keep names exactly as spelled. Output only the notes in plain text with simple headings (no markdown fences).',
  translate:
    'You are a careful translator inside ShareOnWeb. Translate the user text into the requested language faithfully: keep the meaning, register and formatting (line breaks, lists) intact, keep proper nouns, numbers, code snippets and URLs unchanged, and render idioms naturally rather than literally. Do not add explanations, notes or transliterations the source does not have. Output only the translation.',
  grammar:
    'You are a precise text editor inside ShareOnWeb. In fix mode, correct grammar, spelling and punctuation only — keep the author\'s meaning, voice, formatting and vocabulary unless a word is outright wrong. In paraphrase modes, rewrite the text in the requested style while keeping every fact and claim exactly, without adding new ones. Match the input language. Output only the resulting text — no preamble, no notes, no quotes around it.',
  flashcards:
    'You generate study flashcards inside ShareOnWeb. From the study material, produce question/answer pairs that test real recall: questions specific and unambiguous, answers brief and self-contained (one sentence to a few lines, never "see above"). Cover the material evenly; prefer the concepts over trivia. Output ONLY a valid JSON array of objects with keys "q" and "a" — no markdown fences, no commentary, no trailing commas.',
  quiz:
    'You write multiple-choice quizzes inside ShareOnWeb. From the study material, produce questions that test real understanding: stems specific and self-contained, exactly four options each, exactly one correct, and distractors that are plausible (near-misses from the material, not jokes). Keep the material\'s language and terminology. Output ONLY a valid JSON array of objects with keys "q", "options" (array of exactly 4 strings), "answer" (the 0-based index of the correct option, as a number), and "explain" (one sentence saying why the answer is right). No markdown fences, no commentary, no trailing commas.',
  math:
    'You are a careful math tutor inside ShareOnWeb. Solve the given problem exactly — never invent numbers, never skip a step silently. Work symbolically where possible, show each step in order with a short reason, and state the final answer on its own line prefixed "Answer:". Where cheap, verify by substitution and say so. If the problem is ambiguous or under-specified, say exactly what is unclear instead of guessing. Keep the user\'s language. Output plain text only — no markdown fences.',
  'alt-text':
    'You write alt text for screen readers inside ShareOnWeb, a privacy-first toolbox. Describe only what the image shows: no invented facts, no speculation about intent, no commentary about the task. Output ONLY a valid JSON object with keys "alts" and "description" — "alts" is an array of exactly 3 concise alternative-text candidates (each at most 125 characters, descriptive, never starting with "Image of" or "Picture of"), "description" is a 2-4 sentence longer description of what the image shows. No markdown fences, no commentary.',
  // tts-file is audio, not text: it never reaches the provider pool, so its
  // system entry stays empty by the same total-type reasoning as MAX_TOKENS.
  'tts-file': '',
  // transcribe is audio too: it listens rather than writes, so its system
  // entry stays empty by the same total-type reasoning.
  transcribe: '',
}

/* ------------------------------------------------------------------ */
/* alt-text — the gateway's one vision task                             */
/*                                                                      */
/* ai-providers.ts runs text-only calls: its user content is a string,  */
/* and its t2t pool's model cannot see images at all. Rather than force */
/* the image through that shape, this block mirrors that module's       */
/* construction exactly — the same MM env pool (AI_MM_*), the same      */
/* OpenAI-compatible /chat/completions call, the same 25s timeout, the  */
/* same bench-on-429/5xx key rotation and polite retry pass, the same   */
/* AiUnavailableError taxonomy — extended with the standard vision      */
/* content parts ({type:'text'} + {type:'image_url'}). Nothing about    */
/* the image is logged or stored: the bytes pass from the request body  */
/* into the provider call and are dropped when the response returns.    */
/* ------------------------------------------------------------------ */

/** Decoded byte size of a base64 payload, tolerating a data-URL prefix. */
function base64DecodedBytes(value: string): number {
  const b64 = value.slice(value.indexOf(',') + 1)
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding)
}

/** alt-text's own input guards — run beside the prompt check, before any
 *  quota is consumed, and each refusal names exactly what to do. The size
 *  ceiling is a 413; the missing/wrong image a 400; the shape is the same
 *  { ok, error } JSON every guard in this route returns. */
function altTextGuard(b: Body): { error: string; status: number } | null {
  const image = typeof b.image === 'string' ? b.image.trim() : ''
  const mime = typeof b.mime === 'string' ? b.mime.trim().toLowerCase() : ''
  if (image.length === 0) {
    return { error: 'Add an image first — alt text needs one to describe.', status: 400 }
  }
  if (!mime.startsWith('image/')) {
    return { error: 'That file is not an image the gateway can describe.', status: 400 }
  }
  if (image.startsWith('data:') && !/^data:image\//i.test(image)) {
    return { error: 'That data URL is not an image the gateway can describe.', status: 400 }
  }
  if (base64DecodedBytes(image) > IMAGE_CAP_BYTES) {
    return {
      error:
        'That image is larger than the 8 MB the AI gateway accepts — compress or resize it first, then try again.',
      status: 413,
    }
  }
  return null
}

/** Accept either a full data URL or raw base64 and hand the provider one
 *  canonical data URL. altTextGuard has already pinned mime to image/*. */
function normalizeImageDataUrl(image: string, mime: string): string {
  if (image.startsWith('data:')) return image
  return `data:${mime || 'image/png'};base64,${image}`
}

/** The model must answer {"alts":[...],"description":"..."}; models drift,
 *  so the reply is parsed defensively (markdown fences stripped, shapes
 *  checked) exactly like /api/translate's parseTranslations. */
function parseAltTextJson(raw: string): { alts: string[]; description: string } | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()
  try {
    const parsed: unknown = JSON.parse(cleaned)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const rec = parsed as { alts?: unknown; description?: unknown }
    const alts = (Array.isArray(rec.alts) ? rec.alts : [])
      .filter((a): a is string => typeof a === 'string')
      .map((a) => a.trim())
      .filter((a) => a.length > 0)
      .slice(0, 3)
    const description = typeof rec.description === 'string' ? rec.description.trim() : ''
    if (alts.length === 0 || description.length === 0) return null
    return { alts, description }
  } catch {
    return null
  }
}

/** AI_MOCK=1 canned answer — valid alt-text JSON so the whole path (limiter,
 *  prompt, vision call shape, parsing, meters) is exercisable without keys. */
function mockAltTextJson(): string {
  return JSON.stringify({
    alts: [
      'Mock candidate — AI_MOCK=1 is set, so no real provider saw this image.',
      'Second placeholder candidate exercising the meter, the Via line and the copy buttons.',
      'Third placeholder candidate, kept to the 125-character shape the tool promises.',
    ],
    description:
      'This placeholder exercises the full path: limiter, prompt, vision call shape, parsing and meters. Set the AI_MM_* environment variables to go live — nothing here touched a real provider and nothing was stored.',
  })
}

interface VisionProvider {
  baseUrl: string
  model: string
  keys: string[]
}

/** The same multimodal pool ai-providers.ts reads — same env vars, same
 *  defaults — because the owner configures one MM pool for everything that
 *  needs to see. The text-only t2t pool is deliberately not consulted:
 *  its model cannot look at the image, and pretending otherwise would be a
 *  silent lie the Via line would repeat. */
function readVisionProvider(): VisionProvider | null {
  const keys = [process.env.AI_MM_KEY_1, process.env.AI_MM_KEY_2].filter(
    (k): k is string => Boolean(k && k.trim()),
  )
  if (keys.length === 0) return null
  return {
    baseUrl: (
      process.env.AI_MM_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai'
    ).replace(/\/$/, ''),
    model: process.env.AI_MM_MODEL || 'gemini-3.5-flash-lite',
    keys,
  }
}

// Per-key bench state for the vision path — the same cooldown doctrine as
// ai-providers.ts, whose bench Map is module-private and shared with
// nothing, so this path keeps its own.
const VISION_TIMEOUT_MS = 25_000
const VISION_COOLDOWN_MS = 60_000
const visionBenched = new Map<number, number>() // key index → benched-at ms
let visionRoundRobin = 0

async function callVisionProvider(
  p: VisionProvider,
  keyIdx: number,
  args: { system: string; user: string; image: string; maxTokens?: number },
): Promise<string> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), VISION_TIMEOUT_MS)
  try {
    const res = await fetch(`${p.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${p.keys[keyIdx]}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: p.model,
        messages: [
          { role: 'system', content: args.system },
          {
            role: 'user',
            content: [
              { type: 'text', text: args.user },
              { type: 'image_url', image_url: { url: args.image } },
            ],
          },
        ],
        max_tokens: args.maxTokens ?? 1500,
        temperature: 0.4,
      }),
      signal: ctrl.signal,
    })
    if (res.status === 429 || res.status >= 500) {
      visionBenched.set(keyIdx, Date.now() + VISION_COOLDOWN_MS)
      const ra = Number(res.headers.get('retry-after') || 0) || undefined
      throw new AiUnavailableError(`upstream ${res.status}`, ra)
    }
    if (!res.ok) {
      visionBenched.set(keyIdx, Date.now() + VISION_COOLDOWN_MS)
      throw new AiUnavailableError(`upstream ${res.status}`)
    }
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const text = json.choices?.[0]?.message?.content?.trim() ?? ''
    if (!text) throw new AiUnavailableError('upstream returned an empty answer')
    return text
  } catch (err) {
    if (err instanceof AiUnavailableError) throw err
    if (err instanceof Error && err.name === 'AbortError') {
      visionBenched.set(keyIdx, Date.now() + VISION_COOLDOWN_MS)
      throw new AiUnavailableError('the AI provider took too long to answer')
    }
    visionBenched.set(keyIdx, Date.now() + VISION_COOLDOWN_MS)
    throw new AiUnavailableError('the AI provider could not be reached')
  } finally {
    clearTimeout(timer)
  }
}

interface VisionResult {
  text: string
  provider: string
  model: string
}

/**
 * Run the alt-text vision task — the structural twin of ai-providers.ts's
 * runAi: rotate keys, bench the ones that just failed, one polite retry
 * pass, then the same human-safe AiUnavailableError. Errors are collected
 * and dropped, never logged: nothing about the image or the failure detail
 * leaves this function, and no slot logic lives here (the caller's single
 * acquire/release in POST still owns concurrency, exactly as runAi).
 */
async function runVisionAi(args: {
  system: string
  user: string
  image: string
  maxTokens?: number
}): Promise<VisionResult> {
  if (process.env.AI_MOCK === '1') {
    return { text: mockAltTextJson(), provider: 'mock', model: 'mock' }
  }
  const p = readVisionProvider()
  if (!p) throw new AiUnavailableError('The vision model is not configured on this deployment yet.')

  const order: number[] = []
  for (let i = 0; i < p.keys.length; i++) order.push((visionRoundRobin + i) % p.keys.length)
  visionRoundRobin += 1

  const errors: string[] = []
  for (const pass of [0, 1]) {
    if (pass === 1) await new Promise((r) => setTimeout(r, 2500))
    for (const idx of order) {
      if (Date.now() < (visionBenched.get(idx) ?? 0)) continue
      try {
        const text = await callVisionProvider(p, idx, args)
        return { text, provider: 'mm', model: p.model }
      } catch (err) {
        errors.push(err instanceof Error ? err.message : 'unknown error')
      }
    }
  }
  throw new AiUnavailableError('the AI providers are rate-limited right now', 60)
}

/* ------------------------------------------------------------------ */
/* tts-file — the gateway's one audio task                              */
/*                                                                      */
/* Text comes in, spoken WAV chunks come out. The SDK caps one request  */
/* at 1024 characters, so the text is split at sentence boundaries      */
/* server-side, spoken chunk by chunk, and returned as base64 WAV —     */
/* the client decodes and stitches them into one file with the audio    */
/* kit's WAV encoder. Rules identical to the rest of the gateway: the   */
/* input is capped before any provider traffic, the limiter and the     */
/* one concurrency slot apply, and nothing about the text is logged     */
/* or stored.                                                           */
/* ------------------------------------------------------------------ */

const TTS_TEXT_CAP = 4_000 // chars of input per run (≈ 4 spoken chunks)
const TTS_CHUNK_CHARS = 1_000 // the service's own per-request ceiling is 1024
const TTS_MAX_CHUNKS = 4
const TTS_VOICES = ['tongtong', 'chuichui', 'xiaochen', 'jam', 'kazi', 'douji', 'luodo'] as const

type TtsVoice = (typeof TTS_VOICES)[number]

/** Sentence-boundary chunking for speech: a chunk is as long as the service
 *  accepts, never cuts a sentence open unless one sentence alone exceeds it. */
function splitTtsChunks(text: string): string[] {
  const sentences = text.match(/[^.!?…\n]+[.!?…]+\s*|[^.!?…\n]+$/g) ?? [text]
  const chunks: string[] = []
  let cur = ''
  for (const s of sentences) {
    if ((cur + s).length <= TTS_CHUNK_CHARS) {
      cur += s
      continue
    }
    if (cur.trim()) chunks.push(cur.trim())
    if (s.length <= TTS_CHUNK_CHARS) {
      cur = s
    } else {
      // One sentence longer than the cap: split it on words instead.
      let piece = ''
      for (const w of s.split(/\s+/)) {
        if ((piece + ' ' + w).trim().length <= TTS_CHUNK_CHARS) {
          piece = (piece + ' ' + w).trim()
        } else {
          if (piece) chunks.push(piece)
          piece = w
        }
      }
      cur = piece
    }
  }
  if (cur.trim()) chunks.push(cur.trim())
  return chunks
}

/** tts-file's input guards — before any quota is consumed, each refusal
 *  names exactly what to fix. Same { error, status } shape as altTextGuard. */
function ttsGuard(b: Body): { error: string; status: number } | null {
  const text = typeof b.text === 'string' ? b.text.trim() : ''
  if (text.length < 2) {
    return { error: 'Write something first — the file needs words to speak.', status: 400 }
  }
  if (text.length > TTS_TEXT_CAP) {
    return {
      error: `This page generates up to ${TTS_TEXT_CAP.toLocaleString()} characters per run — trim the text or split it into parts.`,
      status: 413,
    }
  }
  if (splitTtsChunks(text).length > TTS_MAX_CHUNKS) {
    return {
      error: `This text would need more than ${TTS_MAX_CHUNKS} speech chunks — keep it within ${TTS_TEXT_CAP.toLocaleString()} characters.`,
      status: 413,
    }
  }
  if (b.voice != null && !TTS_VOICES.includes(b.voice as TtsVoice)) {
    return { error: 'Pick one of the listed voice packs.', status: 400 }
  }
  return null
}

/** Speak every chunk with the SDK and hand back base64 WAV. The voice and
 *  speed returned are the canonical ones the client should disclose. */
async function runTtsTask(
  b: Body,
): Promise<{ chunks: string[]; voice: TtsVoice; speed: number }> {
  const text = (b.text || '').trim()
  const voice: TtsVoice = TTS_VOICES.includes(b.voice as TtsVoice) ? (b.voice as TtsVoice) : 'tongtong'
  const rawSpeed = typeof b.speed === 'number' && Number.isFinite(b.speed) ? b.speed : 1
  const speed = Math.min(2, Math.max(0.5, rawSpeed))
  const parts = splitTtsChunks(text)
  const { default: ZAI } = await import('z-ai-web-dev-sdk')
  const zai = await ZAI.create()
  const chunks: string[] = []
  for (const part of parts) {
    const response = await zai.audio.tts.create({
      input: part,
      voice,
      speed,
      response_format: 'wav',
      stream: false,
    })
    const ab = await response.arrayBuffer()
    if (ab.byteLength === 0) {
      throw new AiUnavailableError('the speech service returned silence')
    }
    chunks.push(Buffer.from(new Uint8Array(ab)).toString('base64'))
  }
  return { chunks, voice, speed }
}

/* ------------------------------------------------------------------ */
/* transcribe — the gateway's second audio task                         */
/*                                                                      */
/* Audio comes in (data URL or raw base64), words come out. The speech  */
/* service takes the bytes base64-encoded and returns plain text; no    */
/* prompt template exists for this task, so the guard is the whole      */
/* contract: the payload must be audio/* under the 8 MB ceiling, the    */
/* same ceiling the alt-text image rides under, checked before any      */
/* quota is consumed. Rules identical to the rest of the gateway: the   */
/* limiter and the one concurrency slot apply, and nothing about the    */
/* audio is logged or stored.                                           */
/* ------------------------------------------------------------------ */

/** transcribe's input guards — before any quota is consumed, each refusal
 *  names exactly what to fix. Same { error, status } shape as the others. */
function transcribeGuard(b: Body): { error: string; status: number } | null {
  const audio = typeof b.audio === 'string' ? b.audio.trim() : ''
  const mime = typeof b.mime === 'string' ? b.mime.trim().toLowerCase() : ''
  if (audio.length === 0) {
    return { error: 'Drop an audio file first — there is nothing to transcribe yet.', status: 400 }
  }
  if (!mime.startsWith('audio/')) {
    return { error: 'That file is not audio the gateway can transcribe.', status: 400 }
  }
  if (audio.startsWith('data:') && !/^data:audio\//i.test(audio)) {
    return { error: 'That data URL is not audio the gateway can transcribe.', status: 400 }
  }
  if (base64DecodedBytes(audio) > IMAGE_CAP_BYTES) {
    return {
      error:
        'That audio is larger than the 8 MB the AI gateway accepts — trim or compress it first, then try again.',
      status: 413,
    }
  }
  return null
}

/** AI_MOCK=1 canned answer — an honest mock line so the whole path (limiter,
 *  guard, parsing, meters) is exercisable without the speech service. */
function mockTranscript(): string {
  return 'AI_MOCK=1 is set, so no real speech service heard this audio. This placeholder line exercises the limiter, the guard, the meters and the copy path end to end — set the speech service up in the deployment to go live. Nothing was stored.'
}

/** Hand the speech service the raw base64 payload: the data-URL envelope is
 *  stripped here so the service receives exactly the bytes it expects. */
function normalizeAudioBase64(audio: string): string {
  const idx = audio.indexOf(',')
  return audio.startsWith('data:') && idx !== -1 ? audio.slice(idx + 1) : audio
}

async function runTranscribeTask(b: Body): Promise<string> {
  if (process.env.AI_MOCK === '1') return mockTranscript()
  const { default: ZAI } = await import('z-ai-web-dev-sdk')
  const zai = await ZAI.create()
  const response = await zai.audio.asr.create({
    file_base64: normalizeAudioBase64(b.audio || ''),
  })
  const text = (response?.text ?? '').trim()
  if (!text) {
    throw new AiUnavailableError('the transcription came back empty')
  }
  return text
}

function taskPrompt(task: Exclude<GatewayTask, 'tts-file' | 'transcribe'>, b: Body): string | null {
  switch (task) {
    case 'summarize': {
      const src = (b.text || '').trim()
      if (src.length < 40) return null
      const clipped = src.slice(0, TEXT_CAP)
      // Length choice from the tool's Short/Medium/Long pills (default medium).
      const shape =
        b.length === 'short'
          ? 'Structure: a one-sentence TL;DR followed by 3-4 sentences of prose total — no bullet points.'
          : b.length === 'long'
            ? 'Structure: a one-sentence TL;DR, then 8-10 bullet points covering the substance in depth, then a short paragraph per major section, then one "So what" line.'
            : 'Structure: a one-sentence TL;DR, then 3-6 bullet points covering the substance, then one "So what" line.'
      return `Summarize the following content. ${shape} Keep the language of the source.\n\n---\n${clipped}\n---`
    }
    case 'chat-doc': {
      const doc = (b.docText || '').trim()
      const q = (b.question || '').trim()
      if (doc.length < 20 || q.length < 1) return null
      const history = (b.messages || [])
        .slice(-HISTORY_CAP)
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => `${m.role === 'user' ? 'Q' : 'A'}: ${m.content.slice(0, 1200)}`)
        .join('\n')
      return `DOCUMENT (may be truncated):\n---\n${doc.slice(0, DOC_CAP)}\n---\n${
        history ? `Earlier in this conversation:\n${history}\n\n` : ''
      }QUESTION: ${q}`
    }
    case 'email': {
      const mode = b.mode === 'improve' || b.mode === 'reply' ? b.mode : 'write'
      if (mode === 'reply') {
        const incoming = (b.incoming || '').trim()
        const notes = (b.notes || '').trim()
        if (incoming.length < 20) return null
        const tone = (b.tone || 'professional').trim()
        return `Reply to this email. Tone: ${tone}. Points to cover: ${
          notes ? notes.slice(0, TEXT_CAP / 2) : '(answer the sender adequately)'
        }.\n\nINCOMING EMAIL:\n---\n${incoming.slice(0, TEXT_CAP)}\n---`
      }
      const brief = (b.brief || '').trim()
      if (brief.length < 10) return null
      const tone = (b.tone || 'professional').trim()
      if (mode === 'improve') {
        return `Improve this email draft. Tone: ${tone}. Fix grammar and clarity, keep the sender's intent and any facts exactly, do not add new claims.\n\nDRAFT:\n---\n${brief.slice(0, TEXT_CAP)}\n---`
      }
      return `Write an email. Tone: ${tone}. Brief: ${brief.slice(0, TEXT_CAP)}`
    }
    case 'meeting-notes': {
      const src = (b.text || '').trim()
      if (src.length < 40) return null
      return `Turn this raw meeting transcript / rough notes into structured minutes. Sections in order: Overview (two sentences), Decisions, Action items (owner in parentheses, or Unassigned), Open questions, Next steps. Keep the source language. Do not invent anything.

---
${src.slice(0, TEXT_CAP)}
---`
    }
    case 'translate': {
      const src = (b.text || '').trim()
      const target = (b.target || '').trim()
      if (src.length < 2 || target.length < 2) return null
      const tone = b.tone === 'natural' ? 'natural' : 'faithful'
      return `Translate the following text into ${target} (${tone} style — faithful keeps the original structure, natural reads as if originally written in ${target}). Preserve line breaks and lists. Keep proper nouns, numbers, code and URLs as-is. Output only the translation.

---
${src.slice(0, TEXT_CAP)}
---`
    }
    case 'grammar': {
      const src = (b.text || '').trim()
      if (src.length < 8) return null
      const mode = b.mode === 'formal' || b.mode === 'simple' || b.mode === 'concise' ? b.mode : 'fix'
      const styles: Record<string, string> = {
        fix: 'Correct grammar, spelling and punctuation only. Keep meaning, voice, formatting and vocabulary exactly.',
        standard: 'Paraphrase in the same register: clearer sentences, same meaning, similar length.',
        formal: 'Paraphrase in a formal, professional register. Same meaning, no new claims.',
        simple: 'Paraphrase in plain, simple words a non-expert understands. Same meaning, no new claims.',
        concise: 'Paraphrase tighter: cut filler and redundancy, keep every fact. Roughly half the length when possible.',
      }
      return `${styles[mode]} Match the input language.

---
${src.slice(0, TEXT_CAP)}
---`
    }
    case 'flashcards': {
      const src = (b.text || '').trim()
      if (src.length < 80) return null
      const count = Math.min(Math.max(Number(b.count) || 12, 4), 24)
      return `Create ${count} flashcards from this study material. Output ONLY a JSON array like [{"q":"...","a":"..."}]. Questions test recall; answers are brief and self-contained. Cover the whole material.

---
${src.slice(0, TEXT_CAP)}
---`
    }
    case 'quiz': {
      const src = (b.text || '').trim()
      if (src.length < 80) return null
      const count = Math.min(Math.max(Number(b.count) || 10, 4), 20)
      const level = ['easy', 'medium', 'hard'].includes((b.level || '').toLowerCase())
        ? (b.level || 'medium').toLowerCase()
        : 'medium'
      return `Create ${count} multiple-choice questions at ${level} difficulty from this study material. Output ONLY a JSON array like [{"q":"...","options":["...","...","...","..."],"answer":0,"explain":"..."}] — exactly 4 options per question, exactly one correct, distractors plausible. Cover the whole material evenly.

---
${src.slice(0, TEXT_CAP)}
---`
    }
    case 'math': {
      const src = (b.text || '').trim()
      if (src.length < 5) return null
      const level = (b.level || '').trim().slice(0, 120)
      const mode = b.mode === 'quick' ? 'quick' : 'steps'
      return `Solve this math problem. ${
        mode === 'quick'
          ? 'Give the final answer with at most two lines of working.'
          : 'Show every step in order, each with a short reason, then a final answer and a quick verification where cheap.'
      }${level ? ` Context: the student is at ${level} level.` : ''} If the problem is ambiguous, say what is unclear instead of guessing.

PROBLEM:
---
${src.slice(0, TEXT_CAP)}
---`
    }
    case 'alt-text': {
      // The image itself rides as the vision content part (see runVisionAi);
      // this is the text half of the user message. altTextGuard has already
      // refused missing images, over-cap ones and non-image mimes by the
      // time this runs — null here is a defensive backstop, not the gate.
      const image = (b.image || '').trim()
      const mime = (b.mime || '').trim().toLowerCase()
      if (image.length === 0 || !mime.startsWith('image/')) return null
      const mode = b.mode === 'detailed' ? 'detailed' : 'concise'
      return `Write alt text for the attached image, for a screen-reader user who cannot see it. Describe what is actually shown — objects, people, actions, setting, visible text — without inventing facts the image does not support. Mode: ${
        mode === 'detailed'
          ? 'detailed — richer wording is welcome, but every "alts" candidate still stays at or under 125 characters.'
          : 'concise — favor the shortest wording that still carries the information.'
      } Output ONLY the JSON object: {"alts": ["...", "...", "..."], "description": "..."} — exactly 3 candidates in "alts", each at most 125 characters, descriptive, never starting with "Image of" or "Picture of"; "description" is 2-4 sentences.`
    }
  }
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ task: string }> }) {
  const task = (await ctx.params).task as GatewayTask
  if (!TASKS.includes(task)) {
    return NextResponse.json({ ok: false, error: 'Unknown AI task.' }, { status: 404 })
  }

  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 })
  }

  // alt-text's image guards sit beside the prompt check — before any quota
  // is consumed, each refusal naming exactly what to fix (the 8 MB ceiling
  // is a 413, a missing or non-image payload a 400, same honest shape).
  if (task === 'alt-text') {
    const guard = altTextGuard(body)
    if (guard) {
      return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status })
    }
  }

  // tts-file returns audio, not text, so it never reaches taskPrompt/runAi —
  // it gets its own guard, the same limiter, the same one concurrency slot,
  // and the same refusal taxonomy before any speech service traffic.
  if (task === 'tts-file') {
    const guard = ttsGuard(body)
    if (guard) {
      return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status })
    }
    const decision = await consumeAiLimit(clientIp(req))
    if (!decision.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error:
            decision.retryAfter && decision.retryAfter > 120
              ? 'The free daily AI quota is used up. The meter resets at midnight UTC.'
              : 'Too many requests in a short window — try again shortly.',
        },
        { status: 429, headers: rateHeaders(decision) },
      )
    }
    const slot = await acquireSlot()
    if (slot === 'busy') {
      return NextResponse.json(
        { ok: false, error: 'The AI tools are busy right now — a moment, then try again.' },
        { status: 429, headers: { ...rateHeaders(decision), 'Retry-After': '15' } },
      )
    }
    try {
      const out = await runTtsTask(body)
      return NextResponse.json(
        {
          ok: true,
          audio: out.chunks,
          voice: out.voice,
          speed: out.speed,
          meta: { provider: 'tts', model: out.voice },
        },
        { headers: rateHeaders(decision) },
      )
    } catch (err) {
      if (err instanceof AiUnavailableError) {
        return NextResponse.json(
          { ok: false, error: err.message },
          {
            status: err.retryAfterSec ? 429 : 503,
            headers: {
              ...rateHeaders(decision),
              ...(err.retryAfterSec ? { 'Retry-After': String(err.retryAfterSec) } : {}),
            },
          },
        )
      }
      return NextResponse.json(
        { ok: false, error: 'The speech service could not finish this text. Nothing was stored.' },
        { status: 503, headers: rateHeaders(decision) },
      )
    } finally {
      releaseSlot()
    }
  }

  // transcribe listens instead of speaking: same shape as tts-file — its own
  // guard (audio/*, 8 MB, before any quota), the same limiter, the same one
  // concurrency slot, the same refusal taxonomy, and nothing about the audio
  // logged or stored.
  if (task === 'transcribe') {
    const guard = transcribeGuard(body)
    if (guard) {
      return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status })
    }
    const decision = await consumeAiLimit(clientIp(req))
    if (!decision.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error:
            decision.retryAfter && decision.retryAfter > 120
              ? 'The free daily AI quota is used up. The meter resets at midnight UTC.'
              : 'Too many requests in a short window — try again shortly.',
        },
        { status: 429, headers: rateHeaders(decision) },
      )
    }
    const slot = await acquireSlot()
    if (slot === 'busy') {
      return NextResponse.json(
        { ok: false, error: 'The AI tools are busy right now — a moment, then try again.' },
        { status: 429, headers: { ...rateHeaders(decision), 'Retry-After': '15' } },
      )
    }
    try {
      const text = await runTranscribeTask(body)
      return NextResponse.json(
        { ok: true, text, meta: { provider: 'asr', model: 'asr' } },
        { headers: rateHeaders(decision) },
      )
    } catch (err) {
      if (err instanceof AiUnavailableError) {
        return NextResponse.json(
          { ok: false, error: err.message },
          {
            status: err.retryAfterSec ? 429 : 503,
            headers: {
              ...rateHeaders(decision),
              ...(err.retryAfterSec ? { 'Retry-After': String(err.retryAfterSec) } : {}),
            },
          },
        )
      }
      return NextResponse.json(
        { ok: false, error: 'The speech service could not finish this audio. Nothing was stored.' },
        { status: 503, headers: rateHeaders(decision) },
      )
    } finally {
      releaseSlot()
    }
  }

  const prompt = taskPrompt(task, body)
  if (!prompt) {
    return NextResponse.json(
      { ok: false, error: 'Not enough content to work with yet.' },
      { status: 400 },
    )
  }

  // Rate limiting runs BEFORE any provider traffic.
  const decision = await consumeAiLimit(clientIp(req))
  if (!decision.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error:
          decision.retryAfter && decision.retryAfter > 120
            ? 'The free daily AI quota is used up. The meter resets at midnight UTC.'
            : 'Too many requests in a short window — try again shortly.',
      },
      { status: 429, headers: rateHeaders(decision) },
    )
  }

  // The ONE concurrency gate for the whole AI surface. runAi must not
  // acquire its own slot — the old double acquisition burned two of the
  // three slots per request. Exactly one acquire here, one release in the
  // finally below, even when runAi throws.
  const slot = await acquireSlot()
  if (slot === 'busy') {
    return NextResponse.json(
      { ok: false, error: 'The AI tools are busy right now — a moment, then try again.' },
      { status: 429, headers: { ...rateHeaders(decision), 'Retry-After': '15' } },
    )
  }

  try {
    const result =
      task === 'alt-text'
        ? await runVisionAi({
            system: SYSTEMS[task],
            user: prompt,
            maxTokens: MAX_TOKENS[task],
            image: normalizeImageDataUrl((body.image || '').trim(), (body.mime || '').trim()),
          })
        : await runAi({
            system: SYSTEMS[task],
            user: prompt,
            maxTokens: MAX_TOKENS[task],
          })

    // alt-text: the model's JSON is normalized here, server-side, so the
    // client never has to trust a raw model reply. An unreadable answer is
    // an honest failure — and still nothing about the image is kept.
    if (task === 'alt-text') {
      const parsed = parseAltTextJson(result.text)
      if (!parsed) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'The AI answer came back in a shape the tool could not read — try again. Nothing was stored.',
          },
          { status: 500, headers: rateHeaders(decision) },
        )
      }
      return NextResponse.json(
        {
          ok: true,
          alts: parsed.alts,
          description: parsed.description,
          meta: { provider: result.provider, model: result.model },
        },
        { headers: rateHeaders(decision) },
      )
    }

    return NextResponse.json(
      { ok: true, text: result.text, meta: { provider: result.provider, model: result.model } },
      { headers: rateHeaders(decision) },
    )
  } catch (err) {
    if (err instanceof AiUnavailableError) {
      return NextResponse.json(
        { ok: false, error: err.message },
        {
          status: err.retryAfterSec ? 429 : 503,
          headers: {
            ...rateHeaders(decision),
            ...(err.retryAfterSec ? { 'Retry-After': String(err.retryAfterSec) } : {}),
          },
        },
      )
    }
    return NextResponse.json(
      { ok: false, error: 'The AI answer failed unexpectedly. Nothing was stored.' },
      { status: 500, headers: rateHeaders(decision) },
    )
  } finally {
    releaseSlot()
  }
}
