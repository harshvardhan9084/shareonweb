'use client'

// Autograph Fact Checker — compares a user-uploaded autograph photo against a
// reference signature using pixel-level edge detection. Runs 100% on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, DropZone, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Badge } from '@/components/ui/badge'

const DEFAULTS = { sensitivity: 'medium' }

const SENSITIVITY = {
  low: { low: 20, high: 90 },
  medium: { low: 15, high: 80 },
  high: { low: 10, high: 70 },
}

const CANVAS_SIZE = 256

function loadImage(file: File, signal: AbortSignal): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not load image')) }
    img.src = url
    signal.addEventListener('abort', () => { URL.revokeObjectURL(url); reject(new Error('Aborted')) }, { once: true })
  })
}

function getEdges(img: HTMLImageElement, size: number, thresholdLow: number, thresholdHigh: number) {
  const scale = Math.min(size / img.naturalWidth, size / img.naturalHeight)
  const w = Math.max(1, Math.round(img.naturalWidth * scale))
  const h = Math.max(1, Math.round(img.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)

  const gray = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    gray[i] = 0.299 * data[i*4] + 0.587 * data[i*4+1] + 0.114 * data[i*4+2]
  }

  // Sobel edge magnitude
  const mag = new Float32Array(w * h)
  let maxMag = 0
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      const gx = -gray[i-w-1] - 2*gray[i-1] - gray[i+w-1] + gray[i-w+1] + 2*gray[i+1] + gray[i+w+1]
      const gy = -gray[i-w-1] - 2*gray[i-w] - gray[i-w+1] + gray[i+w-1] + 2*gray[i+w] + gray[i+w+1]
      mag[i] = Math.sqrt(gx*gx + gy*gy)
      if (mag[i] > maxMag) maxMag = mag[i]
    }
  }

  // Double threshold into binary edge map
  const edges = new Uint8Array(w * h)
  const low = thresholdLow / 100 * maxMag
  const high = thresholdHigh / 100 * maxMag
  for (let i = 0; i < w * h; i++) {
    edges[i] = mag[i] >= high ? 2 : mag[i] >= low ? 1 : 0
  }

  // Edge following: promote weak edges connected to strong ones
  const stack: number[] = []
  for (let i = 0; i < w * h; i++) if (edges[i] === 2) stack.push(i)
  while (stack.length) {
    const i = stack.pop()!
    const x = i % w, y = (i / w) | 0
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
        const j = ny * w + nx
        if (edges[j] === 1) { edges[j] = 2; stack.push(j) }
      }
    }
  }

  return { edges, w, h }
}

function compareEdges(a: Uint8Array, b: Uint8Array, size: number) {
  let match = 0, total = 0
  for (let i = 0; i < size * size; i++) {
    if (a[i] === 2 || b[i] === 2) {
      total++
      if (a[i] === 2 && b[i] === 2) match++
    }
  }
  return total === 0 ? 0 : Math.round((match / total) * 100)
}

function padEdges(edges: Uint8Array, w: number, h: number, common: number): Uint8Array {
  const padded = new Uint8Array(common * common)
  for (let y = 0; y < Math.min(h, common); y++) {
    for (let x = 0; x < Math.min(w, common); x++) {
      padded[y * common + x] = edges[y * w + x]
    }
  }
  return padded
}

function edgesToDataURL(edges: Uint8Array, common: number): string {
  const c = document.createElement('canvas')
  c.width = common; c.height = common
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, common, common)
  ctx.fillStyle = '#000000'
  for (let i = 0; i < common * common; i++) {
    if (edges[i] === 2) {
      ctx.fillRect(i % common, (i / common) | 0, 1, 1)
    }
  }
  return c.toDataURL()
}

function matchesToDataURL(a: Uint8Array, b: Uint8Array, common: number): string {
  const c = document.createElement('canvas')
  c.width = common; c.height = common
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, common, common)
  ctx.fillStyle = 'rgba(34,197,94,0.5)'
  for (let i = 0; i < common * common; i++) {
    if (a[i] === 2 && b[i] === 2) {
      ctx.fillRect(i % common, (i / common) | 0, 1, 1)
    }
  }
  return c.toDataURL()
}

