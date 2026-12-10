// scanner-kit — pure pixel and text helpers for the Q3 camera-first scanner
// tools (document scanner, business-card grab, whiteboard capture).
//
// No npm dependencies and no state: every function takes plain values
// (ImageData, coordinates, strings) and returns new values, so the tools keep
// their own canvas/memory hygiene. All of it runs on this device — these are
// the honest, lightweight versions of the classic scanner passes:
//
//   detectDocumentQuad — a ~160px grayscale Sobel scan with row/column edge
//     accumulation. It proposes an axis-aligned page quad and scores how much
//     of the frame's edge energy sits on the four chosen lines. It is NOT a
//     learned detector: low-contrast shots on busy backgrounds will miss, and
//     the tools must say so honestly and fall back to editable corners.
//   warpQuad — a true 4-point homography (DLT solve + bilinear resample) that
//     straightens the proposed quad into a clean rectangle.
//   autoLevels — percentile black/white-point stretch computed from the
//     luminance histogram (one shared curve for all channels, so no color cast).
//   inkBoost — a smoothstep contrast curve for whiteboard ink.
//   parseBusinessCard — regex line heuristics for email / phone / URL / name /
//     organization with an explicit leftovers bucket. Layouts vary; the tools
//     must present the result as editable, not as truth.
//   buildVCard — vCard 3.0 text with RFC 2426 escaping, matching the vcard
//     tool's output shape.

// ------------------------------------------------------------------ types ----

export interface Pt {
  x: number
  y: number
}

/** A page quad in corner order: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Pt, Pt, Pt, Pt]

export interface QuadDetection {
  /** Null when the accumulator cannot propose four separated lines. */
  quad: Quad | null
  /** 0..1 — the weakest of the four line scores; the tools set their own
   *  "confident" threshold and must disclose misses, never fake edges. */
  confidence: number
}

// ---------------------------------------------------- document quad detect ----

/** Downscale-first page proposal: grayscale, Sobel gradients, then row/column
 *  edge accumulation. Horizontal page borders pile up |gy| energy in a few
 *  rows; vertical borders pile up |gx| in a few columns. The strongest row
 *  above 45% height and below 55% become the top/bottom proposals (same for
 *  the columns), with a 3-tap smoothing so one noisy pixel cannot win.
 *  Confidence is the weakest of the four normalized line scores — a single
 *  weak side (paper blending into a white desk) keeps the whole proposal
 *  below any honest threshold. Coordinates come back in the input's pixel
 *  space; callers scale them onto the full-resolution frame themselves. */
