'use client'

// PDF Color Inverter — inverts the colors of every page in a PDF so it
// prints in dark mode. All processing happens in the browser with PDF.js
// and canvas rendering; nothing is ever uploaded.

import { useCallback, useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PdfInvertColorsTool() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useToolSettings('pdf-invert-colors', { quality: 'medium' })

  const handleFile = useCallback((f: File) => {
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    if (f.size > 50 * 1024 * 1024) {
      toast.error('That PDF is too large (max 50 MB).')
      return
    }
    setFile(f)
    setPreviewUrl(null)
  }, [])

  const invertPdf = useCallback(async () => {
    if (!file) {
      toast.error('Drop a PDF first.')
      return
    }
    setBusy(true)
    try {
      const arrayBuffer = await file.arrayBuffer()
      const pdfjsLib = await import('pdfjs-dist')
      pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(
        new Blob([await (await fetch(pdfjsLib.GlobalWorkerOptions.workerSrc)).arrayBuffer()], { type: 'text/javascript' })
      )
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
      const scale = settings.quality === 'high' ? 2 : settings.quality === 'low' ? 0.75 : 1.25
      const pages: Blob[] = []
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext('2d')!
        await page.render({ canvasContext: ctx, viewport }).promise
        ctx.globalCompositeOperation = 'difference'
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        pages.push(await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png')))
      }
      const { PDFDocument } = await import('pdf-lib')
      const outPdf = await PDFDocument.create()
      for (const p of pages) {
        const img = await outPdf.embedPng(p)
        const page = outPdf.addPage([img.width, img.height])
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height })
      }
      const outBytes = await outPdf.save()
      const blob = new Blob([outBytes], { type: 'application/pdf' })
      downloadBlob(blob, safeFilename(file.name, '-inverted'))
      const url = URL.createObjectURL(blob)
      setPreviewUrl(url)
      toast.success('Inverted PDF downloaded.')
    } catch {
      toast.error('Could not invert that PDF.')
    } finally {
      setBusy(false)
    }
  }, [file, settings.quality])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <DropZone onFile={handleFile} accept=".pdf" />
      {file && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Label htmlFor="quality">Quality</Label>
            <Select value={settings.quality} onValueChange={(v) => setSettings({ quality: v })}>
              <SelectTrigger id="quality" className="min-h-11 w-full sm:w-40">
                <SelectValue placeholder="Quality" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={invertPdf} disabled={busy} className="min-h-11 w-full sm:w-auto">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {busy ? 'Inverting…' : 'Invert & Download'}
          </Button>
        </div>
      )}
      {previewUrl && (
        <div className="space-y-2">
          <Label htmlFor="preview">Preview</Label>
          <iframe id="preview" src={previewUrl} className="h-64 w-full rounded-md border bg-background" title="Inverted PDF preview" />
        </div>
      )}
    </div>
  )
}
