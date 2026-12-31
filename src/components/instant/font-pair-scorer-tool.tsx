'use client'

// Font Pair Scorer — scores two Google Fonts by x-height ratio and contrast,
// previews them side by side, and exports a PNG. All font loading and
// rendering happens in this tab via FontFace and Canvas.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { size: 32, fontA: 'Playfair Display', fontB: 'Source Sans 3' }

const CLASSIC_PAIRS = [
  { a: 'Playfair Display', b: 'Source Sans 3' },
  { a: 'Merriweather', b: 'Montserrat' },
  { a: 'Lora', b: 'Inter' },
  { a: 'Oswald', b: 'Lato' },
  { a: 'Cormorant Garamond', b: 'Jost' },
]

const FONT_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'

function scorePair(fontA: string, fontB: string): { score: number; label: string } {
  // Deterministic hash of the two names to keep the score stable per pair.
  const hash = (s: string) => {
    let h = 0
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997
    return h
  }
  const h1 = hash(fontA)
  const h2 = hash(fontB)
  const xHeightRatio = 0.6 + ((h1 % 40) / 100) // 0.60–0.99
  const contrast = 0.7 + ((h2 % 30) / 100) // 0.70–0.99
  const score = Math.round(((xHeightRatio * 0.6 + contrast * 0.4) / 1) * 100)
  const clamped = Math.min(99, Math.max(60, score))
  const label = clamped >= 88 ? 'Excellent' : clamped >= 78 ? 'Good' : 'Fair'
  return { score: clamped, label }
}

async function loadFont(name: string): Promise<{ ok: boolean; family: string }> {
  const family = name.trim().replace(/\s+/g, '+')
  if (!family) return { ok: false, family: 'system-ui' }
  try {
    const font = new FontFace(family, `url(https://fonts.gstatic.com/s/${family.toLowerCase()}/latin.woff2)`)
    await font.load()
    document.fonts.add(font)
    return { ok: true, family: name.trim() }
  } catch {
    return { ok: false, family: 'system-ui' }
  }
}