export function detectDocumentQuad(img: ImageData): QuadDetection {
  const { width: w, height: h, data } = img
  if (w < 32 || h < 32) return { quad: null, confidence: 0 }

  // Luminance grid.
  const gray = new Float32Array(w * h)
  for (let i = 0, p = 0; p < gray.length; i += 4, p++) {
    gray[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  }

  // Sobel gradients, accumulated per row (|gy|) and per column (|gx|).
  const rowEdge = new Float64Array(h)
  const colEdge = new Float64Array(w)
  for (let y = 1; y < h - 1; y++) {
    const yOff = y * w
    const up = yOff - w
    const down = yOff + w
    for (let x = 1; x < w - 1; x++) {
      const tl = gray[up + x - 1]
      const t = gray[up + x]
      const tr = gray[up + x + 1]
      const l = gray[yOff + x - 1]
      const r = gray[yOff + x + 1]
      const bl = gray[down + x - 1]
      const b = gray[down + x]
      const br = gray[down + x + 1]
      const gx = tl + 2 * l + bl - tr - 2 * r - br
      const gy = tl + 2 * t + tr - bl - 2 * b - br
      rowEdge[y] += Math.abs(gy)
      colEdge[x] += Math.abs(gx)
    }
  }

  // 3-tap smoothing so a single hot pixel cannot claim a line.
  smooth3(rowEdge)
  smooth3(colEdge)

  const maxRow = maxOf(rowEdge)
  const maxCol = maxOf(colEdge)
  if (!(maxRow > 0) || !(maxCol > 0)) return { quad: null, confidence: 0 }

  // Strongest candidate line in each border band, and its normalized score.
  const top = bestLine(rowEdge, 1, Math.floor(h * 0.45))
  const bottom = bestLine(rowEdge, Math.ceil(h * 0.55), h - 2)
  const left = bestLine(colEdge, 1, Math.floor(w * 0.45))
  const right = bestLine(colEdge, Math.ceil(w * 0.55), w - 2)
  const scores = [top.score / maxRow, bottom.score / maxRow, left.score / maxCol, right.score / maxCol]
  const confidence = Math.min(...scores)

  // Four lines must actually separate a page-sized region, or there is no
  // honest proposal to make.
  const separated =
    bottom.y - top.y >= h * 0.3 && right.x - left.x >= w * 0.3
  if (!separated || confidence < 0.2) return { quad: null, confidence }

  const quad: Quad = [
    { x: left.x, y: top.y },
    { x: right.x, y: top.y },
    { x: right.x, y: bottom.y },
    { x: left.x, y: bottom.y },
  ]
  return { quad, confidence }
}

function smooth3(buf: Float64Array): void {
  let prev = buf[0]
  for (let i = 0; i < buf.length - 1; i++) {
    const cur = buf[i]
    buf[i] = (prev + cur * 2 + buf[i + 1]) / 4
    prev = cur
  }
}

/** Max without spreading — a full-frame call could exceed the argument cap. */
function maxOf(buf: Float64Array): number {
  let m = -Infinity
  for (let i = 0; i < buf.length; i++) if (buf[i] > m) m = buf[i]
  return m
}

function bestLine(buf: Float64Array, from: number, to: number): { y: number; x: number; score: number } {
  let best = from
  let bestScore = -1
  const lo = Math.max(0, from)
  const hi = Math.min(buf.length - 1, to)
  for (let i = lo; i <= hi; i++) {
    if (buf[i] > bestScore) {
      bestScore = buf[i]
      best = i
    }
  }
  return { y: best, x: best, score: Math.max(0, bestScore) }
}

// ------------------------------------------------------------- homography ----

function dist(a: Pt, b: Pt): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** Solve the 8 unknowns of the homography that maps the four dst corners to
 *  the four src corners (DLT with Gaussian elimination + partial pivoting).
 *  Returns h0..h8 with h8 fixed at 1: u = (h0·x + h1·y + h2) / (h6·x + h7·y + 1). */
export function homography(dst: Quad, src: Quad): number[] | null {
  const A: number[][] = []
  const bVec: number[] = []
  const dstPts = [dst[0], dst[1], dst[2], dst[3]]
  const srcPts = [src[0], src[1], src[2], src[3]]
  for (let i = 0; i < 4; i++) {
    const { x, y } = dstPts[i]
    const { x: u, y: v } = srcPts[i]
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y])
    bVec.push(u)
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y])
    bVec.push(v)
  }

  // Gauss-Jordan with partial pivoting.
  const n = 8
  for (let col = 0; col < n; col++) {
    let pivot = col
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) pivot = row
    }
    if (Math.abs(A[pivot][col]) < 1e-10) return null
    const tmp = A[col]
    A[col] = A[pivot]
    A[pivot] = tmp
    const tb = bVec[col]
    bVec[col] = bVec[pivot]
    bVec[pivot] = tb
    const d = A[col][col]
    for (let j = col; j < n; j++) A[col][j] /= d
    bVec[col] /= d
    for (let row = 0; row < n; row++) {
      if (row === col) continue
      const f = A[row][col]
      if (f === 0) continue
      for (let j = col; j < n; j++) A[row][j] -= f * A[col][j]
      bVec[row] -= f * bVec[col]
    }
  }
  return [...bVec, 1]
}

export interface WarpOptions {
  /** Cap for the output's longest edge (default 2400) — a warp never invents
   *  detail the source does not carry, so huge quads are scaled down. */
  maxEdge?: number
}

