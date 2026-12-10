'use client'

// Email Viewer — open one .eml (RFC-822/MIME) message and read it: headers,
// bodies, attachments. The MIME walk is hand-written and typed, no library.
//
// PARSING PIPELINE. The raw bytes are decoded one-to-one as Latin-1 (each
// byte becomes one code point, so nothing is lost), then:
//   1. Header block: everything before the first empty line, with continuation
//      lines (leading space/tab) unfolded and a case-insensitive lookup.
//   2. MIME tree: Content-Type with boundary params drives recursion —
//      multipart/* splits on its boundary lines, message/rfc822 nests one
//      more level, everything else is a leaf. A depth guard stops pathological
//      nesting and says so.
//   3. Leaves: Content-Transfer-Encoding 7bit/8bit pass through; quoted-
//      printable is decoded by hand (=XX hex octets, =<newline> soft breaks);
//      base64 is decoded after stripping whitespace. The declared charset is
//      passed to TextDecoder (utf-8 strict, iso-8859-1 through the
//      'windows-1252' label); when the strict decode fails or the label is
//      unknown, a Latin-1 fallback runs and the fallback is named.
//
// RFC 2047 encoded-words (=?charset?B?...?= / =?charset?Q?...?=) in headers,
// address names and filenames are decoded by hand too — base64 or Q payloads,
// charset-aware, with the whitespace between adjacent encoded words ignored.
//
// HONEST LIMITS, stated in the UI: encrypted/signed parts (application/
// pgp-encrypted, smime .p7m) are listed but never decrypted; Outlook .msg
// (OLE compound) files are refused by name; TNEF winmail.dat is named and
// listed as opaque; .mbox mailboxes (many messages per file) are out of
// scope — one message per file.
//
// The HTML body renders in a sandboxed iframe (sandbox with NO allow-scripts,
// plus an injected Content-Security-Policy of default-src 'none' that also
// blocks remote images): remote images and scripts inside the HTML do not run
// here.
//
// Sample: a small valid multipart/mixed message built in this tab —
// multipart/alternative with a quoted-printable text/plain (whose accented
// characters and literal '=' prove the QP decoder) and a text/html part, plus
// one base64 PNG attachment. Nothing is fetched; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { Download, FileSearch, Loader2, Paperclip, ShieldAlert, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

// ------------------------------------------------------------------ limits ---

const MAX_BYTES = 25 * 1024 * 1024
const MAX_DEPTH = 8

// ------------------------------------------------------------------- types ---

interface HeaderEntry {
  name: string
  value: string
}

interface Leaf {
  type: string
  charset: string | null
  cte: string
  disposition: string | null
  filename: string | null
  contentId: string | null
  bytes: Uint8Array<ArrayBuffer>
  text: string | null
  note: string | null
}

type MimeNode =
  | { kind: 'multipart'; type: string; children: MimeNode[]; closed: boolean }
  | { kind: 'message'; headers: HeaderEntry[]; node: MimeNode | null }
  | { kind: 'leaf'; leaf: Leaf }

interface ParsedMessage {
  headers: HeaderEntry[]
  tree: MimeNode | null
  depthStopped: boolean
  warnings: string[]
}

// ------------------------------------------------------------ byte helpers ---

const latin1Decoder = new TextDecoder('latin1')

/** Latin-1 view of the whole file: byte → code point, one to one. */
function bytesAsLatin1(b: Uint8Array): string {
  return latin1Decoder.decode(b)
}

function latin1Bytes(s: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff
  return out
}

function b64ToBytes(s: string): Uint8Array<ArrayBuffer> {
  const cleaned = s.replace(/[^A-Za-z0-9+/=]/g, '')
  const bin = atob(cleaned)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Quoted-printable → bytes: strip soft line breaks (= followed by CRLF or
 *  LF), then decode =XX octets; anything else passes through byte-for-byte. */
function qpDecode(s: string): Uint8Array<ArrayBuffer> {
  const noSoft = s.replace(/=\r?\n/g, '')
  const out = new Uint8Array(noSoft.length)
  let n = 0
  for (let i = 0; i < noSoft.length; i++) {
    const ch = noSoft[i]
    if (ch === '=' && /^[0-9A-Fa-f]{2}$/.test(noSoft.slice(i + 1, i + 3))) {
      out[n++] = parseInt(noSoft.slice(i + 1, i + 3), 16)
      i += 2
    } else {
      out[n++] = noSoft.charCodeAt(i) & 0xff
    }
  }
  return out.subarray(0, n)
}

function decodeCharset(bytes: Uint8Array<ArrayBuffer>, charset: string | null): { text: string; note: string | null } {
  const label = charset?.trim().toLowerCase() ?? null
  const normalized =
    label === 'iso-8859-1' || label === 'latin1' || label === 'latin-1' || label === 'us-ascii' || label === 'ascii'
      ? label === 'us-ascii' || label === 'ascii'
        ? 'utf-8'
        : 'windows-1252'
      : label
  if (normalized && normalized !== 'utf-8') {
    try {
      return { text: new TextDecoder(normalized, { fatal: true }).decode(bytes), note: null }
    } catch {
      return {
        text: new TextDecoder('windows-1252').decode(bytes),
        note: `Declared charset "${charset}" was not usable — decoded as Windows-1252/Latin-1 instead.`,
      }
    }
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), note: null }
  } catch {
    return {
      text: new TextDecoder('windows-1252').decode(bytes),
      note: 'The UTF-8 stream had fatal errors — decoded as Windows-1252/Latin-1 instead; some bytes may read oddly.',
    }
  }
}

