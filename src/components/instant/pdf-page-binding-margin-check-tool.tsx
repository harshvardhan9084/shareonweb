'use client'

// PDF Binding Checker — upload a PDF, pick a binding type and spine width,
// and see if your inner margins are safe. Flags risky pages and lets you
// download a highlighted copy with the gutter zone marked. All runs in the
// browser with the PDF.js engine — no upload, no server.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { bindingType: 'perfect' as string, spineWidth: 3 }

const BINDING_INFO = {
  perfect: { label: 'Perfect Binding', gutterFactor: 1.0 },
  saddle: { label: 'Saddle Stitch', gutterFactor: 0.6 },
  spiral: { label: 'Spiral', gutterFactor: 0.8 },
  book: { label: 'Book', gutterFactor: 1.2 },
} as const

export function PdfPageBindingMarginCheckTool() {
  const [settings, set] = useToolSettings('pdf-page-binding-margin-check', DEFAULTS)
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [pages, setPages] = useState<{ number: number; risky: boolean; blob: Blob }[]>([])
  const [analyzing, setAnalyzing] = useState(false)
  const [pageCount, setPageCount] = useState(0)
  const [highlightedBlob, setHighlightedBlob] = useState<Blob | null>(null)
  const workerRef = useRef<string | null>(null)

  const { pick, input } = useFilePick('application/pdf', false, false, async (files) => {
    const file = files[0]
    if (!file) return
    setPdfFile(file)
    setPages([])
    setHighlightedBlob(null)
    await analyzePdf(file)
  })

  const analyzePdf = useCallback(async (file: File) => {
    setAnalyzing(true)
    try {
      const buffer = await file.arrayBuffer()
      const pdfjsLib = await import('pdfjs-dist')
      if (!workerRef.current) {
        const workerBlob = new Blob(
          [await (await fetch('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js')).arrayBuffer()],
          { type: 'application/javascript' }
        )
        workerRef.current = URL.createObjectURL(workerBlob)
      }
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerRef.current
      const doc = await pdfjsLib.getDocument({ data: buffer }).promise
      const total = doc.numPages
      setPageCount(total)

      const newPages: { number: number; risky: boolean; blob: Blob }[] = []
      const gutterMm = settings.spineWidth * BINDING_INFO[settings.bindingType].gutterFactor

      for (let i = 1; i <= total; i++) {
        const page = await doc.getPage(i)
        const viewport = page.getViewport({ scale: 2 })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext('2d')!
        await page.render({ canvasContext: ctx, viewport }).promise

        const textContent = await page.getTextContent()
        const bindingX = (settings.bindingType === 'perfect' || settings.bindingType === 'book') ? viewport.width * 0.1 : viewport.width * 0.05
        const gutterPx = (gutterMm / 25.4) * 96 * 2
        let risky = false
        for (const item of textContent.items) {
          if ('transform' in item && item.transform) {
            const x = item.transform[4]
            const y = item.transform[5]
            if (x < bindingX + gutterPx && x > bindingX - gutterPx) {
              risky = true
              break
            }
          }
        }

        ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)'
        ctx.lineWidth = 3
        ctx.setLineDash([8, 4])
        ctx.strokeRect(bindingX - gutterPx / 2, 0, gutterPx, viewport.height)
        ctx.fillStyle = 'rgba(255, 0, 0, 0.15)'
        ctx.fillRect(bindingX - gutterPx / 2, 0, gutterPx, viewport.height)
        ctx.setLineDash([])

        const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'))
        newPages.push({ number: i, risky, blob })
      }

      setPages(newPages)
      const riskyCount = newPages.filter((p) => p.risky).length
      if (riskyCount > 0) {
        toast.warning(`${riskyCount} of ${total} pages may have text in the gutter zone.`)
      } else {
        toast.success('All page margins look safe for this binding type.')
      }

      const { PDFDocument, rgb } = await import('pdf-lib')
      const highlightDoc = await PDFDocument.load(buffer)
      const pagesArray = highlightDoc.getPages()
      for (let i = 0; i < pagesArray.length; i++) {
        const page = pagesArray[i]
        const { width, height } = page.getSize()
        const bindingX = (settings.bindingType === 'perfect' || settings.bindingType === 'book') ? width * 0.1 : width * 0.05
        const gutterPts = (gutterMm / 25.4) * 72
        page.drawRectangle({
          x: bindingX - gutterPts / 2,
          y: 0,
          width: gutterPts,
          height,
          color: rgb(1, 0, 0),
          opacity: 0.15,
        })
      }
      const bytes = await highlightDoc.save()
      setHighlightedBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
    } catch {
      toast.error('Could not read this PDF. Try another file.')
    } finally {
      setAnalyzing(false)
    }
  }, [settings.bindingType, settings.spineWidth])

  const rerun = useCallback(() => {
    if (pdfFile) analyzePdf(pdfFile)
  }, [pdfFile, analyzePdf])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      {input}
      <div className="space-y-2">
        <Label htmlFor="binding-type">Binding type</Label>
        <Select value={settings.bindingType} onValueChange={(v) => set({ bindingType: v })}>
          <SelectTrigger id="binding-type" className="min-h-11">
            <span>{BINDING_INFO[settings.bindingType].label}</span>
          </SelectTrigger>
          <SelectContent>
            {Object.entries(BINDING_INFO).map(([key, info]) => (
              <SelectItem key={key} value={key}>{info.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Spine width: {settings.spineWidth}mm</Label>
        <Slider
          min={0}
          max={20}
          step={1}
          value={[settings.spineWidth]}
          onValueChange={(v) => set({ spineWidth: v[0] })}
          className="min-h-11"
        />
      </div>
      <div className="flex gap-2">
        <Button onClick={pick} className="min-h-11 flex-1">Upload PDF</Button>
        {pdfFile && (
          <Button onClick={rerun} variant="outline" className="min-h-11" disabled={analyzing}>
            Re-check
          </Button>
        )}
      </div>
      {analyzing && <p className="text-sm text-muted-foreground">Analyzing {pageCount || '…'} pages…</p>}
      {pages.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Page previews</h3>
            <Badge variant={pages.some((p) => p.risky) ? 'destructive' : 'secondary'}>
              {pages.filter((p) => p.risky).length} risky
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {pages.map((p) => (
              <Card key={p.number} className="p-2 space-y-2">
                <div className="relative aspect-[3/4] overflow-hidden rounded-md border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={URL.createObjectURL(p.blob)} alt={`Page ${p.number}`} className="h-full w-full object-contain" />
                  {p.risky && (
                    <Badge className="absolute top-1 right-1" variant="destructive">Risky</Badge>
                  )}
                </div>
                <p className="text-center text-xs text-muted-foreground">Page {p.number}</p>
              </Card>
            ))}
          </div>
          {highlightedBlob && (
            <DownloadAllButton
              files={[{ name: `binding-check-${pdfFile?.name.replace(/\.pdf$/i, '') || 'output'}.pdf`, blob: highlightedBlob }]}
              archiveName="binding-check.zip"
            />
          )}
        </div>
      )}
    </div>
  )
}
