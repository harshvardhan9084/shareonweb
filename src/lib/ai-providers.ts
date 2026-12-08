// The AI provider pool — the owner's keys, used honestly.
//
// Two providers, two keys each, configured entirely through environment
// variables (the owner provisions them in Vercel → Settings → Environment
// Variables):
//
//   T2T  — text-to-text: inceptionlabs' mercury-3
//          AI_T2T_KEY_1 / AI_T2T_KEY_2 / AI_T2T_BASE_URL / AI_T2T_MODEL
//   MM   — multimodal (also used as the text fallback): Gemini flash-lite
//          AI_MM_KEY_1 / AI_MM_KEY_2 / AI_MM_BASE_URL /
//          AI_MM_MODEL / AI_MM_MODEL_BIG
//
// Both are called through the OpenAI-compatible /chat/completions shape
// (Gemini exposes it at .../v1beta/openai/; inceptionlabs documents one for
// mercury). Key rotation: requests round-robin across a provider's keys and
// a key that answers 429/5xx is benched for a cooldown while the other key
// takes over; a provider whose keys are all benched hands the task to the
// other provider. Nothing about the user's content is logged — errors carry
// status codes only.
//
// AI_MOCK=1 (never set in production) returns canned text so the whole path
// — limiter, prompts, UI meters — can be exercised without keys.

export type AiTask =
  | 'summarize'
  | 'chat-doc'
  | 'email'
  | 'meeting-notes'
  | 'translate'
  | 'grammar'
  | 'flashcards'
  | 'quiz'
  | 'math'

interface ProviderConfig {
  name: 't2t' | 'mm'
  baseUrl: string
  model: string
  keys: string[]
}

const COOLDOWN_MS = 60_000

function readProviders(): ProviderConfig[] {
  const out: ProviderConfig[] = []
  const t2tKeys = [process.env.AI_T2T_KEY_1, process.env.AI_T2T_KEY_2].filter(
    (k): k is string => Boolean(k && k.trim()),
  )
  if (t2tKeys.length > 0) {
    out.push({
      name: 't2t',
      baseUrl: (process.env.AI_T2T_BASE_URL || 'https://api.inceptionlabs.ai/v1').replace(/\/$/, ''),
      model: process.env.AI_T2T_MODEL || 'mercury-3',
      keys: t2tKeys,
    })
  }
  const mmKeys = [process.env.AI_MM_KEY_1, process.env.AI_MM_KEY_2].filter(
    (k): k is string => Boolean(k && k.trim()),
  )
  if (mmKeys.length > 0) {
    out.push({
      name: 'mm',
      baseUrl: (
        process.env.AI_MM_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai'
      ).replace(/\/$/, ''),
      model: process.env.AI_MM_MODEL || 'gemini-3.5-flash-lite',
      keys: mmKeys,
    })
  }
  return out
}

let configCache: { at: number; providers: ProviderConfig[] } | null = null
function providers(): ProviderConfig[] {
  const now = Date.now()
  if (!configCache || now - configCache.at > 30_000) {
    configCache = { at: now, providers: readProviders() }
  }
  return configCache.providers
}

export function aiConfigured(): boolean {
  return process.env.AI_MOCK === '1' || providers().length > 0
}

/** Per-key bench state: a key that just failed sits out for COOLDOWN_MS. */
const benched = new Map<string, number>() // `${provider}:${keyIndex}` → benched-at

function pickKey(p: ProviderConfig, now: number): number | null {
  const order: number[] = []
  const start = roundRobin % p.keys.length
  for (let i = 0; i < p.keys.length; i++) order.push((start + i) % p.keys.length)
  for (const idx of order) {
    const until = benched.get(`${p.name}:${idx}`) ?? 0
    if (now >= until) return idx
  }
  return null
}

let roundRobin = 0

// Per-call ceiling, chosen to fit the serverless duration cap (the AI routes
// export maxDuration = 120). Worst-case request budget — two providers per
// pass, one full pass plus one polite retry pass:
//   pass 1:  2 × 25s = 50s
//   + 2.5s retry delay
//   + pass 2: 2 × 25s = 50s
//   = 102.5s < 120s maxDuration, and each pass alone stays under ~60s so no
//   single pass can outrun a shorter platform cap. The release of the
//   caller's concurrency slot happens in the route's finally even if all of
//   this throws.
const TIMEOUT_MS = 25_000

