// Session code helpers shared by client and server.
// Codes use an unambiguous alphabet (no I, L, O, 0, 1) so people can read them
// out loud or type them without confusion — and since R13, every code STARTS
// with a digit (2–9). That leading number is what makes a session instantly
// recognizable ("codes start with a number") and lets /?s= carry double duty:
// a digit-first value is a session attempt, anything else is a search query.

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_FIRST = '23456789'
const CODE_LENGTH = 6

/**
 * What a session path segment looks like: 6–8 characters from the code
 * alphabet (no I, L, O, 0, 1). Used by routing to tell /7K2T29 (a session)
 * apart from /share (a tool) — and by 404 logic for anything else.
 * Letter-first patterns stay valid so sessions created before R13 still
 * resolve for their full 24-hour life.
 */
export const CODE_PATH_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6,8}$/

/** Raw random 6-character code, digit-first, e.g. "7K2T29". Server-side use. */
export function generateCode(): string {
  let out = CODE_FIRST[Math.floor(Math.random() * CODE_FIRST.length)]
  for (let i = 1; i < CODE_LENGTH; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
  }
  return out
}

/** Uppercase and strip anything that is not a code character. */
export function normalizeCode(input: string): string {
  const upper = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  // Drop the digits people most commonly confuse for letters.
  return upper.replace(/[OIL01]/g, '').slice(0, 8)
}

/**
 * Does this raw string look like a session code rather than a search query?
 * The R13 rule: sessions open with a number. A digit-first value of 4–8
 * code characters is treated as a join attempt everywhere an ambiguous
 * single field doubles as search (?s=, the palette, the hero search).
 * Legacy letter-first codes keep working through the dedicated join fields.
 */
export function looksLikeSessionCode(raw: string): boolean {
  const code = normalizeCode(raw)
  return /^[2-9]/.test(code) && code.length >= 4 && CODE_PATH_RE.test(code)
}

/** "7K2T29" -> "7K2-T29" for display. */
export function formatCode(code: string): string {
  const raw = normalizeCode(code)
  if (raw.length <= 3) return raw
  return `${raw.slice(0, 3)}-${raw.slice(3)}`
}

/** Absolute URL that opens this session directly: /7K2T29. */
export function joinUrl(code: string): string {
  if (typeof window === 'undefined') return `/${code}`
  return `${window.location.origin}/${code}`
}
