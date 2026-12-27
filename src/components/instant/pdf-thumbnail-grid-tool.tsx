'use client'

// PDF Thumbnail Sheet — renders every page of a PDF as a thumbnail and
// arranges them into a single grid image, fully on-device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { width: 200, columns: 3, background: '#ffffff' }

const BACKGROUNDS = [
  { value: '#ffffff', label: 'White' },
  { value: '#f3f4f6', label: 'Light gray' },
  { value: '#1f2937', label: 'Dark gray' },
  { value: '#000000', label: 'Black' },
]

export function PdfThumbnailGridTool() {
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [sheetUrl, setSheetUrl] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [settings, set] = useToolSettings('pdf-thumbnail-grid', DEFAULTS)
  const { pick, input } = useFilePick('application/pdf', false, false, (files) => {
    const file = files[0]
    if (!file) return
    setPdfFile(file)
    setSheetUrl(null)
  })

  const generate = useCallback(async () => {
    if (!pdfFile) {
      toast.error('Pick a PDF file first.')
      return
    }
    setIsGenerating(true)
    try {
      const pdfBuffer = await pdfFile.arrayBuffer()
      const pdfjs = await import('pdfjs-dist')
      const pdf = await pdfjs.getDocument({ data: pdfBuffer }).promise
      const numPages = pdf.numPages
      const thumbWidth = Math.max(50, Math.min(400, settings.width))
      const cols = Math.max(1, Math.min(8, settings.columns))
      const padding = 12
      const gap = 16
      const thumbHeight = Math.round(thumbWidth * Math.sqrt(2))
      const rows = Math.ceil(numPages / cols)
      const canvasWidth = cols * thumbWidth + (cols + 1) * padding
      const canvasHeight = rows * thumbHeight + (rows + 1) * padding + (rows > 0 ? gap * (rows - 1) : 0)

      const canvas = document.createElement('canvas')
      canvas.width = canvasWidth
      canvas.height = canvasHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas not supported')

      ctx.fillStyle = settings.background
      ctx.fillRect(0, 0, canvasWidth, canvasHeight)

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale: 1 })
        const scale = thumbWidth / viewport.width
        const scaledViewport = page.getViewport({ scale })
        const pageCanvas = document.createElement('canvas')
        pageCanvas.width = Math.floor(scaledViewport.width)
        pageCanvas.height = Math.floor(scaledViewport.height)
        const pageCtx = pageCanvas.getContext('2d')
        if (!pageCtx) continue
        await page.render({ canvasContext: pageCtx, viewport: scaledViewport }).promise
        const col = (i - 1) % cols
        const row = Math.floor((i - 1) / cols)
        const x = padding + col * (thumbWidth + padding)
        const y = padding + row * (thumbHeight + gap)
        ctx.drawImage(pageCanvas, x, y, thumbWidth, thumbHeight)
      }

      const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'))
      const url = URL.createObjectURL(blob)
      setSheetUrl(url)
      toast.success(`Sheet with ${numPages} thumbnails ready.`)
    } catch (err) {
      console.error(err)
      toast.error('Could not read that PDF. Please try another file.')
    } finally {
      setIsGenerating(false)
    }
  }, [pdfFile, settings])

  const downloadSheet = useCallback(() => {
    if (!sheetUrl) return
    fetch(sheetUrl)
      .then((r) => r.blob())
      .then((blob) => {
        const base = pdfFile?.name.replace(/\.pdf$/i, '') || 'pdf'
        downloadBlob(blob, `${base}-thumbnails.png`)
      })
  }, [sheetUrl, pdfFile])

  const preview = useMemo(() => {
    if (!sheetUrl) return null
    return <img src={sheetUrl} alt="Generated thumbnail sheet" className="max-w-full rounded-lg border border-border" />
  }, [sheetUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed entirely in this tab. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="pdf-input">PDF file</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button variant="outline" onClick={pick} className="min-h-11 w-full sm:w-auto">
            {pdfFile ? pdfFile.name : 'Choose PDF'}
          </Button>
          {pdfFile && (
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => { setPdfFile(null); setSheetUrl(null) }}>
              Remove
            </Button>
          )}
        </div>
        {input}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="thumb-width">Thumbnail width (px)</Label>
          <Input
            id="thumb-width"
            type="number"
            min={50}
            max={400}
            step={10}
            value={settings.width}
            onChange={(e) => set({ width: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="columns-select">Columns</Label>
          <Select value={String(settings.columns)} onValueChange={(v) => set({ columns: Number(v) })}>
            <SelectTrigger id="columns-select" className="min-h-11 w-full">
              <SelectValue placeholder="Columns" />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 6, 8].map((n) => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="background-select">Background</Label>
          <Select value={settings.background} onValueChange={(v) => set({ background: v })}>
            <SelectTrigger id="background-select" className="min-h-11 w-full">
              <SelectValue placeholder="Background" />
            </SelectTrigger>
            <SelectContent>
              {BACKGROUNDS.map((b) => (
                <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={generate} disabled={!pdfFile || isGenerating} className="min-h-11 w-full sm:w-auto">
        {isGenerating ? 'Generating…' : 'Generate sheet'}
      </Button>
      {preview}
      {sheetUrl && (
        <Button variant="outline" onClick={downloadSheet} className="min-h-11 w-full sm:w-auto">
          Download PNG
        </Button>
      )}
    </div>
  )
}
