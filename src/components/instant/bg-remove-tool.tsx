'use client'

/*
 * Background Remover — AI cutout + solid-color key, both fully on-device.
 *
 * Two honest engines:
 *  1. AI cutout: @imgly/background-removal (ISNet fp16) lazy-imported on
 *     first use. The model binary (~tens of MB) is fetched once from the
 *     vendor CDN and cached by the browser; the image itself is segmented
 *     in this tab and never uploaded.
 *  2. Solid-color key: pure canvas math. Corner patches are sampled to
 *     guess the key color, a tolerance slider with a soft alpha ramp does
 *     the rest — instant, zero downloads, ideal for green screens and
 *     white product shots.
 *
 * Result flow extras (remove.bg parity): a before/after compare slider (a
 * labeled range input drives a clip-path divider between original and
 * result), background replacement (transparent / solid colors / custom
 * color, plus a blurred-original backdrop — all composited on a canvas,
 * no model re-run) and three generated sample scenes so first-time users
 * can try the tool without a photo.
 *
 * Live proof: in solid-key mode the cutout re-keys itself (debounced) as
 * the color/tolerance change, and the finished cutout survives AI↔key
 * mode switches instead of being wiped.
 *
 * SSR rules respected: no window/screen/navigator during render; engine
 * loads happen inside async event handlers only.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronsLeftRight, Download, Eraser, ImagePlus, RotateCcw, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

/* ---------------------------------- types --------------------------------- */

type Mode = 'ai' | 'key'

type Phase = 'idle' | 'engine' | 'processing' | 'done' | 'error'

const IDLE_STATUS: Record<Mode, string> = {
  ai: 'Model not loaded. It fetches on first use (~80 MB one-time from the vendor CDN, then cached by the browser).',
  key: 'Pick or auto-sample the key color and set the tolerance; the cutout re-keys automatically as you adjust.',
}

/* -------------------------------- helpers --------------------------------- */

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return [255, 255, 255]
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  return '#' + [r, g, b].map((v) => cl(v).toString(16).padStart(2, '0')).join('')
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not decode this image in the browser.'))
    img.src = url
  })
}

const CHECKER =
  'repeating-conic-gradient(var(--muted) 0% 25%, var(--background) 0% 50%) 0 0 / 16px 16px'

/* Background replacement options (transparent is the default output). 'blur'
   is a pseudo-color: instead of fillRect, the original image is re-drawn
   blurred as the backdrop. */
const BG_SWAPS: Array<{ id: string; label: string; color: string }> = [
  { id: 'transparent', label: 'Transparent', color: 'transparent' },
  { id: 'white', label: 'White', color: '#ffffff' },
  { id: 'black', label: 'Black', color: '#000000' },
  { id: 'red', label: 'Red', color: '#dc2626' },
  { id: 'blurred', label: 'Blur', color: 'blur' },
]

/** Settings that persist under sow-bgremove-settings-v1: the engine choice,
 *  the key color and tolerance, and the background-replacement choice. The
 *  image itself never persists — it is the payload. */
interface BgRemoveSettings {
  mode: Mode
  keyColor: string
  tolerance: number
  bgChoice: string
  bgCustom: string
  bgBlur: number
}

const DEFAULTS: BgRemoveSettings = {
  mode: 'ai',
  keyColor: '#ffffff',
  tolerance: 28,
  bgChoice: 'transparent',
  bgCustom: '#ffffff',
  bgBlur: 12,
}

/* Chip dot fill for a background option: checkerboard for transparent, a
   soft gradient to suggest blur, the color itself otherwise. */
function swatchBackground(id: string, color: string): string {
  if (id === 'transparent') return CHECKER
  if (id === 'blurred') return 'linear-gradient(135deg, #a8a29e, #f5f5f4)'
  return color
}

/* Average color of a w×w patch at (x, y) from a drawn-offscreen canvas. */
function samplePatch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): [number, number, number] {
  const d = ctx.getImageData(Math.max(0, x), Math.max(0, y), w, h).data
  let r = 0
  let g = 0
  let b = 0
  const n = w * h
  for (let i = 0; i < d.length; i += 4) {
    r += d[i]
    g += d[i + 1]
    b += d[i + 2]
  }
  return [r / n, g / n, b / n]
}

type SampleScene = 'balloon' | 'mug' | 'shapes'

const SAMPLE_SCENES: Array<{ id: SampleScene; label: string }> = [
  { id: 'balloon', label: 'Sample 1: balloon' },
  { id: 'mug', label: 'Sample 2: mug' },
  { id: 'shapes', label: 'Sample 3: shapes' },
]

/* Rounded-rect path via arcTo — roundRect() is not available in every
   browser this tool may land in. */
function traceRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/* Soft elliptical contact shadow from a radial gradient — no ctx.filter
   needed, so it renders identically everywhere. */
function drawSoftShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, ry / rx)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
  g.addColorStop(0, `rgba(41, 37, 36, ${alpha})`)
  g.addColorStop(1, 'rgba(41, 37, 36, 0)')
  ctx.fillStyle = g
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2)
  ctx.restore()
}

/* Watermark, kept away from the corners so auto key-sampling stays clean. */
function drawWatermark(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.fillStyle = color
  ctx.textAlign = 'left'
  ctx.font = '700 26px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('SAMPLE IMAGE', 90, 500)
  ctx.font = '400 13px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('generated on this device (not a photo)', 90, 522)
}

