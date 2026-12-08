// /api/ai/[task] — the AI tools' single gateway. Tasks: summarize, chat-doc,
// email, meeting-notes, translate, grammar, flashcards, quiz, math. Everything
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
const MAX_TOKENS: Record<AiTask, number> = {
  summarize: 1200,
  'chat-doc': 1200,
  email: 1000,
  'meeting-notes': 1400,
  translate: 1600,
  grammar: 1600,
  flashcards: 2000,
  quiz: 2000,
  math: 1600,
}

const TASKS: AiTask[] = [
  'summarize',
  'chat-doc',
  'email',
  'meeting-notes',
  'translate',
  'grammar',
  'flashcards',
  'quiz',
  'math',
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
  mode?: 'write' | 'improve' | 'reply' | 'fix' | 'standard' | 'formal' | 'simple' | 'concise' | 'steps' | 'quick'
  tone?: string
  brief?: string
  incoming?: string
  notes?: string
  target?: string
  count?: number
  level?: string
  length?: 'short' | 'medium' | 'long'
}

const SYSTEMS: Record<AiTask, string> = {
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
}

function taskPrompt(task: AiTask, b: Body): string | null {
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
