'use client'

// PDF Page Pairer — merge PDF pages into single sheets (spreads, odd/even, or custom pairs).
// All processing happens in this tab using the built-in PDF and Canvas APIs.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'spread', gutter: 24, marginGuide: false }

interface PdfDoc {
  numPages: number
  getPage: (n: number) => Promise<any>
}

declare global {
  interface Window { pdfjsLib?: any }
}

type Pair = [number, number | null]

export function PdfPagePairerTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pairSpec, setPairSpec] = useState('')
  const [preview, setPreview] = useState<string[]>([])
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null)
  const [busy, setBusy] = useState(false)
  const [settings, set] = useToolSettings('pdf-page-pairer', DEFAULTS)
  const docRef = useRef<PdfDoc | null>(null)

  const { pick, input } = useFilePick('application/pdf', false, false, async (files) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    setOutputBlob(null)
    setPreview([])
    try {
      const buf = await f.arrayBuffer()
      const pdfjs = window.pdfjsLib
      if (!pdfjs) throw new Error('PDF engine unavailable')
      const doc = await pdfjs.getDocument({ data: buf }).promise
      docRef.current = doc
      const count = doc.numPages
      const pairs = buildPairs(count, settings.mode, pairSpec)
      const urls = await Promise.all(pairs.map((p) => renderPair(doc, p, settings.gutter, settings.marginGuide)))
      setPreview(urls)
      toast.success(`${pairs.length} pair${pairs.length === 1 ? '' : 's'} ready`)
    } catch {
      toast.error('Could not read this PDF.')
    }
  })

  const buildPairs = useCallback((count: number, mode: string, spec: string): Pair[] => {
    if (mode === 'odd-even') {
      const odd = Array.from({ length: Math.ceil(count / 2) }, (_, i) => i * 2 + 1)
      const even = Array.from({ length: Math.floor(count / 2) }, (_, i) => i * 2 + 2)
      return odd.map((o, i): Pair => [o, even[i] || null])
    }
    if (mode === 'custom') {
      const lines = spec.split('\n').map((l) => l.trim()).filter(Boolean)
      return lines.map((line): Pair | null => {
        const parts = line.split(/[,\s]+/).map(Number).filter((n) => n > 0 && n <= count)
        return parts.length ? [parts[0], parts[1] || null] : null
      }).filter((p): p is Pair => p !== null)
    }
    // spread
    return Array.from({ length: Math.ceil(count / 2) }, (_, i): Pair => [i * 2 + 1, i * 2 + 2 <= count ? i * 2 + 2 : null])
  }, [])

  const renderPair = async (doc: PdfDoc, pair: Pair, gutter: number, marginGuide: boolean) => {
    const p1 = await doc.getPage(pair[0])
    const v1 = p1.getViewport({ scale: 1 })
    const p2 = pair[1] ? await doc.getPage(pair[1]) : null
    const v2 = p2 ? p2.getViewport({ scale: 1 }) : null
    const scale = 1.5
    const w = Math.round((v1.width + (v2 ? v2.width : 0) + gutter / scale) * scale)
    const h = Math.round(Math.max(v1.height, v2 ? v2.height : 0) * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    await p1.render({ canvasContext: ctx, viewport: p1.getViewport({ scale }) }).promise
    if (p2 && v2) {
      const x = Math.round((v1.width + gutter / scale) * scale)
      await p2.render({ canvasContext: ctx, viewport: p2.getViewport({ scale }), transform: [1, 0, 0, 1, x, 0] }).promise
    }
    if (marginGuide) {
      const midX = Math.round((v1.width + gutter / (2 * scale)) * scale)
      ctx.strokeStyle = 'rgba(255,0,0,0.5)'
      ctx.lineWidth = 1
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(midX, 0)
      ctx.lineTo(midX, h)
      ctx.stroke()
      ctx.setLineDash([])
    }
    return canvas.toDataURL('image/png')
  }

  const generatePdf = useCallback(async () => {
    if (!docRef.current || !file) {
      toast.error('Upload a PDF first.')
      return
    }
    setBusy(true)
    try {
      const doc = docRef.current
      const pairs = buildPairs(doc.numPages, settings.mode, pairSpec)
      if (pairs.length === 0) {
        toast.error('No valid pairs to generate.')
        return
      }
      const { PDFDocument } = await import('pdf-lib')
      const out = await PDFDocument.create()
      for (const pair of pairs) {
        const canvas = document.createElement('canvas')
        const p1 = await doc.getPage(pair[0])
        const v1 = p1.getViewport({ scale: 1 })
        const p2 = pair[1] ? await doc.getPage(pair[1]) : null
        const v2 = p2 ? p2.getViewport({ scale: 1 }) : null
        const scale = 2
        const w = Math.round((v1.width + (v2 ? v2.width : 0) + settings.gutter / scale) * scale)
        const h = Math.round(Math.max(v1.height, v2 ? v2.height : 0) * scale)
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, w, h)
        await p1.render({ canvasContext: ctx, viewport: p1.getViewport({ scale }) }).promise
        if (p2 && v2) {
          const x = Math.round((v1.width + settings.gutter / scale) * scale)
          await p2.render({ canvasContext: ctx, viewport: p2.getViewport({ scale }), transform: [1, 0, 0, 1, x, 0] }).promise
        }
        const png = canvas.toDataURL('image/png')
        const img = await out.embedPng(png)
        const page = out.addPage([w, h])
        page.drawImage(img, { x: 0, y: 0, width: w, height: h })
      }
      const bytes = await out.save()
      setOutputBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }))
      toast.success('PDF generated')
    } catch {
      toast.error('Failed to generate PDF.')
    } finally {
      setBusy(false)
    }
  }, [file, settings, pairSpec, buildPairs])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      {input}
      <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
        {file ? 'Choose another PDF' : 'Upload PDF'}
      </Button>
      {file && <Badge variant="secondary">{file.name}</Badge>}

      <div className="space-y-2">
        <Label htmlFor="mode">Pairing mode</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="mode" className="min-h-11">
            <span>{settings.mode === 'spread' ? 'Side-by-side spreads' : settings.mode === 'odd-even' ? 'Odd/even pages' : 'Custom pairs'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="spread">Side-by-side spreads</SelectItem>
            <SelectItem value="odd-even">Odd/even pages</SelectItem>
            <SelectItem value="custom">Custom pairs</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.mode === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="pairs">Custom pairs (one per line, e.g. 1,2)</Label>
          <Textarea id="pairs" value={pairSpec} onChange={(e) => setPairSpec(e.target.value)} placeholder="1,2\n3,4" className="min-h-24" />
        </div>
      )}

      <div className="space-y-2">
        <Label>Gutter gap (px)</Label>
        <Slider min={0} max={120} step={4} value={[settings.gutter]} onValueChange={([v]) => set({ gutter: v })} />
      </div>

      <div className="flex items-center gap-2">
        <Switch id="marginGuide" checked={settings.marginGuide} onCheckedChange={(v) => set({ marginGuide: v })} />
        <Label htmlFor="marginGuide">Show margin guide in preview</Label>
      </div>

      <Button onClick={generatePdf} disabled={busy || !file} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Working...' : 'Generate PDF'}
      </Button>

      {outputBlob && (
        <DownloadAllButton files={[{ name: 'paired.pdf', blob: outputBlob }]} archiveName="paired-pages.zip" />
      )}

      {preview.length > 0 && (
        <div className="space-y-3">
          <Label>Preview</Label>
          <div className="grid gap-3 sm:grid-cols-2">
            {preview.map((url, i) => (
              <img key={i} src={url} alt={`Pair ${i + 1}`} className="w-full rounded-md border border-border" />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}