/* Scene 1: red balloon on a flat chroma-green wall — the flat corners make
   it the demo scene for the solid-key engine, and the balloon gives the AI
   engine a clear subject. */
function drawBalloonScene(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#22c55e'
  ctx.fillRect(0, 0, 720, 540)

  ctx.fillStyle = '#dc2626'
  ctx.beginPath()
  ctx.ellipse(360, 236, 116, 146, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.beginPath()
  ctx.ellipse(318, 182, 32, 46, -0.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#b91c1c'
  ctx.beginPath()
  ctx.moveTo(360, 380)
  ctx.lineTo(344, 400)
  ctx.lineTo(376, 400)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = '#44403c'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(360, 400)
  ctx.quadraticCurveTo(326, 458, 370, 514)
  ctx.stroke()
}

/* Scene 2: white mug on a soft blue-to-white gradient above a table edge,
   with a soft table shadow — a product-shot style subject/background split. */
function drawMugScene(ctx: CanvasRenderingContext2D): void {
  const sky = ctx.createLinearGradient(0, 0, 0, 540)
  sky.addColorStop(0, '#bfdbfe')
  sky.addColorStop(1, '#f8fafc')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 720, 540)

  /* Tabletop band across the bottom, with a darker front edge. */
  ctx.fillStyle = '#e7e5e4'
  ctx.fillRect(0, 418, 720, 122)
  ctx.fillStyle = '#d6d3d1'
  ctx.fillRect(0, 418, 720, 4)

  drawSoftShadow(ctx, 366, 452, 150, 34, 0.26)

  /* Handle first, so the body overlaps its joint. */
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 18
  ctx.beginPath()
  ctx.arc(455, 335, 52, 0, Math.PI * 2)
  ctx.stroke()

  /* Body: white with a hint of side shading and a thin outline so the
     silhouette stays readable against the pale bottom of the gradient. */
  const body = ctx.createLinearGradient(268, 0, 438, 0)
  body.addColorStop(0, '#ffffff')
  body.addColorStop(0.82, '#f8fafc')
  body.addColorStop(1, '#dbe3ec')
  ctx.fillStyle = body
  traceRoundedRect(ctx, 268, 232, 170, 216, 14)
  ctx.fill()
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.6)'
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)'
  ctx.beginPath()
  ctx.ellipse(353, 240, 76, 9, 0, 0, Math.PI * 2)
  ctx.fill()
}

/* Scene 3: a small still life — muted circle, triangle and rounded square
   resting on an implied surface over a warm beige backdrop. */
function drawShapesScene(ctx: CanvasRenderingContext2D): void {
  const bg = ctx.createLinearGradient(0, 0, 0, 540)
  bg.addColorStop(0, '#efe4d3')
  bg.addColorStop(1, '#e3d2b8')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 720, 540)

  drawSoftShadow(ctx, 224, 458, 112, 24, 0.2)
  ctx.fillStyle = '#bf6b5d'
  ctx.beginPath()
  ctx.ellipse(220, 350, 105, 105, 0, 0, Math.PI * 2)
  ctx.fill()

  drawSoftShadow(ctx, 430, 460, 120, 22, 0.2)
  ctx.fillStyle = '#7f9070'
  ctx.beginPath()
  ctx.moveTo(430, 245)
  ctx.lineTo(535, 455)
  ctx.lineTo(325, 455)
  ctx.closePath()
  ctx.fill()

  drawSoftShadow(ctx, 598, 460, 82, 20, 0.2)
  ctx.fillStyle = '#6e7f9b'
  traceRoundedRect(ctx, 540, 352, 110, 106, 16)
  ctx.fill()
}

/* Sample images: small scenes drawn on a canvas at request time (same trick
 * as the meme tool). The balloon's flat chroma-green wall demos the solid-key
 * engine (corner sampling locks onto it); the mug and the shapes still life
 * have softer, photo-style edges for the AI engine to bite on. Watermarked
 * so nobody mistakes them for photos. Returns a PNG File, or null when
 * canvas 2D is unavailable. */
async function buildSampleFile(scene: SampleScene): Promise<File | null> {
  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 540
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  if (scene === 'balloon') drawBalloonScene(ctx)
  else if (scene === 'mug') drawMugScene(ctx)
  else drawShapesScene(ctx)

  drawWatermark(ctx, scene === 'balloon' ? 'rgba(255, 255, 255, 0.55)' : 'rgba(68, 64, 60, 0.6)')

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) return null
  return new File([blob], `sample-${scene}.png`, { type: 'image/png' })
}

/* -------------------------------- component ------------------------------- */

