// Room state handoff: a single JSON file that carries a canvas / shared-docs /
// code-editor session's state from one room into another — exported from the
// live session view ("export room state"), imported on the pre-join landing
// of the next session. The file never leaves the user's device: the relay
// stores nothing, and the import is replayed through the room's normal write
// paths (draw:segment / doc:update / code:doc) so every participant receives
// it exactly like live traffic.

export const HANDOFF_KIND = 'sow-room-handoff'

export type HandoffApp = 'canvas' | 'shared-docs' | 'code-editor'

export interface HandoffArtifact {
  kind: 'sow-room-handoff'
  v: 1
  app: HandoffApp
  code?: string
  exportedAt: string
  state: {
    strokes?: unknown[]
    doc?: { content: string; rev?: number }
    code?: { content: string; lang?: string; rev?: number }
    texts?: unknown[]
  }
}

/** What the caps dropped while building (or re-reading) an artifact. */
export interface HandoffTrim {
  strokes?: number
}

// Caps, aligned with what the room can actually carry:
// - 1500 strokes: the replay pace (see session-view) is tuned for a bounded
//   board, and the relay stores 4000 — the cap keeps headroom for a room that
//   already has strokes on it.
// - 100,000 chars of doc/code content: the Notepad editor's own cap. (The
//   relay refuses a single code:doc app event above 48 KB — that tighter,
//   per-event limit surfaces honestly at import time, not here.)
export const HANDOFF_MAX_STROKES = 1500
export const HANDOFF_MAX_CONTENT_CHARS = 100_000
// A handoff file is one small JSON document, not a data dump: refuse oversized
// files before reading them instead of parsing arbitrary payloads.
const MAX_FILE_BYTES = 10 * 1024 * 1024

/** Typed parse failure — `code` is one of: json | kind | version | app | shape | oversized. */
export class HandoffParseError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'HandoffParseError'
    this.code = code
  }
}

function trimTail(list: unknown[] | undefined, cap: number): { kept: unknown[]; dropped: number } {
  if (!Array.isArray(list) || list.length <= cap) {
    return { kept: Array.isArray(list) ? list : [], dropped: 0 }
  }
  return { kept: list.slice(-cap), dropped: list.length - cap }
}

function trimContent(content: string | undefined): string {
  if (typeof content !== 'string') return ''
  return content.length > HANDOFF_MAX_CONTENT_CHARS
    ? content.slice(-HANDOFF_MAX_CONTENT_CHARS)
    : content
}

/** "shareonweb-canvas-7K2T29.sowroom.json" — recognisable in a downloads list. */
export function handoffFilename(app: HandoffApp, code?: string): string {
  return `shareonweb-${app}${code ? `-${code}` : ''}.sowroom.json`
}

export function buildHandoff(
  app: HandoffApp,
  parts: {
    strokes?: unknown[]
    doc?: { content: string; rev?: number }
    code?: { content: string; lang?: string; rev?: number }
    texts?: unknown[]
  },
  code?: string,
): { artifact: HandoffArtifact; trimmed: HandoffTrim } {
  const strokes = trimTail(parts.strokes, HANDOFF_MAX_STROKES)

  const artifact: HandoffArtifact = {
    kind: HANDOFF_KIND,
    v: 1,
    app,
    exportedAt: new Date().toISOString(),
    state: {},
  }
  if (code) artifact.code = code

  if (parts.strokes !== undefined) artifact.state.strokes = strokes.kept
  if (parts.doc) {
    artifact.state.doc = { content: trimContent(parts.doc.content) }
    if (typeof parts.doc.rev === 'number') artifact.state.doc.rev = parts.doc.rev
  }
  if (parts.code) {
    artifact.state.code = { content: trimContent(parts.code.content) }
    if (typeof parts.code.lang === 'string') artifact.state.code.lang = parts.code.lang
    if (typeof parts.code.rev === 'number') artifact.state.code.rev = parts.code.rev
  }
  if (parts.texts !== undefined) artifact.state.texts = Array.isArray(parts.texts) ? parts.texts : []

  const trimmed: HandoffTrim = {}
  if (strokes.dropped > 0) trimmed.strokes = strokes.dropped
  return { artifact, trimmed }
}