/** Perspective-warp the quad region of `src` into an upright rectangle.
 *  Output size comes from the quad's own edge lengths (top/bottom and
 *  left/right averaged by max), capped at maxEdge. Sampling is bilinear with
 *  clamp-to-edge, so a corner dragged a pixel or two off the paper still
 *  produces a full rectangle. Returns a new canvas; the caller owns it. */
export function warpQuad(src: HTMLCanvasElement, quad: Quad, opts: WarpOptions = {}): HTMLCanvasElement {
  const maxEdge = opts.maxEdge ?? 2400
  const sw = src.width
  const sh = src.height

  // Clamp the quad into the source so the solve cannot run off-frame.
  const q = quad.map((p) => ({
    x: Math.min(sw, Math.max(0, p.x)),
    y: Math.min(sh, Math.max(0, p.y)),
  })) as Quad

  const top = dist(q[0], q[1])
  const bottom = dist(q[3], q[2])
  const left = dist(q[0], q[3])
  const right = dist(q[1], q[2])
  const k = Math.min(1, maxEdge / Math.max(8, top, bottom, left, right))
  const outW = Math.max(8, Math.round(Math.max(top, bottom) * k))
  const outH = Math.max(8, Math.round(Math.max(left, right) * k))

  const srcCtx = src.getContext('2d', { willReadFrequently: true })
  if (!srcCtx) throw new Error('canvas-unavailable')
  const srcData = srcCtx.getImageData(0, 0, sw, sh)

  const H = homography(
    [
      { x: 0, y: 0 },
      { x: outW, y: 0 },
      { x: outW, y: outH },
      { x: 0, y: outH },
    ],
    q,
  )
  if (!H) throw new Error('degenerate-quad')

  const out = document.createElement('canvas')
  out.width = outW
  out.height = outH
  const outCtx = out.getContext('2d')
  if (!outCtx) throw new Error('canvas-unavailable')
  const dst = outCtx.createImageData(outW, outH)
  const sd = srcData.data
  const dd = dst.data

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const wDen = H[6] * x + H[7] * y + 1
      const u = (H[0] * x + H[1] * y + H[2]) / wDen
      const v = (H[3] * x + H[4] * y + H[5]) / wDen
      // Clamp-to-edge source coordinates.
      const cx = Math.min(sw - 1, Math.max(0, u))
      const cy = Math.min(sh - 1, Math.max(0, v))
      const x0 = Math.floor(cx)
      const y0 = Math.floor(cy)
      const x1 = Math.min(sw - 1, x0 + 1)
      const y1 = Math.min(sh - 1, y0 + 1)
      const fx = cx - x0
      const fy = cy - y0
      const i00 = (y0 * sw + x0) * 4
      const i10 = (y0 * sw + x1) * 4
      const i01 = (y1 * sw + x0) * 4
      const i11 = (y1 * sw + x1) * 4
      const o = (y * outW + x) * 4
      for (let c = 0; c < 3; c++) {
        const topL = sd[i00 + c] * (1 - fx) + sd[i10 + c] * fx
        const botL = sd[i01 + c] * (1 - fx) + sd[i11 + c] * fx
        dd[o + c] = topL * (1 - fy) + botL * fy
      }
      dd[o + 3] = 255
    }
  }
  outCtx.putImageData(dst, 0, 0)
  return out
}

// --------------------------------------------------------------- tonemap ----

export interface AutoLevelsOptions {
  /** Fraction of darkest pixels treated as the black point (default 0.01). */
  blackPercentile?: number
  /** Fraction of brightest pixels clamped to white (default 0.01). */
  whitePercentile?: number
  /** 0..1 blend between the untouched image and the full stretch (default 1). */
  strength?: number
}