// ------------------------------------------------------------ header parse --

interface EntityParts {
  headers: HeaderEntry[]
  body: string
}

function splitEntity(raw: string): EntityParts {
  const idx = raw.indexOf('\n\n')
  const headerBlock = idx === -1 ? raw : raw.slice(0, idx)
  const body = idx === -1 ? '' : raw.slice(idx + 2)
  const headers: HeaderEntry[] = []
  for (const line of headerBlock.split('\n')) {
    if (!line.trim()) continue
    if ((line.startsWith(' ') || line.startsWith('\t')) && headers.length > 0) {
      headers[headers.length - 1].value += ` ${line.trim()}`
    } else {
      const colon = line.indexOf(':')
      if (colon > 0) headers.push({ name: line.slice(0, colon).trim(), value: line.slice(colon + 1).trim() })
    }
  }
  return { headers, body }
}

function headerGet(headers: HeaderEntry[], name: string): string | null {
  const lower = name.toLowerCase()
  const hit = headers.find((h) => h.name.toLowerCase() === lower)
  return hit ? hit.value : null
}

interface ContentType {
  type: string
  params: Record<string, string>
}

function parseContentType(value: string): ContentType {
  const parts: string[] = []
  let cur = ''
  let inQuotes = false
  for (const ch of value) {
    if (ch === '"') inQuotes = !inQuotes
    if (ch === ';' && !inQuotes) {
      parts.push(cur)
      cur = ''
    } else {
      cur += ch
    }
  }
  parts.push(cur)
  const params: Record<string, string> = {}
  for (const p of parts.slice(1)) {
    const eq = p.indexOf('=')
    if (eq <= 0) continue
    const key = p.slice(0, eq).trim().toLowerCase()
    let val = p.slice(eq + 1).trim()
    if (val.startsWith('"') && val.endsWith('"') && val.length >= 2) val = val.slice(1, -1)
    params[key] = val
  }
  return { type: (parts[0] ?? '').trim().toLowerCase() || 'text/plain', params }
}

/** RFC 2231 extended parameter (filename*=utf-8''na%C3%AFve.png) — the common
 *  single-segment form. Returns null when the value is not that shape. */
function decodeExtendedParam(value: string): string | null {
  const m = /^([A-Za-z0-9-]*)'[^']*'(.*)$/.exec(value)
  if (!m) return null
  try {
    return decodeURIComponent(m[2])
  } catch {
    return null
  }
}

// ----------------------------------------------------------- RFC 2047 words --

function decodeEncodedWords(value: string): string {
  // Whitespace between adjacent encoded words is ignored per the RFC.
  const joined = value.replace(/(\?=)\s+(=\?)/g, '$1$2')
  return joined.replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (full, cs: string, enc: string, data: string) => {
    try {
      const bytes = enc.toLowerCase() === 'b' ? b64ToBytes(data) : qpDecode(data.replace(/_/g, ' '))
      return decodeCharset(bytes, cs).text
    } catch {
      return full
    }
  })
}

// ----------------------------------------------------------- address parse --

interface Addr {
  name: string | null
  email: string
}