/**
 * Read + validate a handoff file. Every refusal is a typed HandoffParseError
 * with an honest, human message the UI can show inline. The strokes cap is
 * re-applied here (a hand-made file can carry more than the export allows) —
 * the kept list is written back onto the artifact so replay reads one truth.
 */
export async function parseHandoff(file: File): Promise<{ artifact: HandoffArtifact; trimmed: HandoffTrim }> {
  if (file.size > MAX_FILE_BYTES) {
    throw new HandoffParseError(
      'oversized',
      `That file is ${Math.ceil(file.size / (1024 * 1024))} MB. A handoff file is a small JSON document (10 MB cap), so this one was not made by "export room state".`,
    )
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw new HandoffParseError('json', 'That file is not valid JSON, so it cannot be a room handoff.')
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new HandoffParseError('shape', 'That file does not hold a handoff object.')
  }
  const rec = parsed as Record<string, unknown>

  if (rec.kind !== HANDOFF_KIND) {
    throw new HandoffParseError(
      'kind',
      `That file is not a room handoff — its kind field says "${String(rec.kind ?? 'none')}".`,
    )
  }
  if (rec.v !== 1) {
    throw new HandoffParseError(
      'version',
      `This handoff uses format version ${String(rec.v ?? '?')}; this app reads version 1.`,
    )
  }
  if (rec.app !== 'canvas' && rec.app !== 'shared-docs' && rec.app !== 'code-editor') {
    throw new HandoffParseError('app', `This handoff names an unknown app ("${String(rec.app ?? 'none')}").`)
  }

  const state = rec.state
  if (typeof state !== 'object' || state === null || Array.isArray(state)) {
    throw new HandoffParseError('shape', 'This handoff carries no state to import.')
  }
  const s = state as Record<string, unknown>

  if (s.strokes !== undefined && !Array.isArray(s.strokes)) {
    throw new HandoffParseError('shape', 'The stroke list in this handoff is malformed.')
  }
  if (s.texts !== undefined && !Array.isArray(s.texts)) {
    throw new HandoffParseError('shape', 'The text list in this handoff is malformed.')
  }
  if (s.doc !== undefined && s.doc !== null) {
    const doc = s.doc as Record<string, unknown>
    if (typeof doc.content !== 'string') {
      throw new HandoffParseError('shape', 'The document in this handoff has no readable content.')
    }
    if (doc.content.length > HANDOFF_MAX_CONTENT_CHARS) {
      throw new HandoffParseError(
        'oversized',
        `The document in this handoff is ${doc.content.length.toLocaleString()} characters — over the 100,000 a session document can hold.`,
      )
    }
  }
  if (s.code !== undefined && s.code !== null) {
    const code = s.code as Record<string, unknown>
    if (typeof code.content !== 'string') {
      throw new HandoffParseError('shape', 'The code document in this handoff has no readable content.')
    }
    if (code.content.length > HANDOFF_MAX_CONTENT_CHARS) {
      throw new HandoffParseError(
        'oversized',
        `The code in this handoff is ${code.content.length.toLocaleString()} characters — over the 100,000 the code editor can hold.`,
      )
    }
  }

  const strokes = trimTail(s.strokes, HANDOFF_MAX_STROKES)
  if (strokes.dropped > 0) {
    ;(parsed as { state: { strokes?: unknown[] } }).state.strokes = strokes.kept
  }

  const trimmed: HandoffTrim = {}
  if (strokes.dropped > 0) trimmed.strokes = strokes.dropped
  return { artifact: parsed as HandoffArtifact, trimmed }
}