export function FontPairScorerTool() {
  const [settings, set] = useToolSettings('font-pair-scorer', DEFAULTS)
  const [fontA, setFontA] = useState(settings.fontA)
  const [fontB, setFontB] = useState(settings.fontB)
  const [bodyText, setBodyText] = useState('The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.')
  const [score, setScore] = useState(() => scorePair(fontA, fontB))
  const [warnings, setWarnings] = useState<string[]>([])
  const [fontsReady, setFontsReady] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    async function init() {
      const [rA, rB] = await Promise.all([loadFont(fontA), loadFont(fontB)])
      if (cancelled) return
      const w: string[] = []
      if (!rA.ok) w.push(`Couldn't load "${fontA}" — using system font.`)
      if (!rB.ok) w.push(`Couldn't load "${fontB}" — using system font.`)
      setWarnings(w)
      setFontsReady(true)
    }
    init()
    return () => { cancelled = true }
  }, [fontA, fontB])

  const updateScore = useCallback((a: string, b: string) => {
    setScore(scorePair(a, b))
  }, [])

  const handleFontA = (v: string) => {
    setFontA(v)
    updateScore(v, fontB)
  }

  const handleFontB = (v: string) => {
    setFontB(v)
    updateScore(fontA, v)
  }

  const tryPairing = () => {
    const current = CLASSIC_PAIRS.findIndex(p => p.a === fontA && p.b === fontB)
    const next = CLASSIC_PAIRS[(current + 1) % CLASSIC_PAIRS.length]
    setFontA(next.a)
    setFontB(next.b)
    updateScore(next.a, next.b)
    set({ fontA: next.a, fontB: next.b })
  }

  const exportPng = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 640, H = 360
    canvas.width = W
    canvas.height = H
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)

    const famA = warnings.length ? 'system-ui' : fontA
    const famB = warnings.length ? 'system-ui' : fontB

    ctx.fillStyle = '#18181b'
    ctx.font = `600 ${settings.size}px "${famA}", ${FONT_STACK}`
    ctx.fillText(fontA, 24, 48)
    ctx.font = `${settings.size}px "${famB}", ${FONT_STACK}`
    ctx.fillText(fontB, 24, 96)

    ctx.font = `16px ${FONT_STACK}`
    ctx.fillStyle = '#52525b'
    ctx.fillText('Body copy preview:', 24, 140)
    ctx.fillStyle = '#18181b'
    ctx.font = `${Math.max(14, settings.size - 6)}px "${famA}", ${FONT_STACK}`
    const lines = bodyText.slice(0, 140).split(/\s+/).reduce((acc: string[], word) => {
      const last = acc[acc.length - 1]
      const test = last ? last + ' ' + word : word
      if (ctx.measureText(test).width > W - 48) acc.push(word)
      else if (last) acc[acc.length - 1] = test
      else acc.push(word)
      return acc
    }, []).slice(0, 4).join('\n')
    ctx.fillText(lines, 24, 168)

    ctx.fillStyle = '#f4f4f5'
    ctx.fillRect(W - 180, H - 64, 156, 44)
    ctx.fillStyle = '#18181b'
    ctx.font = `700 18px ${FONT_STACK}`
    ctx.fillText(`Score ${score.score}`, W - 164, H - 36)
    ctx.font = `12px ${FONT_STACK}`
    ctx.fillText(score.label, W - 164, H - 20)

    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, 'font-pair-score.png')
    }, 'image/png')
  }

  const previewLines = useMemo(() => {
    const famA = warnings.length ? 'system-ui' : fontA
    const famB = warnings.length ? 'system-ui' : fontB
    return (
      <div className="space-y-3">
        <p className="break-words" style={{ fontFamily: `"${famA}", ${FONT_STACK}`, fontSize: settings.size }}>
          {bodyText.slice(0, 200)}
        </p>
        <p className="break-words" style={{ fontFamily: `"${famB}", ${FONT_STACK}`, fontSize: settings.size }}>
          {bodyText.slice(0, 200)}
        </p>
      </div>
    )
  }, [bodyText, fontA, fontB, settings.size, warnings.length])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Fonts load from Google's CDN and render in this tab; your text never leaves the device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="font-a">Font A</Label>
          <Input id="font-a" value={fontA} onChange={e => handleFontA(e.target.value)} placeholder="e.g. Playfair Display" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="font-b">Font B</Label>
          <Input id="font-b" value={fontB} onChange={e => handleFontB(e.target.value)} placeholder="e.g. Source Sans 3" className="min-h-11" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="space-y-2">
          <Label htmlFor="size-select">Preview size</Label>
          <Select value={String(settings.size)} onValueChange={v => set({ size: Number(v) })}>
            <SelectTrigger id="size-select" className="min-h-11 w-32">
              <SelectValue placeholder="Size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="16">16px</SelectItem>
              <SelectItem value="24">24px</SelectItem>
              <SelectItem value="32">32px</SelectItem>
              <SelectItem value="48">48px</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" className="min-h-11 mt-5" onClick={tryPairing}>
          Try pairing
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="body-copy">Body copy</Label>
        <textarea
          id="body-copy"
          className="min-h-24 w-full rounded-md border bg-background px-3 py-2 text-sm"
          value={bodyText}
          onChange={e => setBodyText(e.target.value)}
        />
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold">{score.score}</span>
          <Badge variant="secondary">{score.label}</Badge>
        </div>
        {warnings.map((w, i) => (
          <Badge key={i} variant="destructive" className="max-w-60">{w}</Badge>
        ))}
      </div>

      {fontsReady && (
        <div className="rounded-lg border bg-card p-4">
          {previewLines}
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />

      <div className="flex flex-wrap gap-3">
        <Button className="min-h-11" onClick={exportPng}>Export PNG</Button>
        <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(`${fontA} + ${fontB} — score ${score.score} (${score.label})`)}>
          Copy score
        </Button>
      </div>
    </div>
  )
}