export interface AiResult {
  text: string
  provider: string
  model: string
}

interface CallArgs {
  system: string
  user: string
  maxTokens?: number
  temperature?: number
  /** Heavy jobs (long documents) may prefer the bigger multimodal model. */
  heavy?: boolean
}

class AiUnavailableError extends Error {
  constructor(
    message: string,
    readonly retryAfterSec?: number,
  ) {
    super(message)
    this.name = 'AiUnavailableError'
  }
}

async function callProvider(
  p: ProviderConfig,
  keyIdx: number,
  args: CallArgs,
): Promise<string> {
  const model = p.name === 'mm' && args.heavy ? process.env.AI_MM_MODEL_BIG || p.model : p.model
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(`${p.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${p.keys[keyIdx]}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: args.system },
          { role: 'user', content: args.user },
        ],
        max_tokens: args.maxTokens ?? 1500,
        temperature: args.temperature ?? 0.4,
      }),
      signal: ctrl.signal,
    })
    if (res.status === 429 || res.status >= 500) {
      benched.set(`${p.name}:${keyIdx}`, Date.now() + COOLDOWN_MS)
      const ra = Number(res.headers.get('retry-after') || 0) || undefined
      throw new AiUnavailableError(`upstream ${res.status}`, ra)
    }
    if (!res.ok) {
      benched.set(`${p.name}:${keyIdx}`, Date.now() + COOLDOWN_MS)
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
      benched.set(`${p.name}:${keyIdx}`, Date.now() + COOLDOWN_MS)
      throw new AiUnavailableError('the AI provider took too long to answer')
    }
    benched.set(`${p.name}:${keyIdx}`, Date.now() + COOLDOWN_MS)
    throw new AiUnavailableError('the AI provider could not be reached')
  } finally {
    clearTimeout(timer)
  }
}

function mockText(args: CallArgs): string {
  return [
    '[Mock answer — AI_MOCK=1 is set, so no real provider was called.]',
    '',
    args.user.slice(0, 400),
    '',
    '(This placeholder exercises the full path: limiter, prompts, meters.',
    'Set the AI_T2T_* / AI_MM_* environment variables to go live.)',
  ].join('\n')
}

/**
 * Run one AI task. Text in, text out. Throws AiUnavailableError with a
 * human-safe message when every provider/key path is exhausted.
 *
 * Concurrency: the CALLER holds the slot. /api/ai/[task] acquires exactly
 * one slot and releases it in its finally (even on throw) — this function
 * must not call acquireSlot itself (the old double acquisition consumed two
 * of the three slots per request and made the surface effectively
 * single-user).
 */
export async function runAi(args: CallArgs): Promise<AiResult> {
  if (process.env.AI_MOCK === '1') {
    return { text: mockText(args), provider: 'mock', model: 'mock' }
  }
  const list = providers()
  if (list.length === 0) throw new AiUnavailableError('AI is not configured yet')

  const now = Date.now()
  const errors: string[] = []
  // T2T first, MM as fallback — but a heavy task with only MM configured
  // still works, and a benched T2T pool hands over cleanly.
  for (const p of list) {
    const keyIdx = pickKey(p, now)
    if (keyIdx === null) {
      errors.push(`${p.name}: all keys cooling down`)
      continue
    }
    try {
      roundRobin += 1
      const text = await callProvider(p, keyIdx, args)
      return { text, provider: p.name, model: p.model }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'unknown error')
    }
  }
  // One polite retry pass after the shortest bench — the owner gets 2 keys
  // per provider precisely so a single 429 never dead-ends a user. The
  // caller's slot is deliberately held across this sleep; the route's
  // finally releases it even if every call below throws.
  await new Promise((r) => setTimeout(r, 2500))
  for (const p of list) {
    const keyIdx = pickKey(p, Date.now())
    if (keyIdx === null) continue
    try {
      roundRobin += 1
      const text = await callProvider(p, keyIdx, args)
      return { text, provider: p.name, model: p.model }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'unknown error')
    }
  }
  throw new AiUnavailableError('the AI providers are rate-limited right now', 60)
}

export { AiUnavailableError }