function parseAddressList(value: string): Addr[] {
  const out: Addr[] = []
  const parts: string[] = []
  let cur = ''
  let inQuotes = false
  let angleDepth = 0
  for (const ch of value) {
    if (ch === '"') {
      inQuotes = !inQuotes
      cur += ch
      continue
    }
    if (!inQuotes) {
      if (ch === '<') angleDepth += 1
      if (ch === '>') angleDepth = Math.max(0, angleDepth - 1)
      if (ch === ',' && angleDepth === 0) {
        parts.push(cur)
        cur = ''
        continue
      }
    }
    cur += ch
  }
  if (cur.trim()) parts.push(cur)
  for (const part of parts) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const angled = /^([^<]*)<([^>]*)>\s*$/.exec(trimmed)
    if (angled) {
      let name = decodeEncodedWords(angled[1].trim()).trim()
      if (name.startsWith('"') && name.endsWith('"') && name.length >= 2) name = name.slice(1, -1).trim()
      out.push({ name: name || null, email: decodeEncodedWords(angled[2].trim()) })
    } else if (trimmed.endsWith(';')) {
      // RFC 5322 group syntax: display-name : addr1, addr2 ;
      const group = /^([^:<]+):([\s\S]*)$/.exec(trimmed.slice(0, -1).trim())
      if (group) {
        const inner = group[2].trim()
        if (inner) {
          for (const a of parseAddressList(inner)) out.push({ name: a.name ?? decodeEncodedWords(group[1].trim()), email: a.email })
        } else {
          out.push({ name: decodeEncodedWords(group[1].trim()), email: '(group with no members)' })
        }
      } else {
        out.push({ name: null, email: decodeEncodedWords(trimmed) })
      }
    } else {
      out.push({ name: null, email: decodeEncodedWords(trimmed) })
    }
  }
  return out
}

// ---------------------------------------------------------------- MIME walk --

function splitMultipart(body: string, boundary: string): { parts: string[]; closed: boolean } {
  const dashBoundary = `--${boundary}`
  const parts: string[] = []
  let cur: string[] | null = null
  let closed = false
  for (const line of body.split('\n')) {
    const t = line.replace(/\r$/, '').trimEnd()
    if (t === dashBoundary) {
      if (cur) parts.push(cur.join('\n'))
      cur = []
      continue
    }
    if (t === `${dashBoundary}--`) {
      if (cur) parts.push(cur.join('\n'))
      cur = null
      closed = true
      continue
    }
    if (cur) cur.push(line)
  }
  if (cur && cur.length) parts.push(cur.join('\n'))
  return { parts, closed }
}

function decodeEntity(raw: string, depth: number, warnings: string[], depthStopped: { v: boolean }): MimeNode {
  const { headers, body } = splitEntity(raw)
  const ct = parseContentType(headerGet(headers, 'Content-Type') ?? 'text/plain; charset=us-ascii')
  const cte = (headerGet(headers, 'Content-Transfer-Encoding') ?? '7bit').trim().toLowerCase()
  const dispRaw = headerGet(headers, 'Content-Disposition')
  const disp = dispRaw ? parseContentType(dispRaw) : null
  const contentId = headerGet(headers, 'Content-ID')

  if (ct.type.startsWith('multipart/') && depth < MAX_DEPTH) {
    const boundary = ct.params['boundary']
    if (!boundary) {
      warnings.push(`A ${ct.type} part at depth ${depth} declared no boundary — its raw body is shown as a leaf.`)
      return makeLeaf(raw, ct, cte, disp, contentId, 'multipart part without a boundary — shown undecoded')
    }
    const { parts, closed } = splitMultipart(body, boundary)
    if (!closed) warnings.push(`The boundary "${boundary}" was never closed with a trailing -- line — the last part may be truncated.`)
    const children = parts.map((p) => decodeEntity(p, depth + 1, warnings, depthStopped))
    return { kind: 'multipart', type: ct.type, children, closed }
  }
  if (ct.type.startsWith('multipart/') && depth >= MAX_DEPTH) {
    depthStopped.v = true
    warnings.push(`Nesting deeper than ${MAX_DEPTH} levels is not unwrapped — the part at depth ${depth} is shown as a leaf.`)
  }
  if (ct.type === 'message/rfc822' && depth < MAX_DEPTH) {
    return { kind: 'message', headers, node: decodeEntity(body, depth + 1, warnings, depthStopped) }
  }
  return makeLeafFromEntity(body, ct, cte, disp, contentId)
}

function makeLeafFromEntity(
  body: string,
  ct: ContentType,
  cte: string,
  disp: ContentType | null,
  contentId: string | null,
): MimeNode {
  let bytes: Uint8Array<ArrayBuffer>
  let note: string | null = null
  if (cte === 'base64') {
    try {
      bytes = b64ToBytes(body)
    } catch {
      bytes = latin1Bytes(body)
      note = 'The base64 payload was malformed (length not a multiple of 4 or stray characters) — the raw bytes are shown undecoded.'
    }
  } else if (cte === 'quoted-printable') {
    bytes = qpDecode(body)
  } else if (cte === '7bit' || cte === '8bit' || cte === 'binary' || cte === '') {
    bytes = latin1Bytes(body)
  } else {
    bytes = latin1Bytes(body)
    note = `Content-Transfer-Encoding "${cte}" is not one of the encodings this page decodes — bytes shown as-is.`
  }
  const filenameRaw = disp?.params['filename'] ?? ct.params['name'] ?? null
  const filenameExt = disp?.params['filename*'] ?? ct.params['name*'] ?? null
  let filename: string | null = null
  if (filenameExt) filename = decodeExtendedParam(filenameExt)
  if (!filename && filenameRaw) filename = decodeEncodedWords(filenameRaw)
  let text: string | null = null
  if (ct.type.startsWith('text/')) {
    const decoded = decodeCharset(bytes, ct.params['charset'] ?? null)
    text = decoded.text
    if (decoded.note) note = note ?? decoded.note
  }
  return {
    kind: 'leaf',
    leaf: {
      type: ct.type,
      charset: ct.params['charset'] ?? null,
      cte: cte || '7bit',
      disposition: disp?.type ?? null,
      filename,
      contentId,
      bytes,
      text,
      note,
    },
  }
}

