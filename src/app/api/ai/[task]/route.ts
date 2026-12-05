// /api/ai/[task] — the AI tools' single gateway. Tasks: summarize, chat-doc,
// email. Everything the owner asked of this layer lives here or in the two
// libs it composes (ai-limiter: layered rate limiting; ai-providers: the
// dual-key provider pool). Rules of the house:
//   - the input is capped before it reaches a provider (cost = bounded),
//   - responses never persist anything (no DB, no logs with content),
//   - every answer carries X-RateLimit-* headers the UI meters read,
//   - refusals are 429 with Retry-After, never silent.

import { NextRequest, NextResponse } from 'next/server'
import { consumeAiLimit, rateHeaders, acquireSlot, releaseSlot } from '@/lib/ai-limiter'
import { runAi, AiUnavailableError, type AiTask } from '@/lib/ai-providers'

const TEXT_CAP = 24_000 // chars, per document/brief
const DOC_CAP = 30_000 // chars of document context for chat-doc
const HISTORY_CAP = 6 // chat turns kept
const MAX_TOKENS: Record<AiTask, number> = {
  summarize: 1200,
  'chat-doc': 1200,
  email: 1000,
}

const TASKS: AiTask[] = ['summarize', 'chat-doc', 'email']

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
  mode?: 'write' | 'improve' | 'reply'
  tone?: string
  brief?: string
  incoming?: string
  notes?: string
}

const SYSTEMS: Record<AiTask, string> = {
  summarize:
    'You are a precise summarizer inside ShareOnWeb, a privacy-first toolbox. Summarize the user document faithfully: no invented facts, no commentary about the task. Output only the summary.',
  'chat-doc':
    'You answer questions strictly from the document text the user provides, inside ShareOnWeb. If the answer is not in the document, say so plainly in one short sentence, then stop. Quote short spans when they anchor the answer. Output only the answer.',
  email:
    'You draft emails inside ShareOnWeb. Write clear, natural, professional prose in the requested tone — no placeholders like [Name] unless the brief forces it, no explanations before or after, no subject line unless asked. Output only the email body (plus a subject line first when the mode is "write" and the brief implies one, formatted as "Subject: ..." on its own line).',
}

function taskPrompt(task: AiTask, b: Body): string | null {
  switch (task) {
    case 'summarize': {
      const src = (b.text || '').trim()
      if (src.length < 40) return null
      const clipped = src.slice(0, TEXT_CAP)
      return `Summarize the following content. Structure: a one-sentence TL;DR, then 3-6 bullet points covering the substance, then one "So what" line. Keep the language of the source.\n\n---\n${clipped}\n---`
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
  }
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ task: string }> }) {
  const { task } = await ctx.params
  if (!TASKS.includes(task as AiTask)) {
    return NextResponse.json({ ok: false, error: 'Unknown AI task.' }, { status: 404 })
  }

  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 })
  }

  const prompt = taskPrompt(task as AiTask, body)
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

  const slot = await acquireSlot()
  if (slot === 'busy') {
    return NextResponse.json(
      { ok: false, error: 'The AI tools are busy right now — a moment, then try again.' },
      { status: 429, headers: { ...rateHeaders(decision), 'Retry-After': '15' } },
    )
  }

  try {
    const result = await runAi({
      system: SYSTEMS[task as AiTask],
      user: prompt,
      maxTokens: MAX_TOKENS[task as AiTask],
    })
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