/** Percentile-based black/white-point stretch, computed from the luminance
 *  histogram and applied as ONE curve to every channel, so the map can never
 *  introduce a color cast. `whitePercentile` acts as a white clamp: the
 *  chosen fraction of brightest pixels is treated as blown-out white. Note
 *  the honest limit — with glare in frame the clamp lands on the glare, not
 *  the board, which is why the whiteboard tool runs whiteBalance (flat-field)
 *  instead of relying on this stretch alone. Mutates and returns the same
 *  ImageData for easy putImageData round-trips. */
export function autoLevels(img: ImageData, opts: AutoLevelsOptions = {}): ImageData {
  const blackPercentile = opts.blackPercentile ?? 0.01
  const whitePercentile = opts.whitePercentile ?? 0.01
  const strength = Math.min(1, Math.max(0, opts.strength ?? 1))
  if (strength <= 0) return img

  const d = img.data
  const total = d.length / 4
  if (total === 0) return img

  const hist = new Uint32Array(256)
  for (let i = 0; i < d.length; i += 4) {
    hist[Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])]++
  }

  let blackPoint = 0
  let cum = 0
  for (let v = 0; v < 256; v++) {
    cum += hist[v]
    if (cum >= blackPercentile * total) {
      blackPoint = v
      break
    }
  }
  let whitePoint = 255
  cum = 0
  for (let v = 0; v < 256; v++) {
    cum += hist[v]
    if (cum >= whitePercentile * total) {
      whitePoint = v
      break
    }
  }

  // Too narrow a span means the scene already has no headroom — stretching
  // would blow up noise, so the honest move is to do nothing.
  if (whitePoint - blackPoint < 16) return img

  const scale = 255 / (whitePoint - blackPoint)
  const lut = new Uint8ClampedArray(256)
  for (let v = 0; v < 256; v++) {
    const stretched = Math.min(255, Math.max(0, (v - blackPoint) * scale))
    lut[v] = v * (1 - strength) + stretched * strength
  }

  for (let i = 0; i < d.length; i += 4) {
    d[i] = lut[d[i]]
    d[i + 1] = lut[d[i + 1]]
    d[i + 2] = lut[d[i + 2]]
  }
  return img
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/** The whiteboard "ink boost": a smoothstep contrast curve centered on
 *  mid-gray. As `amount` (0..1) rises the curve's window tightens, so faint
 *  ink darkens and leftover board-gray pushes to white. amount 0 is a no-op
 *  by construction. Mutates and returns the same ImageData. */
export function inkBoost(img: ImageData, amount: number): ImageData {
  const a = Math.min(1, Math.max(0, amount))
  if (a <= 0) return img
  const d = img.data
  const half = 0.45 * a
  const blend = Math.min(1, a * 2)
  for (let i = 0; i < d.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const x = d[i + c] / 255
      const eased = smoothstep(0.5 - half, 0.5 + half, x)
      d[i + c] = (x + (eased - x) * blend) * 255
    }
  }
  return img
}

// ------------------------------------------------- whiteboard flat field ----

export interface WhiteBalanceOptions {
  /** Brightness the board's background maps to (default 245 — white with a
   *  hair of headroom so the following auto-levels can pin glare to 255). */
  target?: number
  /** Floor for the local background estimate, as a fraction of `target` —
   *  a dark frame border divides by this floor instead of amplifying noise
   *  (default 0.25). */
  minBackground?: number
}

/** Flat-field white balance — the whiteboard tool's white-point step.
 *
 *  A single global percentile stretch cannot make a shaded board white: one
 *  glare patch sets the white point and the board stays gray (verified on a
 *  synthetic board with glare). The honest lightweight fix is the scanner
 *  classic: estimate the board's own brightness map by blurring the
 *  luminance twice with a large box (radius ≈ longest edge / 20), then divide
 *  every pixel by its local background scaled to `target`. Board gray goes
 *  white across shading; ink, being dark relative to its local background,
 *  stays dark. A floor keeps dark frame borders from amplifying noise.
 *  Mutates and returns the same ImageData. */