function makeLeaf(raw: string, ct: ContentType, cte: string, disp: ContentType | null, contentId: string | null, note: string): MimeNode {
  return {
    kind: 'leaf',
    leaf: {
      type: ct.type,
      charset: ct.params['charset'] ?? null,
      cte,
      disposition: disp?.type ?? null,
      filename: disp?.params['filename'] ?? null,
      contentId,
      bytes: latin1Bytes(raw),
      text: null,
      note,
    },
  }
}

function parseEml(text: string): ParsedMessage {
  const warnings: string[] = []
  const depthStopped = { v: false }
  const entity = decodeEntity(text, 0, warnings, depthStopped)
  const { headers } = splitEntity(text)
  if (headers.length === 0) {
    warnings.push('No header block was found — this does not look like an RFC-822 message. Showing the raw body as a leaf.')
  }
  return { headers, tree: entity, depthStopped: depthStopped.v, warnings }
}

// ---------------------------------------------------------------- tree utils --

interface FlatLeaf {
  leaf: Leaf
  depth: number
  index: number
}

function collectLeaves(node: MimeNode, depth: number, out: FlatLeaf[]): FlatLeaf[] {
  if (node.kind === 'leaf') {
    out.push({ leaf: node.leaf, depth, index: out.length })
  } else if (node.kind === 'multipart') {
    for (const child of node.children) collectLeaves(child, depth + 1, out)
  } else if (node.kind === 'message' && node.node) {
    if (node.node.kind === 'leaf') out.push({ leaf: node.node.leaf, depth, index: out.length })
    else collectLeaves(node.node, depth + 1, out)
  }
  return out
}

const EXT_BY_TYPE: Record<string, string> = {
  'text/plain': 'txt',
  'text/html': 'html',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'application/zip': 'zip',
  'application/json': 'json',
}

// ------------------------------------------------------------ tiny PNG build --
// Same helper style as the hex-view sample: a real 8x8 RGB PNG with CRC-32
// and Adler-32, zlib-stored. It exists so the sample attachment decodes to a
// genuinely openable image.

