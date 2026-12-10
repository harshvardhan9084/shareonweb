'use client'

// QR Studio — link / text / Wi-Fi / contact card / UPI / email / phone QR codes with
// logo embedding, error-correction guidance, contrast checking and CSV-style
// batch export. Everything renders locally with the `qrcode` library; the
// encoded payload is always shown so you can verify before you print.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Check, Download, Eraser, FileArchive, FileCode2, Loader2, Maximize2, TriangleAlert, ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { QrScanPanel } from '@/components/instant/qr-scan-panel'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Kind = 'link' | 'text' | 'wifi' | 'vcard' | 'upi' | 'email' | 'phone' | 'scan'
type Ecc = 'L' | 'M' | 'Q' | 'H'

const KINDS: Array<[Kind, string]> = [
  ['link', 'Link'],
  ['text', 'Text'],
  ['wifi', 'Wi-Fi'],
  ['vcard', 'Contact card'],
  ['upi', 'UPI'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['scan', 'Scan'],
]

const ECC_NOTE: Record<Ecc, string> = {
  L: '7% damage tolerable',
  M: '15% damage tolerable',
  Q: '25% — minimum for logos',
  H: '30% — best for logos',
}

// Foreground presets — black first (the scanner-safest default), then the
// muted darks. These are user data (what the printed modules look like), not
// UI chrome, so a black default here is the honest choice.
const FG_SWATCHES = ['#000000', '#1c1917', '#0e3a30', '#14532d', '#800000', '#7c2d12', '#701a75', '#57534e']
const BG_SWATCHES = ['#ffffff', '#fefce8', '#f0fdf4', '#fdf2f8']

// Present mode — one projector-scale code on a plain white surface. The
// margin is generous (quiet zone beyond the encoded one) so the modules stay
// readable from across a room.
const PRESENT_MARGIN = 48

function presentSide(minViewport: number): number {
  return Math.max(160, minViewport - PRESENT_MARGIN * 2)
}

/* ------------------------------- escaping --------------------------------- */

function wifiEscape(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/([;,:"])/g, '\\$1')
}

function vcardEscape(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1')
}

function wifiPayload(ssid: string, password: string, encryption: 'WPA' | 'WEP' | 'nopass', hidden: boolean): string {
  const parts = [`WIFI:T:${encryption}`, `S:${wifiEscape(ssid)}`]
  if (encryption !== 'nopass') parts.push(`P:${wifiEscape(password)}`)
  if (hidden) parts.push('H:true')
  return `${parts.join(';')};`
}

function vcardPayload(fields: {
  name: string
  org: string
  title: string
  phone: string
  email: string
  url: string
  address: string
  note: string
}): string {
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${vcardEscape(fields.name)}`,
    `N:${vcardEscape(fields.name)}`,
    fields.org ? `ORG:${vcardEscape(fields.org)}` : '',
    fields.title ? `TITLE:${vcardEscape(fields.title)}` : '',
    fields.phone ? `TEL;TYPE=CELL:${vcardEscape(fields.phone)}` : '',
    fields.email ? `EMAIL:${vcardEscape(fields.email)}` : '',
    fields.url ? `URL:${vcardEscape(fields.url)}` : '',
    fields.address ? `ADR;TYPE=WORK:;;${vcardEscape(fields.address)}` : '',
    fields.note ? `NOTE:${vcardEscape(fields.note)}` : '',
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\n')
}

function upiPayload(pa: string, pn: string, am: string, tn: string): string {
  const params = [`pa=${encodeURIComponent(pa)}`, `pn=${encodeURIComponent(pn)}`]
  if (am.trim() !== '') params.push(`am=${encodeURIComponent(am)}`, 'cu=INR')
  if (tn.trim() !== '') params.push(`tn=${encodeURIComponent(tn)}`)
  return `upi://pay?${params.join('&')}`
}

/* ------------------------------- contrast --------------------------------- */

function relLuminance(hex: string): number {
  const m = hex.replace('#', '')
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m.slice(0, 6)
  const r = parseInt(full.slice(0, 2), 16) / 255
  const g = parseInt(full.slice(2, 4), 16) / 255
  const b = parseInt(full.slice(4, 6), 16) / 255
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

function contrastRatio(a: string, b: string): number {
  const la = relLuminance(a)
  const lb = relLuminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

/** Style settings persisted under sow-qr-settings-v1: size, quiet zone, error
 *  correction, module colors and logo scale — plus the last kind tab. Every
 *  content field (URLs, text, Wi-Fi credentials, contact details, batch
 *  payloads) is payload and often secret — none of it touches storage. */
interface QrSettings {
  kind: Kind
  size: number
  margin: number
  ecc: Ecc
  fg: string
  bg: string
  transparent: boolean
  logoPct: number
}

const DEFAULTS: QrSettings = {
  kind: 'link',
  size: 512,
  margin: 2,
  ecc: 'M',
  fg: '#000000',
  bg: '#ffffff',
  transparent: false,
  logoPct: 22,
}

/* ------------------------------ component --------------------------------- */

export function QrTool() {
  // Settings memory (sow-qr-settings-v1): style only. Kind is a panel choice
  // and restores with the rest; every field that feeds the payload below
  // stays in useState and never persists.
  const [settings, set] = useToolSettings<QrSettings>('qr', DEFAULTS)
  const { kind, size, margin, ecc, fg, bg, transparent, logoPct } = settings
  const [link, setLink] = useState('https://example.com/hello-world')
  const [text, setText] = useState('')
  const [ssid, setSsid] = useState('')
  const [wifiPassword, setWifiPassword] = useState('')
  const [encryption, setEncryption] = useState<'WPA' | 'WEP' | 'nopass'>('WPA')
  const [hiddenWifi, setHiddenWifi] = useState(false)
  const [name, setName] = useState('')
  const [org, setOrg] = useState('')
  const [title, setTitle] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [url, setUrl] = useState('')
  const [address, setAddress] = useState('')
  const [note, setNote] = useState('')
  const [upiPa, setUpiPa] = useState('')
  const [upiPn, setUpiPn] = useState('')
  const [upiAm, setUpiAm] = useState('')
  const [upiTn, setUpiTn] = useState('')
  const [emailAddr, setEmailAddr] = useState('')
  const [emailSubject, setEmailSubject] = useState('')
  const [phoneNum, setPhoneNum] = useState('')

  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null)
  const [logoName, setLogoName] = useState('')

  const [batch, setBatch] = useState('')
  const [batchStatus, setBatchStatus] = useState('')
  // Guards the batch ZIP run: rendering up to 200 PNGs takes a while, and a
  // second click would queue a whole second zip pass on top of the first.
  const [batchBusy, setBatchBusy] = useState(false)

  const [copied, setCopied] = useState(false)
  const [drawError, setDrawError] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Present mode — overlay visibility and the viewport it must fit. The size
  // is captured in the click handler (never probed during render or inside an
  // effect body) and kept fresh by a resize listener while the overlay is up.
  const [presenting, setPresenting] = useState(false)
  const [presentSize, setPresentSize] = useState({ w: 0, h: 0 })
  const presentCanvasRef = useRef<HTMLCanvasElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const presentBtnRef = useRef<HTMLButtonElement>(null)
  // True only when this session requested browser fullscreen — the unwind
  // paths (exit, native browser exit, unmount) release exactly what was taken,
  // never a fullscreen the user entered by another route.
  const ownedFullscreenRef = useRef(false)

  const bgLight = transparent ? '#00000000' : bg

  // The payload is a pure function of the form — memoized, never an effect.
  const payloadResult = useMemo<{ value: string; error: string | null }>(() => {
    let value = ''
    let error: string | null = null
    switch (kind) {
      case 'link':
        value = link.trim()
        if (value && !/^https?:\/\//i.test(value) && !/^[a-z][a-z0-9+.-]*:/i.test(value)) {
          value = `https://${value}`
        }
        break
      case 'text':
        value = text
        break
      case 'wifi':
        value = ssid.trim() ? wifiPayload(ssid, wifiPassword, encryption, hiddenWifi) : ''
        if (encryption !== 'nopass' && ssid.trim() && !wifiPassword) {
          error = 'This network has a password — add it, or switch security to "Open".'
        }
        break
      case 'vcard':
        value = name.trim() ? vcardPayload({ name, org, title, phone, email, url, address, note }) : ''
        break
      case 'upi': {
        const pa = upiPa.trim()
        if (pa) {
          if (!pa.includes('@')) {
            error = 'A UPI ID looks like name@bank — the @ is required.'
          } else if (upiAm.trim() !== '' && !(Number(upiAm) > 0)) {
            error = 'Amount must be a positive number, or blank for "enter amount on payment".'
          } else {
            value = upiPayload(pa, upiPn.trim() || pa.split('@')[0], upiAm.trim(), upiTn.trim())
          }
        }
        break
      }
      case 'email': {
        const addr = emailAddr.trim()
        if (addr) {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) {
            error = 'Enter an email address like name@example.com — the code opens a pre-addressed message to it.'
          } else {
            const subject = emailSubject.trim()
            value = `mailto:${addr}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`
          }
        }
        break
      }
      case 'phone': {
        const num = phoneNum.replace(/\s+/g, '')
        if (num) {
          if (!/^\+?\d+$/.test(num)) {
            error = 'Enter digits with an optional leading + — spaces are stripped, nothing else is allowed.'
          } else {
            value = `tel:${num}`
          }
        }
        break
      }
    }
    return { value, error }
  }, [kind, link, text, ssid, wifiPassword, encryption, hiddenWifi, name, org, title, phone, email, url, address, note, upiPa, upiPn, upiAm, upiTn, emailAddr, emailSubject, phoneNum])

  const payload = payloadResult.value
  const formError = payloadResult.error

  // Contrast of the modules against the background they will actually sit
  // on — white is assumed for a transparent code (paper, most surfaces).
  const contrast = contrastRatio(fg, transparent ? '#ffffff' : bg)
  const lowContrast = contrast < 3
  const logoNeedsEcc = logoImg !== null && (ecc === 'L' || ecc === 'M')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!payload) {
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    // The qrcode library rides in its own chunk, loaded on first draw.
    void import('qrcode')
      .then((m) => m.default.toCanvas(canvas, payload, {
        width: 480,
        errorCorrectionLevel: ecc,
        margin,
        color: { dark: fg, light: bgLight },
      }))
      .then(() => {
        if (logoImg && ctx) {
          const px = canvas.width * (logoPct / 100)
          const pad = px * 0.18
          const box = px + pad * 2
          const x = (canvas.width - box) / 2
          const y = (canvas.height - box) / 2
          const r = box * 0.18
          ctx.fillStyle = transparent ? 'rgba(255,255,255,0.92)' : '#ffffff'
          if (typeof ctx.roundRect === 'function') {
            ctx.beginPath()
            ctx.roundRect(x, y, box, box, r)
            ctx.fill()
          } else {
            ctx.fillRect(x, y, box, box)
          }
          const ratio = Math.min(px / logoImg.width, px / logoImg.height)
          const lw = logoImg.width * ratio
          const lh = logoImg.height * ratio
          ctx.drawImage(logoImg, (canvas.width - lw) / 2, (canvas.height - lh) / 2, lw, lh)
        }
        setDrawError(null)
      })
      .catch(() => setDrawError('That content is too long for one QR code — shorten it.'))
  }, [payload, ecc, margin, fg, bgLight, logoImg, logoPct, transparent])

  // Memoized on the code options so the present-mode effect below can depend
  // on it without re-running every pass — same encoder options, same logo
  // placement, same dynamic import as the preview, downloads and batch ZIP.
  const renderOffscreen = useCallback(async (px: number, text: string): Promise<HTMLCanvasElement> => {
    const c = document.createElement('canvas')
    const { default: QRLib } = await import('qrcode')
    await QRLib.toCanvas(c, text, {
      width: px,
      errorCorrectionLevel: ecc,
      margin,
      color: { dark: fg, light: bgLight },
    })
    const ctx = c.getContext('2d')
    if (logoImg && ctx) {
      const lpx = c.width * (logoPct / 100)
      const pad = lpx * 0.18
      const box = lpx + pad * 2
      const x = (c.width - box) / 2
      const y = (c.height - box) / 2
      ctx.fillStyle = transparent ? 'rgba(255,255,255,0.92)' : '#ffffff'
      ctx.fillRect(x, y, box, box)
      const ratio = Math.min(lpx / logoImg.width, lpx / logoImg.height)
      ctx.drawImage(logoImg, (c.width - lpx) / 2, (c.height - lpx) / 2, logoImg.width * ratio, logoImg.height * ratio)
    }
    return c
  }, [ecc, margin, fg, bgLight, logoImg, logoPct, transparent])

  function download() {
    if (!payload) return
    renderOffscreen(size, payload)
      .then((c) => {
        c.toBlob((blob) => {
          if (blob) downloadBlob(blob, `qr-${kind}.png`)
          else toast.error('Could not encode the image — try again.')
        }, 'image/png')
      })
      // Same failure the live preview surfaces — while drawError is set the
      // download buttons sit disabled and the error panel explains why.
      .catch(() => setDrawError('That content is too long for one QR code — shorten it.'))
  }

  // Vector export straight from the QR matrix: one <rect> per dark module
  // (a single filled group), the quiet zone preserved, no logo. The qrcode
  // library's own SVG renderer draws one path; building the rects here keeps
  // the same encoder, the chosen quiet zone and the transparent-background
  // option under our control. fg/bg only ever come from hex swatches or
  // <input type="color">, so interpolation into the markup is safe.
  async function downloadSvg() {
    if (!payload) return
    try {
      const { default: QRLib } = await import('qrcode')
      const qr = QRLib.create(payload, { errorCorrectionLevel: ecc })
      const m = qr.modules
      const dim = m.size + margin * 2
      let rects = ''
      for (let y = 0; y < m.size; y++) {
        for (let x = 0; x < m.size; x++) {
          if (m.data[y * m.size + x]) {
            rects += `<rect x="${x + margin}" y="${y + margin}" width="1" height="1"/>`
          }
        }
      }
      const bgRect = transparent ? '' : `<rect width="${dim}" height="${dim}" fill="${bg}"/>`
      const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${dim * 8}" height="${dim * 8}" shape-rendering="crispEdges">` +
        bgRect +
        `<g fill="${fg}">${rects}</g>` +
        `</svg>`
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `qr-${kind}.svg`)
    } catch {
      setDrawError('That content is too long for one QR code — shorten it.')
    }
  }

  async function runBatch() {
    const lines = batch.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 200)
    if (lines.length === 0) {
      setBatchStatus('Nothing to generate — one payload per line.')
      return
    }
    setBatchStatus(`Rendering ${lines.length} codes…`)
    setBatchBusy(true)
    try {
      const JSZip = (await import('jszip')).default
      const zip = new JSZip()
      for (let i = 0; i < lines.length; i++) {
        const line = kind === 'link' && !/^https?:\/\//i.test(lines[i]) && !/^[a-z][a-z0-9+.-]*:/i.test(lines[i]) ? `https://${lines[i]}` : lines[i]
        const c = await renderOffscreen(size, line)
        const dataUrl = c.toDataURL('image/png')
        zip.file(`qr-${String(i + 1).padStart(3, '0')}.png`, dataUrl.split(',')[1], { base64: true })
      }
      const blob = await zip.generateAsync({ type: 'blob' })
      downloadBlob(blob, `qr-batch-${lines.length}.zip`)
      setBatchStatus(`Done — ${lines.length} PNG files zipped, nothing left this device.`)
    } catch {
      setBatchStatus('Batch failed — a line may be too long for one QR code.')
    } finally {
      setBatchBusy(false)
    }
  }

  function copyPayload() {
    if (!payload) return
    navigator.clipboard
      .writeText(payload)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1600)
      })
      .catch(() => setCopied(false))
  }

  function onLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setLogoImg(img)
        setLogoName(file.name)
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const hasContent = payload.trim().length > 0
  const batchAllowed = kind === 'link' || kind === 'text'
  const canPresent = hasContent && drawError === null
  const presentCss = presentSide(Math.min(presentSize.w, presentSize.h))
  const presentHint = !hasContent
    ? 'Nothing to present yet — fill in the QR content first.'
    : drawError !== null
      ? drawError
      : 'Show this code as large as the screen allows — built for scanning from across a room. Esc exits.'

  function enterPresent() {
    if (!canPresent) return
    setPresentSize({ w: window.innerWidth, h: window.innerHeight })
    setPresenting(true)
    // True big-screen display when the browser allows it. The request is
    // tracked via ownedFullscreenRef so the unwind paths release only what
    // this session took.
    if (!document.fullscreenElement && typeof document.documentElement.requestFullscreen === 'function') {
      document.documentElement
        .requestFullscreen()
        .then(() => {
          ownedFullscreenRef.current = true
        })
        .catch(() => {
          ownedFullscreenRef.current = false
        })
    }
  }

  const exitPresent = useCallback(() => {
    setPresenting(false)
    if (ownedFullscreenRef.current) {
      ownedFullscreenRef.current = false
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
    presentBtnRef.current?.focus()
  }, [])

  // Hand keyboard focus to the overlay once it exists, so Tab continues from
  // the presentation instead of the controls now hidden behind it. Deferred
  // so the overlay is mounted before focus() runs.
  useEffect(() => {
    if (!presenting) return
    const t = window.setTimeout(() => overlayRef.current?.focus(), 0)
    return () => window.clearTimeout(t)
  }, [presenting])

  // Esc ends the show — document-level so it works however focus landed.
  // The listener exists only while the presentation is up, removed with it.
  useEffect(() => {
    if (!presenting) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        exitPresent()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [presenting, exitPresent])

  // Window resizes and device rotations must re-fit the canvas; the draw
  // effect below re-renders whenever presentSize changes.
  useEffect(() => {
    if (!presenting) return
    const onResize = () => setPresentSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [presenting])

  // If the browser leaves full screen by its own path (native Esc, F11,
  // browser menu) while this session owns the request, the show ends too.
  useEffect(() => {
    if (!presenting) return
    const onFullscreenChange = () => {
      if (ownedFullscreenRef.current && !document.fullscreenElement) {
        ownedFullscreenRef.current = false
        setPresenting(false)
      }
    }
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [presenting])

  // Never strand fullscreen: if the component unmounts mid-presentation,
  // release the fullscreen this session owns.
  useEffect(() => {
    return () => {
      if (ownedFullscreenRef.current && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {})
      }
    }
  }, [])

  // The presentation canvas — re-rendered whenever the overlay opens, the
  // viewport resizes or any code option changes (renderOffscreen is memoized
  // on those). Blitted at backing-store resolution so projector-scale output
  // stays crisp; a cancelled flag drops stale async blits. No synchronous
  // setState here — every state change happens inside the promise callbacks.
  useEffect(() => {
    if (!presenting) return
    const canvas = presentCanvasRef.current
    if (!canvas || !payload) return
    let cancelled = false
    const css = presentSide(Math.min(presentSize.w, presentSize.h))
    const dpr = window.devicePixelRatio || 1
    const px = Math.min(2048, Math.max(320, Math.round(css * dpr)))
    void renderOffscreen(px, payload)
      .then((c) => {
        if (cancelled) return
        canvas.width = c.width
        canvas.height = c.height
        const ctx = canvas.getContext('2d')
        ctx?.clearRect(0, 0, canvas.width, canvas.height)
        ctx?.drawImage(c, 0, 0)
      })
      .catch(() => {
        if (cancelled) return
        setDrawError('That content is too long for one QR code — shorten it.')
        setPresenting(false)
      })
    return () => {
      cancelled = true
    }
  }, [presenting, presentSize, payload, renderOffscreen])

  const kindTabs = (
    <div className="flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="QR type">
      {KINDS.map(([k, label]) => (
        <button
          key={k}
          aria-pressed={kind === k}
          onClick={() => set({ kind: k })}
          data-testid={`qr-mode-${k}`}
          className={
            kind === k
              ? 'min-h-9 rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground'
              : 'min-h-9 rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
          }
        >
          {label}
        </button>
      ))}
    </div>
  )

  if (kind === 'scan') {
    return (
      <div className="space-y-6">
        {kindTabs}
        <QrScanPanel />
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div>
        {kindTabs}

        <div className="mt-4 space-y-4">
          {kind === 'link' && (
            <div>
              <Label htmlFor="qr-link">URL</Label>
              <Input id="qr-link" data-testid="qr-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://example.com" className="mt-2" />
              <p className="mt-1.5 text-xs text-muted-foreground">A scheme is added for you — "example.com" becomes "https://example.com". Phone cameras will visit this address.</p>
            </div>
          )}
          {kind === 'text' && (
            <div>
              <Label htmlFor="qr-text">Text</Label>
              <Textarea id="qr-text" data-testid="qr-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Any text — a note, a code, an address…" className="mt-2 min-h-28" />
            </div>
          )}
          {kind === 'wifi' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="qr-ssid">Network name (SSID)</Label>
                  <Input id="qr-ssid" data-testid="qr-ssid" value={ssid} onChange={(e) => setSsid(e.target.value)} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="qr-wifipass">Password</Label>
                  <Input id="qr-wifipass" data-testid="qr-wifipass" value={wifiPassword} onChange={(e) => setWifiPassword(e.target.value)} className="mt-2" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <Label>Security</Label>
                  <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1 w-fit">
                    {(['WPA', 'WEP', 'nopass'] as const).map((enc) => (
                      <button
                        key={enc}
                        aria-pressed={encryption === enc}
                        onClick={() => setEncryption(enc)}
                        data-testid={`qr-enc-${enc}`}
                        className={
                          encryption === enc
                            ? 'min-h-9 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                            : 'min-h-9 rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                        }
                      >
                        {enc === 'nopass' ? 'Open' : enc}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex min-h-[44px] items-center gap-2 text-sm text-muted-foreground">
                  <input type="checkbox" checked={hiddenWifi} onChange={(e) => setHiddenWifi(e.target.checked)} data-testid="qr-wifi-hidden" className="accent-primary" aria-label="Network broadcasts as hidden" />
                  Hidden network
                </label>
              </div>
              <p className="text-xs text-muted-foreground">Special characters in the name or password are escaped per the Wi-Fi QR spec, so phones parse them correctly.</p>
            </>
          )}
          {kind === 'vcard' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="qr-name">Full name</Label>
                <Input id="qr-name" data-testid="qr-name" value={name} onChange={(e) => setName(e.target.value)} className="mt-2" />
              </div>
              <div>
                <Label htmlFor="qr-org">Organization</Label>
                <Input id="qr-org" value={org} onChange={(e) => setOrg(e.target.value)} className="mt-2" />
              </div>
              <div>
                <Label htmlFor="qr-title">Job title</Label>
                <Input id="qr-title" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-2" />
              </div>
              <div>
                <Label htmlFor="qr-phone">Phone</Label>
                <Input id="qr-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-2" />
              </div>
              <div>
                <Label htmlFor="qr-email">Email</Label>
                <Input id="qr-email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2" />
              </div>
              <div>
                <Label htmlFor="qr-url">Website</Label>
                <Input id="qr-url" value={url} onChange={(e) => setUrl(e.target.value)} className="mt-2" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="qr-address">Address</Label>
                <Input id="qr-address" value={address} onChange={(e) => setAddress(e.target.value)} className="mt-2" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="qr-note">Note</Label>
                <Input id="qr-note" value={note} onChange={(e) => setNote(e.target.value)} className="mt-2" placeholder="e.g. Met at the Pune meetup" />
              </div>
            </div>
          )}
          {kind === 'upi' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="qr-upi-pa">UPI ID (payee address)</Label>
                  <Input id="qr-upi-pa" data-testid="qr-upi-pa" value={upiPa} onChange={(e) => setUpiPa(e.target.value)} placeholder="shop@okhdfcbank" className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="qr-upi-pn">Payee name shown in the app</Label>
                  <Input id="qr-upi-pn" value={upiPn} onChange={(e) => setUpiPn(e.target.value)} placeholder="Sharma General Store" className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="qr-upi-am">Fixed amount ₹ (blank = payer enters)</Label>
                  <Input id="qr-upi-am" value={upiAm} onChange={(e) => setUpiAm(e.target.value)} inputMode="decimal" placeholder="199.00" className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="qr-upi-tn">Note on the payment</Label>
                  <Input id="qr-upi-tn" value={upiTn} onChange={(e) => setUpiTn(e.target.value)} placeholder="Order #1024" className="mt-2" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Standard <code>upi://pay</code> intent — works in GPay, PhonePe, Paytm and bank apps on Android and iOS. Verify the ID twice: payments go where the code says.
              </p>
            </>
          )}
          {kind === 'email' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="qr-email-addr">Email address</Label>
                  <Input id="qr-email-addr" data-testid="qr-email-addr" value={emailAddr} onChange={(e) => setEmailAddr(e.target.value)} inputMode="email" autoComplete="off" placeholder="hello@example.com" className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="qr-email-subject">Subject (optional)</Label>
                  <Input id="qr-email-subject" data-testid="qr-email-subject" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} autoComplete="off" placeholder="RSVP for Friday" className="mt-2" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                A <code>mailto:</code> code opens a new message addressed to you, with the subject filled in — nothing is sent until the scanner writes it.
              </p>
            </>
          )}
          {kind === 'phone' && (
            <>
              <div>
                <Label htmlFor="qr-phone-num">Phone number</Label>
                <Input id="qr-phone-num" data-testid="qr-phone-num" value={phoneNum} onChange={(e) => setPhoneNum(e.target.value)} inputMode="tel" autoComplete="off" placeholder="+91 98765 43210" className="mt-2" />
              </div>
              <p className="text-xs text-muted-foreground">
                A <code>tel:</code> code starts a call — spaces are stripped, and a leading + with the country code makes it work abroad.
              </p>
            </>
          )}

          {/* design */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <Label>Foreground</Label>
                <div className="mt-2 flex items-center gap-1.5">
                  {FG_SWATCHES.map((c) => (
                    <button
                      key={c}
                      onClick={() => set({ fg: c })}
                      aria-label={`Foreground color ${c}`}
                      aria-pressed={fg === c}
                      data-testid={`qr-fg-${c.replace('#', '')}`}
                      className={`h-8 w-8 rounded-md border ${fg === c ? 'ring-2 ring-primary ring-offset-1' : ''}`}
                      style={{ background: c }}
                    />
                  ))}
                  <Input type="color" value={fg} onChange={(e) => set({ fg: e.target.value })} aria-label="Custom foreground color" data-testid="qr-color-input" className="h-8 w-10 cursor-pointer p-0.5" />
                </div>
              </div>
              <div>
                <Label>Background</Label>
                <div className="mt-2 flex items-center gap-1.5">
                  {BG_SWATCHES.map((c) => (
                    <button
                      key={c}
                      onClick={() => {
                        set({ bg: c, transparent: false })
                      }}
                      aria-label={`Background color ${c}`}
                      aria-pressed={!transparent && bg === c}
                      data-testid={`qr-bg-${c.replace('#', '')}`}
                      className={`h-8 w-8 rounded-md border border-border ${!transparent && bg === c ? 'ring-2 ring-primary ring-offset-1' : ''}`}
                      style={{ background: c }}
                    />
                  ))}
                  <label className="flex min-h-[44px] items-center gap-1.5 text-xs text-muted-foreground">
                    <input type="checkbox" checked={transparent} onChange={(e) => set({ transparent: e.target.checked })} data-testid="qr-bg-transparent" className="accent-primary" aria-label="Transparent background" />
                    transparent
                  </label>
                </div>
              </div>
            </div>
            {lowContrast && (
              <p role="alert" data-testid="qr-contrast-warning" className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning-foreground">
                Contrast {contrast.toFixed(1)}:1 is too low to scan reliably — aim for 3:1 or better by darkening the foreground or lightening the background. Light colors can break scanning — test before printing.
              </p>
            )}
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <Label>Error correction</Label>
                <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1 w-fit">
                  {(['L', 'M', 'Q', 'H'] as Ecc[]).map((level) => (
                    <button
                      key={level}
                      aria-pressed={ecc === level}
                      onClick={() => set({ ecc: level })}
                      data-testid={`qr-ecc-${level}`}
                      title={ECC_NOTE[level]}
                      className={
                        ecc === level
                          ? 'min-h-9 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                          : 'min-h-9 rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                      }
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label htmlFor="qr-size">Download size: {size} px</Label>
                <Input id="qr-size" type="number" min={128} max={2048} step={64} value={size} onChange={(e) => set({ size: Math.min(2048, Math.max(128, Number(e.target.value) || 512)) })} className="mt-2 w-28" />
              </div>
              <div>
                <Label htmlFor="qr-margin">Quiet zone: {margin} modules</Label>
                <Input id="qr-margin" type="number" min={0} max={4} value={margin} onChange={(e) => set({ margin: Math.min(4, Math.max(0, Number(e.target.value) || 0)) })} className="mt-2 w-20" />
              </div>
            </div>
            {logoNeedsEcc && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning-foreground" data-testid="qr-logo-warning">
                <TriangleAlert className="h-4 w-4" aria-hidden="true" />
                A logo covers part of the code — pick error correction Q or H so it still scans.
                <Button size="sm" variant="outline" className="min-h-[36px]" onClick={() => set({ ecc: 'H' })}>Use H</Button>
              </div>
            )}
          </div>

          {/* logo */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex flex-wrap items-center gap-3">
              <Label htmlFor="qr-logo-input" className="flex items-center gap-1.5">
                <ImagePlus className="h-4 w-4" aria-hidden="true" /> Center logo (optional)
              </Label>
              <Input id="qr-logo-input" type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" onChange={onLogoFile} data-testid="qr-logo-input" className="max-w-56 cursor-pointer" aria-label="Pick a logo image to embed in the QR center" />
              {logoImg && (
                <Button variant="outline" size="sm" className="min-h-[44px]" onClick={() => { setLogoImg(null); setLogoName('') }} aria-label="Remove logo">
                  <X className="mr-1 h-4 w-4" aria-hidden="true" /> Remove{logoName ? ` (${logoName})` : ''}
                </Button>
              )}
            </div>
            {logoImg && (
              <div className="flex items-center gap-3">
                <Label htmlFor="qr-logo-size">Logo size: {logoPct}% of code</Label>
                <input
                  id="qr-logo-size"
                  type="range"
                  min={12}
                  max={30}
                  value={logoPct}
                  onChange={(e) => set({ logoPct: Number(e.target.value) })}
                  data-testid="qr-logo-size"
                  className="w-44 accent-primary"
                  aria-label="Logo size as percent of code width"
                />
              </div>
            )}
          </div>

          {/* batch */}
          {(kind === 'link' || kind === 'text') && (
            <div className="space-y-2 border-t pt-4">
              <Label htmlFor="qr-batch">Batch — one {kind === 'link' ? 'URL' : 'text'} per line (up to 200)</Label>
              <Textarea
                id="qr-batch"
                value={batch}
                onChange={(e) => setBatch(e.target.value)}
                rows={4}
                data-testid="qr-batch-input"
                className="max-h-40 overflow-y-auto font-mono text-base md:text-sm"
                placeholder={kind === 'link' ? 'https://shop.example.com/order/1024\nhttps://shop.example.com/order/1025' : 'Table 4 — reserve by Friday\nLocker 12 — code changes monthly'}
                aria-label="Batch payloads, one per line"
              />
              <div className="flex items-center gap-3">
                <Button size="sm" variant="outline" className="min-h-[44px] border-border" onClick={runBatch} disabled={!batch.trim() || batchBusy} data-testid="qr-batch-run">
                  {batchBusy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" /> : <FileArchive className="mr-1 h-4 w-4" aria-hidden="true" />}
                  {batchBusy ? 'Rendering…' : 'Generate ZIP of PNGs'}
                </Button>
                {batchStatus && <span role="status" className="text-xs text-muted-foreground" data-testid="qr-batch-status">{batchStatus}</span>}
              </div>
            </div>
          )}
          {!batchAllowed && (
            <p className="border-t pt-3 text-xs text-muted-foreground">Batch ZIP export works for Link and Text codes; structured payloads (Wi-Fi, contact card, email, phone, UPI) are one-of-a-kind by design.</p>
          )}
        </div>
      </div>

      {/* preview */}
      <div className="flex flex-col items-center justify-start gap-4">
        <div className="rounded-xl border bg-white p-4 shadow-sm">
          <canvas
            ref={canvasRef}
            width={480}
            height={480}
            role="img"
            aria-label={payload ? `QR code preview for your ${kind}` : 'QR code preview (empty)'}
            className="max-w-full"
          />
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => { setLink('https://'); setText(''); setSsid(''); setWifiPassword(''); setHiddenWifi(false); setName(''); setOrg(''); setTitle(''); setPhone(''); setEmail(''); setUrl(''); setAddress(''); setNote(''); setUpiPa(''); setUpiPn(''); setUpiAm(''); setUpiTn(''); setEmailAddr(''); setEmailSubject(''); setPhoneNum('') }}>
          <Eraser className="size-4" aria-hidden="true" /> Clear all
        </Button>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            ref={presentBtnRef}
            onClick={enterPresent}
            data-testid="qr-present"
            aria-disabled={canPresent ? undefined : true}
            title={presentHint}
            className={`min-h-[44px] px-4 ${canPresent ? '' : 'cursor-not-allowed opacity-50'}`}
          >
            <Maximize2 className="size-4" aria-hidden="true" /> Present
          </Button>
          <Button size="sm" onClick={download} disabled={!hasContent || drawError !== null} data-testid="qr-download">
            <Download className="size-4" aria-hidden="true" /> Download PNG ({size} px)
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={downloadSvg} disabled={!hasContent || drawError !== null} data-testid="qr-svg-download" aria-label="Download the QR code as a vector SVG">
            <FileCode2 className="size-4" aria-hidden="true" /> Download SVG
          </Button>
        </div>
        {logoImg && (
          <p className="max-w-sm text-center text-xs text-muted-foreground">
            SVG export draws the plain code from the matrix — the center logo stays PNG-only.
          </p>
        )}
        {payload && (
          <div className="w-full max-w-sm rounded-lg border bg-muted p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Encoded payload</span>
              <Button size="sm" variant="ghost" className="min-h-[36px] px-2" onClick={copyPayload} data-testid="qr-copy-payload" aria-label="Copy encoded payload">
                {copied ? <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <pre data-testid="qr-payload-preview" tabIndex={0} aria-label="Encoded payload, scrollable" className="mt-1 max-h-32 overflow-y-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-foreground">{payload}</pre>
          </div>
        )}
        {formError && (
          <p role="alert" data-testid="qr-form-error" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {formError}
          </p>
        )}
        {drawError && (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {drawError}
          </p>
        )}
        {!hasContent && !formError && !drawError && (
          <p className="text-sm text-muted-foreground">Fill in the details — the code renders as you type, and the raw payload is always shown so you can verify before printing.</p>
        )}
        <p className="max-w-sm text-center text-xs text-muted-foreground">
          Print tip: keep the quiet zone, at least 2×2 cm printed size, and matte surfaces — glossy laminate eats contrast.
        </p>
      </div>

      <div className="lg:col-span-2">
        <PrivacyStrip detail="Codes are drawn on this device with a local renderer — payloads, logos and batch exports never touch a server. Your style settings stay in this browser (sow-qr-settings-v1); the content you encode — links, Wi-Fi passwords, contact details — never does." />
      </div>

      {/* Present mode — one giant code on plain white, nothing else on screen.
          The surface and its dismiss control use fixed colors, not theme
          tokens: white is what scanners will actually see, whatever the
          surrounding chrome is wearing. */}
      {presenting && (
        <div
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label="QR presentation"
          tabIndex={-1}
          data-testid="qr-present-overlay"
          className="fixed inset-0 z-50 flex items-center justify-center bg-white outline-none"
        >
          <p role="status" className="sr-only">QR presentation on. Press Escape to exit.</p>
          <canvas
            ref={presentCanvasRef}
            role="img"
            aria-label="QR code, presented at full screen size"
            data-testid="qr-present-canvas"
            className="block"
            style={{ width: presentCss, height: presentCss }}
          />
          <button
            type="button"
            onClick={exitPresent}
            aria-label="Exit presentation"
            title="Exit presentation (Esc)"
            data-testid="qr-present-exit"
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-stone-300 transition-colors hover:bg-stone-100 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