export function whiteBalance(img: ImageData, opts: WhiteBalanceOptions = {}): ImageData {
  const target = opts.target ?? 245
  const minBackground = (opts.minBackground ?? 0.25) * target
  const { width: w, height: h, data: d } = img
  const n = w * h
  if (n === 0) return img

  const lum = new Float32Array(n)
  for (let i = 0, p = 0; p < n; i += 4, p++) {
    lum[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
  }
  // Two large box blurs approximate a smooth background field; a single pass
  // would track the ink too closely.
  const radius = Math.max(3, Math.round(Math.max(w, h) / 20) | 1)
  boxBlur(lum, w, h, radius)
  boxBlur(lum, w, h, radius)

  for (let i = 0, p = 0; p < n; i += 4, p++) {
    const gain = target / Math.max(lum[p], minBackground)
    // Uint8ClampedArray clamps the products above 255 and below 0 itself.
    d[i] = d[i] * gain
    d[i + 1] = d[i + 1] * gain
    d[i + 2] = d[i + 2] * gain
  }
  return img
}

/** Separable box blur with edge-clamped windows and a sliding sum. */
function boxBlur(buf: Float32Array, w: number, h: number, r: number): void {
  const tmp = new Float32Array(buf.length)
  for (let y = 0; y < h; y++) {
    const row = y * w
    const lim = Math.min(r, w - 1)
    let sum = 0
    for (let x = 0; x <= lim; x++) sum += buf[row + x]
    let count = lim + 1
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / count
      const add = x + r + 1
      const rem = x - r
      if (add < w) { sum += buf[row + add]; count++ }
      if (rem >= 0) { sum -= buf[row + rem]; count-- }
    }
  }
  for (let x = 0; x < w; x++) {
    const lim = Math.min(r, h - 1)
    let sum = 0
    for (let y = 0; y <= lim; y++) sum += tmp[y * w + x]
    let count = lim + 1
    for (let y = 0; y < h; y++) {
      buf[y * w + x] = sum / count
      const add = y + r + 1
      const rem = y - r
      if (add < h) { sum += tmp[add * w + x]; count++ }
      if (rem >= 0) { sum -= tmp[rem * w + x]; count-- }
    }
  }
}

// ------------------------------------------------------- business-card OCR ----

export interface ParsedCard {
  name: string
  org: string
  email: string
  phone: string
  website: string
  address: string
  note: string
}

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/
const URL_RE = /^(?:https?:\/\/)?(?:www\.)?[A-Za-z0-9-]+(?:\.[A-Za-z]{2,})+(?:\/[^\s]*)?$/i
const PHONE_RE = /\+?\d(?:[\d\s().-]{6,})\d/
const ORG_RE =
  /\b(?:Ltd|Limited|LLC|LLP|Inc|Incorporated|Corp|Corporation|GmbH|Pvt|Private|Co\.|Company|AG|BV|NV|S\.?A\.?|Srl|Pte|Pty|PLC|Group|Associates|Consulting|Solutions|Technologies|Systems|Studios?|Labs?)\b\.?/i
const STREET_RE =
  /\b(?:street|st\.?|road|rd\.?|avenue|ave\.?|boulevard|blvd\.?|lane|ln\.?|drive|dr\.?|way|suite|ste\.?|floor|fl\.?|straße|str\.?|weg|platz|gatan|vej)\b/i

const digitsOnly = (s: string): number => (s.match(/\d/g) ?? []).length

/** Honest line heuristics over OCR text — never presented as truth; the
 *  tools render every field editable next to the raw text.
 *  Email / phone / URL are regex picks (first match wins, each removes its
 *  line from the pool). Name is the first short leftover line. Organization
 *  prefers a leftover line with a company suffix, else the longest leftover.
 *  Leftovers with a street hint become the address; everything else is the
 *  note bucket. */