const CRC_TABLE = /* @__PURE__ */ (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = (c & 1) === 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32Range(b: Uint8Array, start: number, end: number): number {
  let c = 0xffffffff
  for (let i = start; i < end; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function adler32Range(b: Uint8Array, start: number, end: number): number {
  let a = 1
  let s = 0
  for (let i = start; i < end; i++) {
    a = (a + b[i]) % 65521
    s = (s + a) % 65521
  }
  return ((s << 16) | a) >>> 0
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length)
  const len = data.length
  out[0] = (len >>> 24) & 0xff
  out[1] = (len >> 16) & 0xff
  out[2] = (len >> 8) & 0xff
  out[3] = len & 0xff
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(data, 8)
  const crc = crc32Range(out, 4, 8 + len)
  out[8 + len] = (crc >>> 24) & 0xff
  out[9 + len] = (crc >> 16) & 0xff
  out[10 + len] = (crc >> 8) & 0xff
  out[11 + len] = crc & 0xff
  return out
}

function buildTinyPng(): Uint8Array<ArrayBuffer> {
  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = new Uint8Array(13)
  ihdr[3] = 8
  ihdr[7] = 8
  ihdr[8] = 8
  ihdr[9] = 2
  const raw = new Uint8Array(8 * (1 + 24))
  let p = 0
  for (let y = 0; y < 8; y++) {
    raw[p++] = 0
    for (let x = 0; x < 8; x++) {
      const on = x === y || x === 7 - y
      raw[p++] = on ? 0x0f : 0xf4
      raw[p++] = on ? 0x76 : 0xf4
      raw[p++] = on ? 0x6e : 0xf4
    }
  }
  const zlib = new Uint8Array(2 + 5 + raw.length + 4)
  zlib[0] = 0x78
  zlib[1] = 0x01
  zlib[2] = 0x01
  zlib[3] = raw.length & 0xff
  zlib[4] = (raw.length >> 8) & 0xff
  zlib[5] = ~raw.length & 0xff
  zlib[6] = (~raw.length >> 8) & 0xff
  zlib.set(raw, 7)
  const adler = adler32Range(raw, 0, raw.length)
  zlib[7 + raw.length] = (adler >>> 24) & 0xff
  zlib[8 + raw.length] = (adler >> 16) & 0xff
  zlib[9 + raw.length] = (adler >> 8) & 0xff
  zlib[10 + raw.length] = adler & 0xff
  const parts = [signature, pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib), pngChunk('IEND', new Uint8Array(0))]
  const out = new Uint8Array(parts.reduce((acc, part) => acc + part.length, 0))
  let o = 0
  for (const part of parts) {
    out.set(part, o)
    o += part.length
  }
  return out
}

// -------------------------------------------------------------- sample build --

function toBase64Utf8(s: string): string {
  const bytes = new TextEncoder().encode(s)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  // Wrap at 76 columns the way real mailers do.
  return (bin.match(/.{1,76}/g) ?? []).join('\n')
}

function qpEncode(text: string): string {
  const bytes = new TextEncoder().encode(text)
  const lines: string[] = []
  let out = ''
  let lineLen = 0
  for (const b of bytes) {
    if (b === 13) continue
    if (b === 10) {
      lines.push(out)
      out = ''
      lineLen = 0
      continue
    }
    const token = b === 0x3d || b < 32 || b > 126 ? `=${b.toString(16).toUpperCase().padStart(2, '0')}` : String.fromCharCode(b)
    if (lineLen + token.length > 74) {
      lines.push(`${out}=`)
      out = ''
      lineLen = 0
    }
    out += token
    lineLen += token.length
  }
  lines.push(out)
  return lines.join('\n')
}

function buildSampleEml(): string {
  const subject = 'Café subject — encoded-word check'
  const subjectB64 = toBase64Utf8(subject)
  const plainText =
    'Hello — café, naïve, 100% — this line proves quoted-printable works.\nA second line with a literal equals sign: 2+2=4, encoded as =3D on the wire.\nRegards,\nThe ShareOnWeb sample builder'
  const htmlText =
    '<p>Hello — <strong>café</strong>, naïve, 100% — this HTML part renders in a sandboxed iframe where remote images and scripts do not run.</p><p style="color:#0f766e; font-weight:600">Inline styles survive; external fetches do not.</p>'
  const png = buildTinyPng()
  let bin = ''
  for (const b of png) bin += String.fromCharCode(b)
  const pngB64 = (btoa(bin).match(/.{1,76}/g) ?? []).join('\n')
  return [
    'From: Sample Sender <sample@shareonweb.invalid>',
    'To: Recipient One <one@example.invalid>, "Two, Third" <two@example.invalid>',
    'Cc: Undisclosed recipients:;',
    `Subject: =?utf-8?B?${subjectB64.replace(/\n/g, '')}?=`,
    'Date: Thu, 14 Mar 2024 09:00:00 +0000',
    'Message-ID: <sample-1@shareonweb.invalid>',
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="sow-mixed-2468"',
    '',
    'This preamble proves the parser skips everything before the first boundary.',
    '--sow-mixed-2468',
    'Content-Type: multipart/alternative; boundary="sow-alt-1357"',
    '',
    '--sow-alt-1357',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    qpEncode(plainText),
    '--sow-alt-1357',
    'Content-Type: text/html; charset=utf-8',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    qpEncode(htmlText),
    '--sow-alt-1357--',
    '',
    '--sow-mixed-2468',
    'Content-Type: image/png; name="sample-badge.png"',
    'Content-Transfer-Encoding: base64',
    'Content-Disposition: attachment; filename="sample-badge.png"',
    'Content-ID: <badge@shareonweb.invalid>',
    '',
    pngB64,
    '--sow-mixed-2468--',
    '',
  ].join('\n')
}

// ------------------------------------------------------------ html wrapping --

const CSP_META = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">`

function wrapHtmlForSandbox(html: string): string {
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => `${m}${CSP_META}`)
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, (m) => `${m}<head>${CSP_META}</head>`)
  return `<!DOCTYPE html><html><head><meta charset="utf-8">${CSP_META}</head><body style="font-family: system-ui, sans-serif; margin: 12px;">${html}</body></html>`
}

// ------------------------------------------------------------------ the tool --

