'use client'

// PDF Odd/Even Split — splits a PDF into odd and even page groups,
// previews thumbnails of each group, and downloads each as a separate PDF.
// All processing happens in the browser via pdf-lib and Canvas.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { reverseEven: false }

interface PageThumb {
  pageNumber: number
  dataUrl: string
}

export function PdfPageExtractOddEvenTool() {
  const [settings, set] = useToolSettings('pdf-page-extract-odd-even', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [oddThumbs, setOddThumbs] = useState<PageThumb[]>([])
  const [evenThumbs, setEvenThumbs] = useState<PageThumb[]>([])
  const [oddPdf, setOddPdf] = useState<Blob | null>(null)
  const [evenPdf, setEvenPdf] = useState<Blob | null>(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)

  const generateThumb = useCallback(async (pdfDoc: PDFDocument, pageIndex: number): Promise<string> => {
    const page = pdfDoc.getPage(pageIndex)
    const { width, height } = page.getSize()
    const scale = 150 / width
    const canvas = document.createElement('canvas')
    canvas.width = 150
    canvas.height = height * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    ctx.fillStyle = '#f0f0f0'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#999'
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2)
    ctx.fillStyle = '#333'
    ctx.font = '12px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(String(pageIndex + 1), canvas.width / 2, canvas.height / 2)
    return canvas.toDataURL('image/png')
  }, [])

  const processPdf = useCallback(async (arrayBuffer: ArrayBuffer) => {
    setLoading(true)
    setProgress(0)
    try {
      const srcDoc = await PDFDocument.load(arrayBuffer)
      const pageCount = srcDoc.getPageCount()
      if (pageCount === 0) {
        toast.error('The PDF has no pages.')
        return
      }
      const oddDoc = await PDFDocument.create()
      const evenDoc = await PDFDocument.create()
      const oddThumbsTemp: PageThumb[] = []
      const evenThumbsTemp: PageThumb[] = []
      for (let i = 0; i < pageCount; i++) {
        const [copied] = await oddDoc.copyPages(srcDoc, [i])
        const [copiedEven] = await evenDoc.copyPages(srcDoc, [i])
        if (i % 2 === 0) {
          oddDoc.addPage(copied)
          const thumb = await generateThumb(srcDoc, i)
          oddThumbsTemp.push({ pageNumber: i + 1, dataUrl: thumb })
        } else {
          evenDoc.addPage(copiedEven)
          const thumb = await generateThumb(srcDoc, i)
          evenThumbsTemp.push({ pageNumber: i + 1, dataUrl: thumb })
        }
        setProgress(Math.round(((i + 1) / pageCount) * 100))
      }
      if (settings.reverseEven) {
        evenThumbsTemp.reverse()
        const pages = evenDoc.getPages()
        pages.reverse()
        // Rebuild evenDoc with reversed order
        const newEvenDoc = await PDFDocument.create()
        for (const p of pages) {
          const pageIndex = evenDoc.getPages().indexOf(p)
          const [copied] = await newEvenDoc.copyPages(evenDoc, [pageIndex])
          newEvenDoc.addPage(copied)
        }
        const evenBytes = await newEvenDoc.save()
        setEvenPdf(new Blob([evenBytes as BlobPart], { type: 'application/pdf' }))
      } else {
        const evenBytes = await evenDoc.save()
        setEvenPdf(new Blob([evenBytes as BlobPart], { type: 'application/pdf' }))
      }
      const oddBytes = await oddDoc.save()
      setOddPdf(new Blob([oddBytes as BlobPart], { type: 'application/pdf' }))
      setOddThumbs(oddThumbsTemp)
      setEvenThumbs(evenThumbsTemp)
    } catch {
      toast.error('Could not read that PDF. Try another file.')
    } finally {
      setLoading(false)
      setProgress(0)
    }
  }, [settings.reverseEven, generateThumb])

  const onFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    if (!f.name.toLowerCase().endsWith('.pdf') && f.type !== 'application/pdf') {
      toast.error('Please choose a PDF file.')
      return
    }
    setFile(f)
    f.arrayBuffer().then(processPdf)
  }, [processPdf])

  const downloadOdd = useCallback(() => {
    if (oddPdf) downloadBlob(oddPdf, 'odd-pages.pdf')
  }, [oddPdf])

  const downloadEven = useCallback(() => {
    if (evenPdf) downloadBlob(evenPdf, 'even-pages.pdf')
  }, [evenPdf])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed entirely in this tab — nothing is uploaded anywhere." />
      {!file && (
        <DropZone
          onFiles={onFiles}
          title="Drop a PDF here"
          hint="The file never leaves your device"
          accept="application/pdf"
          multiple={false}
        />
      )}
      {file && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Label className="truncate text-sm text-muted-foreground">{file.name}</Label>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => { setFile(null); setOddThumbs([]); setEvenThumbs([]); setOddPdf(null); setEvenPdf(null) }}>
              Choose another
            </Button>
          </div>
          {loading && <Progress value={progress} className="w-full" />}
          <div className="flex items-center gap-2">
            <Switch
              id="reverse-even"
              checked={settings.reverseEven}
              onCheckedChange={(v) => set({ reverseEven: v })}
            />
            <Label htmlFor="reverse-even" className="text-sm">Reverse even pages for duplex printing</Label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Odd pages ({oddThumbs.length})</Label>
              <div className="flex max-h-48 gap-2 overflow-x-auto rounded-md border p-2">
                {oddThumbs.map((t) => (
                  <img key={t.pageNumber} src={t.dataUrl} alt={`Page ${t.pageNumber}`} className="h-24 w-auto shrink-0 rounded border" />
                ))}
              </div>
              <Button onClick={downloadOdd} disabled={!oddPdf} className="min-h-11 w-full">Download odd PDF</Button>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Even pages ({evenThumbs.length})</Label>
              <div className="flex max-h-48 gap-2 overflow-x-auto rounded-md border p-2">
                {evenThumbs.map((t) => (
                  <img key={t.pageNumber} src={t.dataUrl} alt={`Page ${t.pageNumber}`} className="h-24 w-auto shrink-0 rounded border" />
                ))}
              </div>
              <Button onClick={downloadEven} disabled={!evenPdf} className="min-h-11 w-full">Download even PDF</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