export function parseBusinessCard(text: string): ParsedCard {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 0 && !/^[|_\-.:•·—–\s]+$/.test(l))

  const out: ParsedCard = { name: '', org: '', email: '', phone: '', website: '', address: '', note: '' }
  const pool: string[] = []

  for (const line of lines) {
    if (!out.email && EMAIL_RE.test(line)) {
      out.email = (line.match(EMAIL_RE) ?? [''])[0]
      continue
    }
    if (!out.phone && digitsOnly(line) >= 7 && PHONE_RE.test(line)) {
      out.phone = line
      continue
    }
    if (!out.website && URL_RE.test(line) && !out.email.includes(line)) {
      out.website = line
      continue
    }
    pool.push(line)
  }

  // Name: the first leftover that reads like a person — short, few words,
  // not shouting an all-caps org line.
  for (let i = 0; i < pool.length; i++) {
    const line = pool[i]
    const words = line.split(' ').length
    if (line.length <= 40 && words <= 5 && !(line === line.toUpperCase() && words > 2)) {
      out.name = line
      pool.splice(i, 1)
      break
    }
  }

  // Organization: suffix-bearing leftover wins; else the longest remaining.
  const orgIdx = pool.findIndex((l) => ORG_RE.test(l))
  if (orgIdx >= 0) {
    out.org = pool[orgIdx]
    pool.splice(orgIdx, 1)
  } else if (pool.length > 1) {
    let longest = 0
    for (let i = 1; i < pool.length; i++) if (pool[i].length > pool[longest].length) longest = i
    out.org = pool[longest]
    pool.splice(longest, 1)
  }

  // Leftovers: street-looking lines to the address, everything else to notes.
  const addr: string[] = []
  const notes: string[] = []
  for (const line of pool) {
    if (/\d/.test(line) && (STREET_RE.test(line) || line.includes(','))) addr.push(line)
    else notes.push(line)
  }
  out.address = addr.join(', ')
  out.note = notes.join('\n')
  return out
}

// ---------------------------------------------------------------- vCard ----

export type CardFields = ParsedCard

/** RFC 2426 value escaping — backslash first, then the structured-field
 *  delimiters ; and ,, then newlines as the literal two-character \n. The
 *  same doctrine the vcard tool ships. */
function escValue(v: string): string {
  return v
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

function collapseSpaces(v: string): string {
  return v.replace(/\s+/g, ' ').trim()
}

/** vCard 3.0 text, same shape as the vcard tool's output: BEGIN/VERSION/END,
 *  N + FN from the name (first word is the given name, the rest the family
 *  name — a guess the form lets you override by editing the name), then ORG,
 *  TEL, EMAIL, URL, a free-form ADR (the whole address rides in the street
 *  slot, honestly labeled) and NOTE. Without any name the card stays minimal,
 *  because N and FN are the only mandatory identity properties. */
export function buildVCard(f: CardFields): string {
  const name = collapseSpaces(f.name)
  if (!name) return ['BEGIN:VCARD', 'VERSION:3.0', 'END:VCARD'].join('\n')

  const firstWordEnd = name.indexOf(' ')
  const first = firstWordEnd >= 0 ? name.slice(0, firstWordEnd) : name
  const last = firstWordEnd >= 0 ? name.slice(firstWordEnd + 1) : ''

  const lines: string[] = ['BEGIN:VCARD', 'VERSION:3.0']
  lines.push(`N:${escValue(collapseSpaces(last))};${escValue(first)};;;`)
  lines.push(`FN:${escValue(name)}`)
  if (f.org.trim()) lines.push(`ORG:${escValue(collapseSpaces(f.org))}`)
  if (f.phone.trim()) lines.push(`TEL:${escValue(collapseSpaces(f.phone))}`)
  if (f.email.trim()) lines.push(`EMAIL:${escValue(collapseSpaces(f.email))}`)
  if (f.website.trim()) lines.push(`URL:${escValue(collapseSpaces(f.website))}`)
  if (f.address.trim()) lines.push(`ADR:;;${escValue(collapseSpaces(f.address))};;;;`)
  if (f.note.trim()) lines.push(`NOTE:${escValue(f.note)}`)
  lines.push('END:VCARD')
  return lines.join('\n')
}

/** Filename slug, Unicode-aware, same doctrine as the vcard tool. */
export function slugifyName(v: string): string {
  return v
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}