export function EmlViewTool() {
  const [settings, setSettings] = useToolSettings<{ bodyView: 'plain' | 'html'; showAllHeaders: boolean }>('eml-view', {
    bodyView: 'plain',
    showAllHeaders: false,
  })
  const [file, setFile] = useState<File | null>(null)
  const [parsed, setParsed] = useState<ParsedMessage | null>(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = useCallback((f: File) => {
    setError(null)
    if (/\.msg$/i.test(f.name)) {
      setFile(null)
      setParsed(null)
      setError(
        `"${f.name}" is an Outlook .msg file (an OLE compound container, not MIME) — this tool reads RFC-822 .eml messages only.`,
      )
      return
    }
    if (/\.mbox$/i.test(f.name)) {
      setFile(null)
      setParsed(null)
      setError(
        `"${f.name}" is an mbox mailbox — mbox files hold many messages per file and are out of scope here. One message per file: this tool reads .eml.`,
      )
      return
    }
    if (f.size > MAX_BYTES) {
      setFile(null)
      setParsed(null)
      setError(
        `"${f.name}" is ${formatBytes(f.size)} — the cap here is 25 MB, because the whole message is decoded and walked in this tab's memory.`,
      )
      return
    }
    setFile(f)
    setReading(true)
    window.setTimeout(() => {
      f.arrayBuffer()
        .then((buf) => {
          const text = bytesAsLatin1(new Uint8Array(buf))
          setParsed(parseEml(text))
          setReading(false)
        })
        .catch(() => {
          setReading(false)
          setError(`"${f.name}" could not be read in this tab — the browser refused the file read.`)
        })
    }, 0)
  }, [])

  function clearAll() {
    setFile(null)
    setParsed(null)
    setError(null)
    setReading(false)
  }

  // Wrapped in its own useMemo: a bare `parsed?.headers ?? []` makes a fresh
  // array every render, which would invalidate the headerMap memo below on
  // every pass and defeat its caching entirely.
  const headers = useMemo(() => parsed?.headers ?? [], [parsed])
  const headerMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const h of headers) {
      const k = h.name.toLowerCase()
      if (!map.has(k)) map.set(k, h.value)
    }
    return map
  }, [headers])

  const leaves = useMemo(() => {
    if (!parsed?.tree) return []
    return collectLeaves(parsed.tree, 0, [])
  }, [parsed])

  const plainLeaf = useMemo(
    () => leaves.find((l) => l.leaf.type === 'text/plain' && l.leaf.disposition !== 'attachment') ?? null,
    [leaves],
  )
  const htmlLeaf = useMemo(
    () => leaves.find((l) => l.leaf.type === 'text/html' && l.leaf.disposition !== 'attachment') ?? null,
    [leaves],
  )

  // Attachments: every leaf except the two body leaves. A leaf counts as an
  // attachment by its disposition, its filename, or being a non-text type.
  const attachments = useMemo(
    () =>
      leaves.filter((l) => {
        if (l === plainLeaf || l === htmlLeaf) return false
        return l.leaf.disposition === 'attachment' || l.leaf.filename != null || !l.leaf.type.startsWith('text/')
      }),
    [leaves, plainLeaf, htmlLeaf],
  )

  const encrypted = useMemo(
    () =>
      leaves.filter((l) =>
        /^(application\/pgp-(encrypted|signature|keys)|application\/pkcs7-(mime|signature)|application\/x-pkcs7-mime|multipart\/encrypted|multipart\/signed)$/i.test(
          l.leaf.type,
        ),
      ),
    [leaves],
  )
  const tnef = useMemo(
    () => leaves.filter((l) => /ms-tnef/i.test(l.leaf.type) || /winmail\.dat/i.test(l.leaf.filename ?? '')),
    [leaves],
  )

  const from = headerMap.get('from')
  const to = headerMap.get('to')
  const cc = headerMap.get('cc')
  const subjectRaw = headerMap.get('subject')
  const dateRaw = headerMap.get('date')
  const messageId = headerMap.get('message-id')
  const subject = subjectRaw ? decodeEncodedWords(subjectRaw) : null
  const parsedDate = dateRaw ? new Date(dateRaw) : null

  function downloadLeaf(leaf: Leaf, index: number) {
    const ext = leaf.filename
      ? (leaf.filename.match(/\.([a-z0-9]+)$/i)?.[1] ?? EXT_BY_TYPE[leaf.type] ?? 'bin')
      : (EXT_BY_TYPE[leaf.type] ?? 'bin')
    const name = leaf.filename ?? `attachment-${index + 1}.${ext}`
    downloadBlob(new Blob([leaf.bytes], { type: leaf.type }), name)
  }

  const effectiveView = settings.bodyView === 'html' && !htmlLeaf ? 'plain' : settings.bodyView

  return (
    <div>
      {!file && !parsed ? (
        <div>
          <DropZone
            onFiles={(files) => {
              const f = files[0]
              if (f) handleFile(f)
            }}
            accept=".eml,message/rfc822"
            multiple={false}
            title="Drop an .eml message to read it"
            hint="One message per file, up to 25 MB — headers, bodies and attachments parsed entirely on this device. .mbox mailboxes and Outlook .msg are refused honestly."
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" className="min-h-11" onClick={() => handleFile(buildSampleFile())} data-testid="eml-view-sample">
              Try a sample message (built in this tab)
            </Button>
            <p className="text-xs text-muted-foreground">
              multipart/alternative with a quoted-printable text part, an HTML part, and one base64 PNG attachment.
            </p>
          </div>
          {error && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-testid="eml-view-error">
              {error}
            </p>
          )}
          <PrivacyStrip detail="The message is decoded and walked byte-by-byte in this tab — no network code exists on this page. Attachments download from memory only; nothing is uploaded and nothing persists." />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <FileSearch className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{file?.name ?? 'Message'}</span>
              {file && <span className="shrink-0 text-xs font-normal text-muted-foreground">{formatBytes(file.size)}</span>}
            </p>
            <TwoStepClear
              question="Clear this message and its parsed panels?"
              onErase={clearAll}
              testId="eml-view-clear"
              trigger={
                <>
                  <Trash2 className="size-4" aria-hidden="true" /> Start over
                </>
              }
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          {reading && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Walking the MIME tree…
            </p>
          )}

          {parsed && (
            <>
              {/* headers */}
              <section className="rounded-xl border bg-card p-4" data-testid="eml-view-headers" aria-label="Message headers">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">Headers</p>
                  <Button
                    size="sm"
                    variant={settings.showAllHeaders ? 'default' : 'outline'}
                    aria-pressed={settings.showAllHeaders}
                    onClick={() => setSettings({ showAllHeaders: !settings.showAllHeaders })}
                  >
                    {settings.showAllHeaders ? 'Hide' : 'Show'} full header table ({headers.length})
                  </Button>
                </div>
                <div className="mt-2 divide-y rounded-lg border">
                  {(
                    [
                      ['From', from],
                      ['To', to],
                      ['Cc', cc],
                      ['Subject', subject],
                    ] as Array<[string, string | null]>
                  ).map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                      <span className="shrink-0 text-muted-foreground">{label}</span>
                      {value != null && label !== 'Subject' ? (
                        <span className="text-right">
                          {parseAddressList(value).map((a, i) => (
                            <span key={i} className="ml-2 inline-block text-xs">
                              {a.name ? `"${a.name}" ` : ''}
                              <span className="font-mono">{a.email}</span>
                            </span>
                          ))}
                          {parseAddressList(value).length === 0 && <span className="text-xs">(unparseable)</span>}
                        </span>
                      ) : (
                        <span className="min-w-0 break-words text-right font-mono text-xs">{value ?? '\u2014'}</span>
                      )}
                    </div>
                  ))}
                  <div className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                    <span className="shrink-0 text-muted-foreground">Date</span>
                    <span className="text-right text-xs">
                      {parsedDate && !Number.isNaN(parsedDate.getTime()) ? (
                        <>
                          {parsedDate.toLocaleString()} (local)
                          <br />
                          <span className="font-mono">{parsedDate.toUTCString()} (UTC)</span>
                        </>
                      ) : (
                        <span className="font-mono">{dateRaw ?? '\u2014'} (not parseable as a date)</span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                    <span className="shrink-0 text-muted-foreground">Message-ID</span>
                    <span className="break-all text-right font-mono text-xs">{messageId ?? '\u2014'}</span>
                  </div>
                </div>
                {settings.showAllHeaders && (
                  <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                        <tr>
                          <th scope="col" className="px-2 py-1.5 font-medium">Header</th>
                          <th scope="col" className="px-2 py-1.5 font-medium">Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {headers.map((h, i) => (
                          <tr key={i}>
                            <td className="px-2 py-1.5 align-top font-mono">{h.name}</td>
                            <td className="break-all px-2 py-1.5 align-top font-mono">{h.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* body */}
              <section className="rounded-xl border bg-card p-4" data-testid="eml-view-body" aria-label="Message body">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">Body</p>
                  {htmlLeaf && (
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant={effectiveView === 'plain' ? 'default' : 'outline'}
                        aria-pressed={effectiveView === 'plain'}
                        onClick={() => setSettings({ bodyView: 'plain' })}
                      >
                        Plain
                      </Button>
                      <Button
                        size="sm"
                        variant={effectiveView === 'html' ? 'default' : 'outline'}
                        aria-pressed={effectiveView === 'html'}
                        onClick={() => setSettings({ bodyView: 'html' })}
                      >
                        HTML
                      </Button>
                    </div>
                  )}
                </div>
                {!plainLeaf && !htmlLeaf ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    No readable text part was found. The message's leaves are listed under Attachments.
                  </p>
                ) : effectiveView === 'html' && htmlLeaf ? (
                  <>
                    <iframe
                      sandbox=""
                      title="HTML email preview (scripts and remote images blocked)"
                      srcDoc={wrapHtmlForSandbox(htmlLeaf.leaf.text ?? '')}
                      className="mt-2 min-h-64 w-full rounded-lg border bg-white"
                      data-testid="eml-view-iframe"
                    />
                    <p className="mt-2 text-xs text-muted-foreground">
                      The HTML renders in a sandboxed iframe with scripts disabled and a CSP that blocks every fetch:
                      remote images and scripts inside the HTML do not run here. Inline styling still shows, so the
                      layout intent stays readable.
                    </p>
                  </>
                ) : plainLeaf ? (
                  <>
                    <pre className="mt-2 max-h-96 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border bg-muted/30 p-3 font-mono text-xs [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                      {plainLeaf.leaf.text ?? ''}
                    </pre>
                    {!htmlLeaf && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        This message has no text/html part — there is nothing to toggle.
                      </p>
                    )}
                  </>
                ) : null}
                {(plainLeaf?.leaf.note || htmlLeaf?.leaf.note) && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Decode note: {plainLeaf?.leaf.note ?? htmlLeaf?.leaf.note}
                  </p>
                )}
              </section>

              {/* attachments */}
              <section className="rounded-xl border bg-card p-4" data-testid="eml-view-attachments" aria-label="Attachments">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Paperclip className="size-4 text-primary" aria-hidden="true" />
                  Attachments ({attachments.length})
                </p>
                {attachments.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">No attachment parts in this message.</p>
                ) : (
                  <div className="mt-2 max-h-96 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                    <ul className="divide-y">
                      {attachments.map((a) => {
                        const inline = a.leaf.disposition === 'inline' || (a.leaf.contentId != null && a.leaf.disposition !== 'attachment')
                        return (
                          <li key={a.index} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {a.leaf.filename ?? `attachment-${a.index + 1}.${EXT_BY_TYPE[a.leaf.type] ?? 'bin'}`}
                              </p>
                              <p className="font-mono text-xs text-muted-foreground">
                                {a.leaf.type} · {formatBytes(a.leaf.bytes.length)} · CTE {a.leaf.cte} ·{' '}
                                {a.leaf.disposition ?? 'no disposition'}
                                {inline ? ' · INLINE' : ''}
                                {a.leaf.contentId ? ` · Content-ID ${a.leaf.contentId}` : ''}
                                {a.depth > 1 ? ` · nested (depth ${a.depth})` : ''}
                              </p>
                              {a.leaf.note && <p className="text-xs text-destructive">{a.leaf.note}</p>}
                            </div>
                            <Button size="sm" variant="outline" onClick={() => downloadLeaf(a.leaf, a.index)}>
                              <Download className="size-4" aria-hidden="true" /> Download
                            </Button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}
              </section>

              {/* honest limits */}
              <section className="rounded-xl border bg-card p-4" data-testid="eml-view-limits" aria-label="Honest limits">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <ShieldAlert className="size-4 text-amber-600" aria-hidden="true" />
                  What this parser does not do
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                  <li>
                    {encrypted.length > 0
                      ? `${encrypted.length} encrypted/signed part${encrypted.length === 1 ? '' : 's'} detected (${encrypted.map((e) => e.leaf.type).join(', ')}): listed but not decrypted — that requires keys this page does not have.`
                      : 'Encrypted or signed parts (PGP, S/MIME) would be listed but never decrypted — that requires keys this page does not have.'}
                  </li>
                  <li>Outlook .msg files (OLE compound containers, not MIME) are refused by name.</li>
                  <li>
                    {tnef.length > 0
                      ? `TNEF detected (${tnef.map((e) => e.leaf.filename ?? e.leaf.type).join(', ')}): the Outlook transport envelope is listed as opaque — its wrapped attachments are not extracted.`
                      : 'TNEF winmail.dat (the Outlook transport envelope) would be named and listed as opaque.'}
                  </li>
                  <li>.mbox mailboxes hold many messages per file and are out of scope — one message per file.</li>
                  {parsed.warnings.map((w, i) => (
                    <li key={i} className="text-amber-700 dark:text-amber-400">
                      Parser note: {w}
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          <PrivacyStrip detail="Headers, bodies and attachments are parsed in this tab from the file's bytes — there is no upload code. Attachment downloads come straight from decoded memory. Nothing persists." />
        </div>
      )}
    </div>
  )
}

function buildSampleFile(): File {
  return new File([latin1Bytes(buildSampleEml())], 'sample-message.eml', { type: 'message/rfc822' })
}
