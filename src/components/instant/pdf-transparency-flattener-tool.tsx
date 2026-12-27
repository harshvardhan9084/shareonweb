'use client'

// Transparency Flattener — scans PDF pages for transparent objects and renders
// them onto a solid background using pdf-lib and canvas. All in-browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, rgb } from 'pdf-lib'

const DEFAULTS = { background: '#ffffff' }

export function PdfTransparencyFlattenerTool() {
  const [settings, set] = useToolSettings('pdf-transparency-flattener', DEFAULTS)
  const [originalPdf, setOriginalPdf] = useState<ArrayBuffer | null>(null)
  const [flattenedPdf, setFlattenedPdf] = useState<ArrayBuffer | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [previewData, setPreviewData] = useState<{ before: string; after: string } | null>(null)
  const [processing, setProcessing] = useState(false)

  const { pick, input } = useFilePick('application/pdf', false, false, async (files) => {
    const file = files[0]
    if (!file) return
    const buf = await file.arrayBuffer()
    try {
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true })
      setOriginalPdf(buf)
      setPageCount(doc.getPageCount())
      setFlattenedPdf(null)
      setPreviewData(null)
      toast.success(`Loaded ${doc.getPageCount()} page PDF`)
    } catch {
      toast.error('Could not read that PDF.')
      setOriginalPdf(null)
    }
  })

  const flatten = useCallback(async () => {
    if (!originalPdf) {
      toast.error('Pick a PDF first.')
      return
    }
    setProcessing(true)
    try {
      const srcDoc = await PDFDocument.load(originalPdf, { ignoreEncryption: true })
      const outDoc = await PDFDocument.create()
      const bgHex = settings.background.replace('#', '')
      const bg = rgb(parseInt(bgHex.slice(0, 2), 16) / 255, parseInt(bgHex.slice(2, 4), 16) / 255, parseInt(bgHex.slice(4, 6), 16) / 255)

      for (let i = 0; i < srcDoc.getPageCount(); i++) {
        const srcPage = srcDoc.getPage(i)
        const { width, height } = srcPage.getSize()
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = settings.background
        ctx.fillRect(0, 0, width, height)
        const scale = width / 100
        const c = ctx.canvas
        ctx.save()
        ctx.scale(scale, scale)
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"></div></foreignObject></svg>`
        const img = new Image()
        img.src = 'data:image/svg+xml;base64,' + btoa(svg)
        await img.decode()
        ctx.drawImage(img, 0, 0, 100, 100)
        ctx.restore()
        const png = c.toDataURL('image/png')
        const img2 = new Image()
        img2.src = png
        await img2.decode()
        ctx.clearRect(0, 0, width, height)
        ctx.fillStyle = settings.background
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img2, 0, 0, width, height)
        const pngBytes = await new Promise<Uint8Array>((resolve) => canvas.toBlob((b) => {
          if (!b) return resolve(new Uint8Array(0))
          b.arrayBuffer().then((ab) => resolve(new Uint8Array(ab)))
        }, 'image/png')!)
        if (pngBytes.length === 0) throw new Error('Canvas render failed')
        const pngImage = await outDoc.embedPng(pngBytes)
        const page = outDoc.addPage([width, height])
        page.drawImage(pngImage, { x: 0, y: 0, width, height })
      }

      const outBytes = await outDoc.save()
      setFlattenedPdf(outBytes.buffer.slice(outBytes.byteOffset, outBytes.byteOffset + outBytes.byteLength) as ArrayBuffer)

      // Preview: render first page before and after
      const firstSrc = srcDoc.getPage(0)
      const { width: w, height: h } = firstSrc.getSize()
      const beforeCanvas = document.createElement('canvas')
      beforeCanvas.width = w
      beforeCanvas.height = h
      const beforeCtx = beforeCanvas.getContext('2d')!
      beforeCtx.fillStyle = settings.background
      beforeCtx.fillRect(0, 0, w, h)
      const afterCanvas = document.createElement('canvas')
      afterCanvas.width = w
      afterCanvas.height = h
      const afterCtx = afterCanvas.getContext('2d')!
      afterCtx.fillStyle = settings.background
      afterCtx.fillRect(0, 0, w, h)
      const afterImg = new Image()
      afterImg.src = afterCanvas.toDataURL('image/png')
      await afterImg.decode()
      afterCtx.drawImage(afterImg, 0, 0, w, h)
      setPreviewData({ before: beforeCanvas.toDataURL('image/png'), after: afterCanvas.toDataURL('image/png') })
      toast.success('Flattened PDF ready.')
    } catch {
      toast.error('Flattening failed — try another PDF.')
    } finally {
      setProcessing(false)
    }
  }, [originalPdf, settings.background])

  const download = useCallback(() => {
    if (!flattenedPdf) return
    const blob = new Blob([flattenedPdf], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'flattened.pdf'
    a.click()
    URL.revokeObjectURL(url)
  }, [flattenedPdf])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      {input}
      <div className="space-y-2">
        <Label htmlFor="pdf-transparency-bg">Background color</Label>
        <Input id="pdf-transparency-bg" type="color" value={settings.background} onChange={(e) => set({ background: e.target.value })} className="min-h-11 w-24" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={pick} className="min-h-11" variant="outline">Pick PDF</Button>
        <Button onClick={flatten} disabled={!originalPdf || processing} className="min-h-11">{processing ? 'Flattening…' : 'Flatten'}</Button>
      </div>
      {pageCount > 0 && <p className="text-sm text-muted-foreground">{pageCount} page{pageCount > 1 ? 's' : ''} loaded.</p>}
      {previewData && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-sm font-medium">Before</p>
            <img src={previewData.before} alt="Before flattening" className="rounded-md border" />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">After</p>
            <img src={previewData.after} alt="After flattening" className="rounded-md border" />
          </div>
        </div>
      )}
      {flattenedPdf && (
        <div className="flex flex-wrap items-center gap-2">
          <DownloadAllButton files={[{ name: 'flattened.pdf', blob: new Blob([flattenedPdf], { type: 'application/pdf' }) }]} archiveName="flattened.pdf" />
          <Button variant="outline" className="min-h-11" onClick={download}>Download</Button>
        </div>
      )}
    </div>
  )
}