export function BgRemoveTool() {
  // Settings memory (sow-bgremove-settings-v1): engine, key color, tolerance
  // and background choice restore on reopen. The file, its URL and the
  // cutout stay in useState/refs — payload, not panel.
  const [settings, set] = useToolSettings<BgRemoveSettings>('bgremove', DEFAULTS)
  const { mode, keyColor, tolerance, bgChoice, bgCustom, bgBlur } = settings
  const [file, setFile] = useState<File | null>(null)
  const [srcUrl, setSrcUrl] = useState<string | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [statusText, setStatusText] = useState<string>(IDLE_STATUS.ai)
  const [compare, setCompare] = useState(50)
  const [compositeUrl, setCompositeUrl] = useState<string | null>(null)
  const [compositeBlob, setCompositeBlob] = useState<Blob | null>(null)
  const [bgSwapState, setBgSwapState] = useState<'idle' | 'working' | 'ready' | 'failed'>('idle')
  // True while a solid-key run is in flight: drives the "Updating cutout…"
  // chip by the compare layer while the previous cutout stays on screen.
  const [keyPending, setKeyPending] = useState(false)
  const compositeUrlRef = useRef<string | null>(null)

  const fileRef = useRef<File | null>(null)
  const srcUrlRef = useRef<string | null>(null)
  // Mirror of the phase-derived busy flag, readable inside run guards and
  // the debounce timer without making the run callbacks depend on phase
  // state (which would re-arm the auto re-run on every phase flip).
  const busyRef = useRef(false)
  // Incremented on every accepted file; engine runs capture it and discard
  // their completion when a newer file has taken over.
  const fileGenRef = useRef(0)
  // Set when the user hand-picks a key color; auto-sampling on new files
  // then stops overwriting it. The explicit Sample-corners button passes
  // force and always samples — an explicit action wins.
  const userPickedColorRef = useRef(false)
  // Parameters of the most recently STARTED key run; the debounced auto
  // re-run skips itself when these exact parameters are already covered.
  const lastKeySigRef = useRef<string | null>(null)
  // Engine work parked while a run held the busy flag; the run's finally
  // re-dispatches it. pendingAiRef holds the latest committed-but-unrun
  // image with the generation it was committed under (dropping or pasting
  // mid-run used to discard it silently), and pendingKeySigRef holds the
  // signature the auto-kick effect computed for a tolerance or key-color
  // change whose retries gave up mid-run.
  const pendingAiRef = useRef<{ file: File; gen: number } | null>(null)
  const pendingKeySigRef = useRef<string | null>(null)
  /* runKey and runAi hand parked work to each other (a finishing key run
     re-dispatches a parked image, a finishing AI run re-kicks a parked key
     signature). The indirection refs carry that mutual recursion without a
     use-before-declaration cycle between the two useCallbacks. */
  const runAiRef = useRef<((f: File) => Promise<void>) | null>(null)
  const runKeyRef = useRef<((color: string, tol: number) => Promise<void>) | null>(null)
  /* Read-and-clear for the parked image. Going through a function (instead of
     touching the ref inline) keeps TypeScript's flow analysis from wrongly
     narrowing .current to null inside the run functions' finally blocks. */
  const takePendingAi = () => {
    const p = pendingAiRef.current
    pendingAiRef.current = null
    return p
  }

  /* Object URLs: revoke the previous value when replaced, and on unmount. */
  useEffect(() => {
    return () => {
      if (srcUrl) URL.revokeObjectURL(srcUrl)
    }
  }, [srcUrl])
  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl)
    }
  }, [resultUrl])
  useEffect(() => {
    return () => {
      if (compositeUrlRef.current) URL.revokeObjectURL(compositeUrlRef.current)
    }
  }, [])

  /* Bake the cutout over the chosen background — an extra output; the
     transparent PNG itself is never modified, and the model never runs
     again. Solid colors are fillRect; Blur re-draws the original image,
     blurred, as the backdrop instead. No synchronous setState here: the
     immediate transitions go through a setTimeout(0) probe (cleared on
     cleanup), and the rest land after awaits. */
  useEffect(() => {
    if (bgChoice === 'transparent' || !resultBlob || !resultUrl) {
      if (compositeUrlRef.current) {
        URL.revokeObjectURL(compositeUrlRef.current)
        compositeUrlRef.current = null
      }
      const clear = setTimeout(() => {
        setCompositeBlob(null)
        setCompositeUrl(null)
        setBgSwapState('idle')
      }, 0)
      return () => clearTimeout(clear)
    }
    let alive = true
    const kick = setTimeout(() => setBgSwapState('working'), 0)
    void (async () => {
      try {
        const img = await loadImage(resultUrl)
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.')
        if (bgChoice === 'blur') {
          /* Backdrop: the ORIGINAL image, scaled to the cutout's dims and
             blurred with ctx.filter, then the sharp cutout on top. The
             draw is overscanned by the blur radius so the smear does not
             fade to nothing at the frame. */
          const src = srcUrlRef.current
          if (!src) throw new Error('The original image is missing, so the backdrop cannot be blurred.')
          if (!('filter' in ctx)) throw new Error('This browser does not support canvas filters, so the backdrop cannot be blurred.')
          const orig = await loadImage(src)
          const r = Math.ceil(bgBlur)
          ctx.filter = `blur(${bgBlur}px)`
          ctx.drawImage(orig, -r, -r, canvas.width + r * 2, canvas.height + r * 2)
          ctx.filter = 'none'
        } else {
          ctx.fillStyle = bgChoice
          ctx.fillRect(0, 0, canvas.width, canvas.height)
        }
        ctx.drawImage(img, 0, 0)
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
        if (!alive || !blob) return
        if (compositeUrlRef.current) URL.revokeObjectURL(compositeUrlRef.current)
        const url = URL.createObjectURL(blob)
        compositeUrlRef.current = url
        setCompositeBlob(blob)
        setCompositeUrl(url)
        setBgSwapState('ready')
      } catch {
        /* compositing is best-effort; the transparent PNG stays available */
        if (alive) setBgSwapState('failed')
      }
    })()
    return () => {
      alive = false
      clearTimeout(kick)
    }
  }, [bgChoice, bgBlur, resultBlob, resultUrl])

  const busy = phase === 'engine' || phase === 'processing'

  /* The status line initializes with the AI engine's idle text, but the
     persisted engine may restore as solid-key after mount (settings land in
     a deferred task). This corrects an UNTOUCHED idle line to match the
     restored engine — a custom line ("Cutout from the previous engine is
     still shown…", a run's result, an error) is never rewritten. */
  useEffect(() => {
    if (phase !== 'idle') return
    const t = window.setTimeout(() => {
      setStatusText((cur) => (cur === IDLE_STATUS.ai || cur === IDLE_STATUS.key ? IDLE_STATUS[mode] : cur))
    }, 0)
    return () => window.clearTimeout(t)
  }, [mode, phase])

  const downloadName = useMemo(() => {
    const base = (file?.name ?? 'image').replace(/\.[^.]+$/, '')
    return `${base}-cutout.png`
  }, [file])

  /* Composite filename reflects the chosen background: preset colors use
     their name (-on-white), custom colors fall back to the hex (-on-336699). */
  const swapName = useMemo(() => {
    const base = (file?.name ?? 'image').replace(/\.[^.]+$/, '')
    const hit = BG_SWAPS.find((s) => s.color === bgChoice)
    const tag = hit ? hit.id : bgChoice.replace('#', '')
    return `${base}-on-${tag}.png`
  }, [file, bgChoice])

  /* Human name of the chosen background, for status and download labels. */
  const bgLabel = useMemo(() => {
    const hit = BG_SWAPS.find((s) => s.color === bgChoice)
    if (!hit) return bgChoice
    return hit.id === 'blurred' ? 'blurred' : hit.label.toLowerCase()
  }, [bgChoice])

  /* The compare layer and the main download follow the background choice: a
     ready composite takes over; Transparent (or a failed composite) falls
     back to the untouched alpha cutout. */
  const showComposite = bgChoice !== 'transparent' && bgSwapState === 'ready'

  const setResult = useCallback((blob: Blob) => {
    setResultBlob(blob)
    setResultUrl(URL.createObjectURL(blob))
  }, [])

  /* ------------------------------ solid-key ------------------------------ */

  const sampleCorners = useCallback(async (url: string, opts?: { force?: boolean }) => {
    /* Auto-sampling (new file) must not clobber a hand-picked key color;
       the explicit Sample-corners button passes force and always samples. */
    if (!opts?.force && userPickedColorRef.current) return
    try {
      const img = await loadImage(url)
      const scale = Math.min(1, 320 / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(4, Math.round(img.naturalWidth * scale))
      const h = Math.max(4, Math.round(img.naturalHeight * scale))
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.drawImage(img, 0, 0, w, h)
      const pw = Math.max(2, Math.round(w * 0.05))
      const ph = Math.max(2, Math.round(h * 0.05))
      const corners: Array<[number, number, number]> = [
        samplePatch(ctx, 0, 0, pw, ph),
        samplePatch(ctx, w - pw, 0, pw, ph),
        samplePatch(ctx, 0, h - ph, pw, ph),
        samplePatch(ctx, w - pw, h - ph, pw, ph),
      ]
      const avg = corners.reduce(
        (acc, c2) => [acc[0] + c2[0] / 4, acc[1] + c2[1] / 4, acc[2] + c2[2] / 4] as [number, number, number],
        [0, 0, 0] as [number, number, number],
      )
      set({ keyColor: rgbToHex(avg[0], avg[1], avg[2]) })
    } catch {
      /* sampling is best-effort; the manual color input remains */
    }
  }, [set])

  const runKey = useCallback(
    async (color: string, tol: number) => {
      const f = fileRef.current
      const url = srcUrlRef.current
      const gen = fileGenRef.current
      if (!f || !url || busyRef.current) return
      busyRef.current = true
      lastKeySigRef.current = `${gen}|${color}|${tol}`
      setPhase('processing')
      setKeyPending(true)
      setStatusText('Keying out the background on canvas…')
      try {
        const img = await loadImage(url)
        const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight))
        const w = Math.max(1, Math.round(img.naturalWidth * scale))
        const h = Math.max(1, Math.round(img.naturalHeight * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.')
        ctx.drawImage(img, 0, 0, w, h)
        const data = ctx.getImageData(0, 0, w, h)
        const px = data.data
        const [kr, kg, kb] = hexToRgb(color)
        /* Soft two-threshold alpha ramp: fully out at t0, fully kept at t1. */
        const t0 = tol * 2.2
        const t1 = t0 + 26
        for (let i = 0; i < px.length; i += 4) {
          const dr = px[i] - kr
          const dg = px[i + 1] - kg
          const db = px[i + 2] - kb
          const d = Math.sqrt(dr * dr + dg * dg + db * db)
          if (d <= t0) px[i + 3] = 0
          else if (d < t1) px[i + 3] = Math.round(((d - t0) / (t1 - t0)) * 255)
        }
        ctx.putImageData(data, 0, 0)
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
        if (!blob) throw new Error('PNG encoding failed in this browser.')
        /* A newer file took over while this run was in flight — discard the
           stale cutout instead of pasting it under the wrong image. */
        if (gen !== fileGenRef.current) return
        setResult(blob)
        setPhase('done')
        setStatusText(`Done: ${formatBytes(f.size)} in, ${formatBytes(blob.size)} out (transparent PNG).`)
      } catch (err) {
        if (gen !== fileGenRef.current) return
        setPhase('error')
        setStatusText(err instanceof Error ? err.message : 'Keying failed.')
      } finally {
        busyRef.current = false
        setKeyPending(false)
        /* The engine just freed: re-kick whatever was parked mid-run — a
           tolerance or key-color change parked after the auto-kick retries
           gave up re-keys with its own parameters (skipped when this run
           already covered that signature), and an image parked by AI
           intake starts here. */
        const queuedAi = takePendingAi()
        const pendingSig = pendingKeySigRef.current
        pendingKeySigRef.current = null
        if (queuedAi) {
          void runAiRef.current?.(queuedAi.file)
        } else if (pendingSig && pendingSig !== lastKeySigRef.current) {
          const parts = pendingSig.split('|')
          const pColor = parts[1] ?? ''
          const pTol = Number(parts[2])
          if (pColor && Number.isFinite(pTol)) void runKeyRef.current?.(pColor, pTol)
        }
      }
    },
    [setResult],
  )

  /* -------------------------------- AI mode ------------------------------ */

  const runAi = useCallback(
    async (f: File) => {
      const gen = fileGenRef.current
      if (busyRef.current) return
      // This run owns the intake queue slot — anything parked before is
      // either this same file or superseded by it.
      pendingAiRef.current = null
      busyRef.current = true
      setPhase('engine')
      setStatusText('Fetching the segmentation model (one-time download, cached by the browser…)')
      try {
        const mod = await import('@imgly/background-removal')
        const blob = await mod.removeBackground(f, {
          model: 'isnet_fp16',
          output: { format: 'image/png' },
          progress: (key: string, cur: number, tot: number) => {
            if (key.startsWith('fetch')) {
              setStatusText(`Downloading model: ${formatBytes(cur)} / ${formatBytes(tot)}`)
            } else {
              setStatusText('Segmenting on your CPU; this can take a few seconds per megapixel…')
            }
          },
        })
        if (gen !== fileGenRef.current) return
        setResult(blob)
        setPhase('done')
        setStatusText(`Done: ${formatBytes(f.size)} in, ${formatBytes(blob.size)} out (transparent PNG).`)
      } catch (err) {
        if (gen !== fileGenRef.current) return
        setPhase('error')
        setStatusText(
          err instanceof Error
            ? `${err.message}. If the model failed to download, solid-key mode works without it.`
            : 'The AI engine failed to load. Solid-key mode works without any download.',
        )
      } finally {
        busyRef.current = false
        /* Work parked while this run held the engine: a newer committed
           image (its generation differs) starts now; otherwise a key
           signature parked by a mid-run tolerance or color tweak re-keys. */
        const queuedAi = takePendingAi()
        const pendingSig = pendingKeySigRef.current
        pendingKeySigRef.current = null
        if (queuedAi && queuedAi.gen !== gen) {
          void runAiRef.current?.(queuedAi.file)
        } else if (pendingSig && pendingSig !== lastKeySigRef.current) {
          const parts = pendingSig.split('|')
          const pColor = parts[1] ?? ''
          const pTol = Number(parts[2])
          if (pColor && Number.isFinite(pTol)) void runKeyRef.current?.(pColor, pTol)
        }
      }
    },
    [setResult],
  )

  /* Keep the dispatch refs pointed at the latest callbacks. */
  useEffect(() => {
    runAiRef.current = runAi
    runKeyRef.current = runKey
  }, [runAi, runKey])

  /* Key-mode auto re-run: 300 ms after the last change to the mode, key
     color, tolerance or loaded file, re-key on canvas so the compare layer
     proves every tweak live. All state changes happen inside the timeout
     callback or inside the async run — never directly in the effect body.
     If a run is still in flight, the kick retries for ~3 s and then parks
     the change's signature — the run's finally re-keys it, so a tweak made
     during a long run is applied instead of dropped. AI mode deliberately
     never auto-runs: the one-time model download is too large to start
     without an explicit action. */
  useEffect(() => {
    if (mode !== 'key' || !file) return
    let timer = 0
    let tries = 0
    const kick = () => {
      timer = window.setTimeout(() => {
        const sig = `${fileGenRef.current}|${keyColor}|${tolerance}`
        if (busyRef.current) {
          if (tries < 10) {
            tries += 1
            kick()
            return
          }
          /* Retries exhausted mid-run: park this signature for the run's
             finally — unless the in-flight run already covers it (the
             tweak was reverted), in which case a parked one is stale. */
          if (lastKeySigRef.current === sig) {
            pendingKeySigRef.current = null
          } else {
            pendingKeySigRef.current = sig
          }
          return
        }
        if (lastKeySigRef.current === sig) return
        void runKey(keyColor, tolerance)
      }, 300)
    }
    kick()
    return () => window.clearTimeout(timer)
  }, [mode, keyColor, tolerance, file, runKey])

  /* ------------------------------ file intake ---------------------------- */

  const handleFiles = useCallback(
    (files: File[]) => {
      const f = files[0]
      if (!f) return
      if (!f.type.startsWith('image/')) {
        setPhase('error')
        setStatusText('That file is not an image. Drop a PNG, JPEG, WebP or similar.')
        return
      }
      fileGenRef.current += 1
      fileRef.current = f
      setFile(f)
      const url = URL.createObjectURL(f)
      srcUrlRef.current = url
      setSrcUrl(url)
      setResultBlob(null)
      setResultUrl(null)
      setPhase('idle')
      setStatusText(IDLE_STATUS[mode])
      if (mode === 'ai') {
        if (busyRef.current) {
          /* An AI run holds the engine: park the file so that run's finally
             starts it — the busy guard in runAi would otherwise drop it
             silently, and "Model not loaded" would be a lie mid-run. */
          pendingAiRef.current = { file: f, gen: fileGenRef.current }
          setStatusText('An AI run is already in flight. This image is queued and starts when it finishes.')
        } else {
          void runAi(f)
        }
      } else {
        void sampleCorners(url)
      }
    },
    [mode, runAi, sampleCorners],
  )

  /* Try-a-sample: draw the chosen demo scene here, then feed it through the
     regular intake path so the sample exercises exactly what a dropped file
     would (object URL, auto engine run, corner sampling). Event-handler only
     — it must never auto-run on mount, or it would kick off the model
     download. */
  const loadSample = useCallback(
    (scene: SampleScene) => {
      void (async () => {
        const f = await buildSampleFile(scene)
        if (!f) {
          setPhase('error')
          setStatusText('Canvas is unavailable in this browser, so the sample cannot be drawn.')
          return
        }
        handleFiles([f])
      })()
    },
    [handleFiles],
  )

  const switchMode = useCallback(
    (next: Mode) => {
      if (next === mode) return
      set({ mode: next })
      setPhase('idle')
      /* Parked engine work belongs to the mode it was parked in — the
         toggle is explicit intent, so drop it. (Key mode re-keys the
         loaded file on its own; AI mode runs only on a new intake.) */
      pendingAiRef.current = null
      pendingKeySigRef.current = null
      /* The cutout is engine-agnostic — it stays visible across the toggle
         instead of being destroyed. Only the status text changes, and it
         says honestly what will replace the cutout and when. */
      setStatusText(
        resultBlob
          ? next === 'key'
            ? 'Cutout from the previous engine is still shown. Adjust the key color or tolerance and the key engine re-keys automatically.'
            : 'Cutout from the previous engine is still shown. Loading a file or a sample re-runs the AI engine.'
          : IDLE_STATUS[next],
      )
    },
    [mode, resultBlob, set],
  )

  /* Paste-from-clipboard support (Ctrl+V pastes a screenshot straight in). */
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const f = item.getAsFile()
          if (f) {
            handleFiles([f])
            e.preventDefault()
            break
          }
        }
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [handleFiles])

  /* -------------------------------- render ------------------------------- */

  return (
    <div className="flex flex-col gap-4" data-testid="bg-root">
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <div
          className="flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit"
          role="group"
          aria-label="Removal engine"
        >
          <Button
            variant={mode === 'ai' ? 'default' : 'ghost'}
            size="sm"
            className="min-h-[44px] rounded-full"
            onClick={() => switchMode('ai')}
            data-testid="bg-mode-ai"
            aria-pressed={mode === 'ai'}
          >
            <Wand2 className="mr-1 h-4 w-4" aria-hidden="true" /> AI cutout
          </Button>
          <Button
            variant={mode === 'key' ? 'default' : 'ghost'}
            size="sm"
            className="min-h-[44px] rounded-full"
            onClick={() => switchMode('key')}
            data-testid="bg-mode-key"
            aria-pressed={mode === 'key'}
          >
            <Eraser className="mr-1 h-4 w-4" aria-hidden="true" /> Solid-color key
          </Button>
        </div>

        <div>
          <Label htmlFor="bg-file">Image to cut out</Label>
          <Input
            id="bg-file"
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(e) => handleFiles(Array.from(e.target.files ?? []))}
            data-testid="bg-file-input"
            className="mt-1 cursor-pointer"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            PNG, JPEG or WebP. Drag a file onto the picker or paste with Ctrl+V. The image is processed in this tab, never uploaded
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Generated sample images">
            {SAMPLE_SCENES.map((s) => (
              <Button
                key={s.id}
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px]"
                onClick={() => loadSample(s.id)}
                disabled={busy}
                data-testid={`bg-sample-${s.id}`}
              >
                {s.label}
              </Button>
            ))}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Each sample is a small scene drawn on a canvas in this tab: a balloon on chroma green, a white mug on a blue gradient, a still life on beige. No download, no photo needed.
          </p>
        </div>

        {mode === 'ai' ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted px-3 py-2" data-testid="bg-ai-note">
            <ImagePlus className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-sm text-muted-foreground">
              AI mode segments people, products and pets on your CPU with an ISNet model. The one-time model
              download comes from the vendor CDN; the image itself never leaves this device.
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-lg border px-3 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <Label htmlFor="bg-key-color">Key color</Label>
              <input
                id="bg-key-color"
                type="color"
                value={keyColor}
                onChange={(e) => {
                  set({ keyColor: e.target.value })
                  userPickedColorRef.current = true
                }}
                data-testid="bg-key-color"
                className="h-11 w-14 cursor-pointer rounded border border-border bg-background"
              />
              <Button
                size="sm"
                variant="outline"
                className="min-h-[44px] border-border"
                onClick={() => {
                  if (srcUrlRef.current) void sampleCorners(srcUrlRef.current, { force: true })
                }}
                disabled={busy || !srcUrl}
                data-testid="bg-resample"
              >
                <RotateCcw className="mr-1 h-4 w-4" aria-hidden="true" /> Sample corners
              </Button>
            </div>
            <div>
              <Label htmlFor="bg-tolerance">Tolerance ({tolerance})</Label>
              <input
                id="bg-tolerance"
                type="range"
                min={2}
                max={80}
                value={tolerance}
                onChange={(e) => set({ tolerance: Number(e.target.value) })}
                data-testid="bg-tolerance"
                className="mt-2 w-full cursor-pointer accent-primary"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Low tolerance keeps more near-key pixels; high tolerance eats softer edges. A soft alpha ramp
                blends the boundary so cutouts do not look shredded.
              </p>
            </div>
            <Button
              onClick={() => void runKey(keyColor, tolerance)}
              disabled={busy || !file}
              className="min-h-[44px]"
              data-testid="bg-apply"
            >
              <Eraser className="mr-1 h-4 w-4" aria-hidden="true" /> Remove background
            </Button>
          </div>
        )}

        <p className="text-sm text-muted-foreground" data-testid="bg-ai-status" aria-live="polite">
          {busy ? <span className="mr-1 inline h-3.5 w-3.5 animate-spin rounded-full border-2 border-border border-t-primary align-[-2px]" aria-hidden="true" /> : null}
          {statusText}
        </p>

        {phase === 'error' ? (
          <div className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-testid="bg-error">
            {statusText}
          </div>
        ) : null}
      </div>

      {srcUrl ? (
        <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor="bg-compare">Compare by dragging the slider: original on the left, cutout on the right</Label>
              {keyPending ? (
                <span
                  aria-live="polite"
                  data-testid="bg-key-updating"
                  className="inline-flex items-center gap-1.5 rounded-full border bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground"
                >
                  <span className="inline h-3 w-3 animate-spin rounded-full border-2 border-border border-t-primary" aria-hidden="true" />
                  Updating cutout…
                </span>
              ) : null}
            </div>
            <div className="relative mt-2 overflow-hidden rounded-lg border" data-testid="bg-compare">
              <img src={srcUrl} alt="Original image" className="block w-full" data-testid="bg-src-img" />
              {resultUrl ? (
                <>
                  <img
                    src={showComposite && compositeUrl ? compositeUrl : resultUrl}
                    alt={showComposite ? 'Cutout composited on the selected background' : 'Background removed'}
                    className="absolute inset-0 h-full w-full object-cover"
                    style={{ clipPath: `inset(0 0 0 ${compare}%)`, background: CHECKER }}
                    data-testid="bg-result-img"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_color-mix(in_oklch,var(--foreground)_35%,transparent)]"
                    style={{ left: `${compare}%` }}
                    data-testid="bg-compare-divider"
                  >
                    <span className="absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-white/95 shadow-sm">
                      <ChevronsLeftRight className="h-4 w-4 text-foreground" />
                    </span>
                  </div>
                </>
              ) : null}
            </div>
            <input
              id="bg-compare"
              type="range"
              min={0}
              max={100}
              value={compare}
              onChange={(e) => setCompare(Number(e.target.value))}
              aria-label="Compare before and after"
              className="mt-2 w-full cursor-pointer accent-primary"
              data-testid="bg-compare-slider"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Left of the divider shows the original; right of it shows the cutout
              {showComposite ? ' with the chosen background baked in' : ' over the checkerboard'}.
            </p>
          </div>

          {resultBlob && resultUrl ? (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-positive/40 bg-positive/10 px-3 py-2" data-testid="bg-result-card">
              <span className="text-sm text-positive" data-testid="bg-size-note">
                {showComposite && compositeBlob
                  ? `PNG with a ${bgLabel} background ready: ${formatBytes(compositeBlob.size)}${file ? ` (from ${formatBytes(file.size)})` : ''}.`
                  : `Transparent PNG ready: ${formatBytes(resultBlob.size)}${file ? ` (from ${formatBytes(file.size)})` : ''}. PNG keeps the alpha channel; JPEG cannot.`}
              </span>
              <a
                href={showComposite && compositeUrl ? compositeUrl : resultUrl}
                download={showComposite ? swapName : downloadName}
                data-testid="bg-download"
                className="inline-flex min-h-[44px] items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Download className="mr-1 h-4 w-4" aria-hidden="true" />
                {showComposite ? `Download PNG, ${bgLabel} background` : 'Download PNG'}
              </a>
              {showComposite ? (
                <a
                  href={resultUrl}
                  download={downloadName}
                  data-testid="bg-download-transparent"
                  className="inline-flex min-h-[44px] items-center rounded-md border border-positive/40 bg-background px-4 text-sm font-medium text-foreground hover:bg-accent"
                >
                  <Download className="mr-1 h-4 w-4" aria-hidden="true" /> Download transparent PNG
                </a>
              ) : null}
            </div>
          ) : null}

          {resultBlob && resultUrl ? (
            <div className="rounded-lg border p-3" data-testid="bg-bgswap">
              <p className="text-sm font-medium">Background</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Bake a flat color, or a blurred copy of the original, under the cutout on a canvas; the preview above updates live and the download buttons follow this choice. Compositing reuses the finished cutout; the model never runs again.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Background replacement">
                {BG_SWAPS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={bgChoice === s.color}
                    onClick={() => {
                      set({ bgChoice: s.color })
                      if (/^#[0-9a-f]{6}$/i.test(s.color)) set({ bgCustom: s.color })
                    }}
                    data-testid={`bg-bgswap-${s.id}`}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors ${
                      bgChoice === s.color
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-foreground hover:bg-accent'
                    }`}
                  >
                    <span
                      className="size-4 rounded-full border border-border"
                      style={{ background: swatchBackground(s.id, s.color) }}
                      aria-hidden="true"
                    />
                    {s.label}
                  </button>
                ))}
                <div className="flex items-center gap-2">
                  <Label htmlFor="bg-bgswap-custom">Custom</Label>
                  <input
                    id="bg-bgswap-custom"
                    type="color"
                    value={bgCustom}
                    onChange={(e) => {
                      set({ bgCustom: e.target.value, bgChoice: e.target.value })
                    }}
                    data-testid="bg-bgswap-custom"
                    aria-label="Custom background color"
                    className="h-11 w-12 cursor-pointer rounded border border-border bg-background"
                  />
                  <Input
                    id="bg-bgswap-hex"
                    type="text"
                    value={bgCustom}
                    onChange={(e) => {
                      const v = e.target.value
                      set({ bgCustom: v })
                      const m = /^#?([0-9a-f]{6})$/i.exec(v.trim())
                      if (m) set({ bgChoice: `#${m[1].toLowerCase()}` })
                    }}
                    placeholder="#336699"
                    aria-label="Custom background color as hex"
                    data-testid="bg-bgswap-hex"
                    spellCheck={false}
                    className="h-11 w-28 text-base md:text-sm"
                  />
                </div>
              </div>
              {bgChoice === 'blur' ? (
                <div className="mt-3" data-testid="bg-bgswap-blur">
                  <Label htmlFor="bg-blur-strength">Blur strength ({bgBlur} px)</Label>
                  <input
                    id="bg-blur-strength"
                    type="range"
                    min={2}
                    max={40}
                    step={1}
                    value={bgBlur}
                    onChange={(e) => set({ bgBlur: Number(e.target.value) })}
                    aria-label="Background blur strength"
                    data-testid="bg-blur-strength"
                    className="mt-2 w-full cursor-pointer accent-primary"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    The backdrop is the original image, blurred on this device; the subject stays sharp. The frame crops in by the blur radius so the smear does not fade at the edges.
                  </p>
                </div>
              ) : null}
              {bgChoice === 'transparent' ? (
                <p className="mt-2 text-xs text-muted-foreground" data-testid="bg-bgswap-idle">
                  Transparent for now. The cutout keeps its alpha channel and the main download exports it as-is. Pick a swatch or a custom color to composite one.
                </p>
              ) : bgSwapState === 'ready' && compositeUrl ? (
                <div className="mt-3 flex flex-wrap items-center gap-3" data-testid="bg-bgswap-result">
                  <img
                    src={compositeUrl}
                    alt={bgChoice === 'blur' ? 'Cutout composited on the blurred original backdrop' : 'Cutout composited on the selected solid background'}
                    className="h-20 w-20 rounded border object-cover"
                    data-testid="bg-bgswap-preview"
                  />
                  <div className="min-w-0">
                    <p className="text-sm text-foreground" data-testid="bg-bgswap-note">
                      Composite ready: {formatBytes(compositeBlob?.size ?? 0)} PNG. The main download now exports this version; “Download transparent PNG” next to it still gets the alpha cutout.
                    </p>
                    <a
                      href={compositeUrl}
                      download={swapName}
                      data-testid="bg-bgswap-download"
                      className="mt-1 inline-flex min-h-[44px] items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      <Download className="mr-1 h-4 w-4" aria-hidden="true" /> {bgChoice === 'blur' ? 'Download blurred PNG' : 'Download color PNG'}
                    </a>
                  </div>
                </div>
              ) : bgSwapState === 'failed' ? (
                <p className="mt-2 text-xs text-destructive" data-testid="bg-bgswap-failed" aria-live="polite">
                  Compositing failed in this browser; the transparent cutout is unaffected. Try another background or stay on Transparent.
                </p>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground" data-testid="bg-bgswap-working" aria-live="polite">
                  {bgChoice === 'blur' ? 'Blurring the original backdrop under the cutout…' : 'Compositing the color under the cutout…'}
                </p>
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      <PrivacyStrip detail="Both engines run in this tab: the solid-key math is plain canvas code, and the AI model (fetched once from the vendor CDN) segments locally. Your image is never uploaded; there is no upload code on this page. Your engine, key and background settings stay in this browser (sow-bgremove-settings-v1); your image never does." />
    </div>
  )
}

export default BgRemoveTool