export function SportsCardAutographVerifierTool() {
  const [settings, set] = useToolSettings('sports-card-autograph-verifier', DEFAULTS)
  const [autograph, setAutograph] = useState<File | null>(null)
  const [reference, setReference] = useState<File | null>(null)
  const [score, setScore] = useState<number | null>(null)
  const [flag, setFlag] = useState<string>('')
  const [previewA, setPreviewA] = useState<string>('')
  const [previewB, setPreviewB] = useState<string>('')
  const [highlightA, setHighlightA] = useState<string>('')
  const [highlightB, setHighlightB] = useState<string>('')
  const [busy, setBusy] = useState(false)

  const handleAutographFiles = useCallback((files: File[]) => {
    if (files[0]) { setAutograph(files[0]); setScore(null); setFlag('') }
  }, [])

  const handleReferenceFiles = useCallback((files: File[]) => {
    if (files[0]) { setReference(files[0]); setScore(null); setFlag('') }
  }, [])

  const pickAutograph = useFilePick('image/*', false, false, handleAutographFiles)
  const pickReference = useFilePick('image/*', false, false, handleReferenceFiles)

  const handlePaste = useCallback((text: string) => {
    const match = text.match(/^data:image\/[\w+]+;base64,/)
    if (!match) { toast.error('Paste an image data URL.'); return }
    try {
      const byteString = atob(text.split(',')[1])
      const mime = text.split(';')[0].split(':')[1]
      const bytes = new Uint8Array(byteString.length)
      for (let i = 0; i < byteString.length; i++) bytes[i] = byteString.charCodeAt(i)
      const file = new File([bytes], 'pasted-reference.png', { type: mime })
      setReference(file); setScore(null); setFlag('')
    } catch {
      toast.error('Could not read the pasted image.')
    }
  }, [])

  const run = useCallback(async () => {
    if (!autograph || !reference) { toast.error('Upload both an autograph and a reference signature.'); return }
    setBusy(true)
    const controller = new AbortController()
    try {
      const [imgA, imgB] = await Promise.all([loadImage(autograph, controller.signal), loadImage(reference, controller.signal)])
      const size = CANVAS_SIZE
      const th = SENSITIVITY[settings.sensitivity as keyof typeof SENSITIVITY]
      const { edges: edgesA, w: wA, h: hA } = getEdges(imgA, size, th.low, th.high)
      const { edges: edgesB, w: wB, h: hB } = getEdges(imgB, size, th.low, th.high)

      const common = CANVAS_SIZE
      const padA = padEdges(edgesA, wA, hA, common)
      const padB = padEdges(edgesB, wB, hB, common)

      const sim = compareEdges(padA, padB, common)
      setScore(sim)

      // Reliability flags
      const inkA = edgesA.filter(v => v === 2).length / (wA * hA)
      const inkB = edgesB.filter(v => v === 2).length / (wB * hB)
      if (inkA < 0.005 || inkB < 0.005) setFlag('Signature too small — edges are sparse, result may be unreliable.')
      else if (Math.abs(inkA - inkB) > 0.05) setFlag('Signatures have very different ink density — check rotation or scaling.')
      else setFlag('')

      setPreviewA(edgesToDataURL(padA, common))
      setPreviewB(edgesToDataURL(padB, common))
      setHighlightA(matchesToDataURL(padA, padB, common))
      setHighlightB(matchesToDataURL(padB, padA, common))
    } catch {
      toast.error('Could not process the images.')
    } finally {
      controller.abort()
      setBusy(false)
    }
  }, [autograph, reference, settings.sensitivity])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Images are read by the Canvas API in this tab and never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Autograph photo</Label>
          <DropZone onFiles={handleAutographFiles} title="Drop the autograph photo" hint="PNG, JPG, or WebP" accept="image/*" multiple={false} />
          {autograph && <p className="text-sm text-muted-foreground">{autograph.name}</p>}
        </div>
        <div className="space-y-2">
          <Label>Reference signature</Label>
          <DropZone onFiles={handleReferenceFiles} title="Drop a reference signature" hint="Or paste an image data URL below" accept="image/*" multiple={false} />
          <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={pickReference.pick}>
            Browse for reference
          </Button>
          {reference && <p className="text-sm text-muted-foreground">{reference.name}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="paste-ref">Paste reference (data URL)</Label>
        <input id="paste-ref" className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm" placeholder="data:image/png;base64,..." onPaste={(e) => { const t = e.clipboardData.getData('text'); if (t) handlePaste(t) }} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="sens">Edge sensitivity</Label>
        <Select value={settings.sensitivity} onValueChange={(v) => set({ sensitivity: v })}>
          <SelectTrigger id="sens" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Sensitivity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} disabled={busy} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Comparing…' : 'Compare signatures'}
      </Button>

      {score !== null && (
        <div className="space-y-4 rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold">{score}%</span>
            <Badge variant={score >= 70 ? 'default' : score >= 40 ? 'secondary' : 'destructive'}>
              {score >= 70 ? 'Likely match' : score >= 40 ? 'Partial match' : 'Unlikely match'}
            </Badge>
          </div>
          {flag && <p className="text-sm text-amber-600">{flag}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Autograph edges</p>
              {previewA && <img src={previewA} alt="Autograph edges" className="mt-1 w-full rounded-md border" />}
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Reference edges</p>
              {previewB && <img src={previewB} alt="Reference edges" className="mt-1 w-full rounded-md border" />}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Matching regions</p>
              {highlightA && <img src={highlightA} alt="Matching regions in autograph" className="mt-1 w-full rounded-md border" />}
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Matching regions</p>
              {highlightB && <img src={highlightB} alt="Matching regions in reference" className="mt-1 w-full rounded-md border" />}
            </div>
          </div>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`Similarity: ${score}%. ${flag}`)}>
            Copy result
          </Button>
        </div>
      )}
    </div>
  )
}