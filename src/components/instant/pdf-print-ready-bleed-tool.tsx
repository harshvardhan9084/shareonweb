'use client'

// Print Bleed Builder — prepares a PDF for commercial printing by adding
// bleed, trim marks, and safe-area guides. All processing happens on-device
// using PDF.js (via pdf-lib) and Canvas. No data leaves the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { useFilePick, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, rgb } from 'pdf-lib'

const DEFAULTS = {
  bleedMm: 3,
  pageSize: 'A4',
  cropMarks: true,
  registrationMarks: true,
  safeArea: true
}

const PAGE_SIZES: Record<string, { width: number; height: number }> = {
  A4: { width: 210, height: 297 },
  A5: { width: 148, height: 210 },
  A3: { width: 297, height: 420 },
  Letter: { width: 215.9, height: 279.4 },
  Legal: { width: 215.9, height: 355.6 }
}

export function PdfPrintReadyBleedTool() {
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [progress, setProgress] = useState(0)
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null)
  const [settings, set] = useToolSettings('pdf-print-ready-bleed', DEFAULTS)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    setSourceFile(file)
    setOutputBlob(null)
    setProgress(0)
  }, [])

  const { pick, input } = useFilePick('application/pdf', false, false, onFiles)

  const process = useCallback(async () => {
    if (!sourceFile) {
      toast.error('Upload a PDF first.')
      return
    }
    setProgress(10)
    try {
      const arrayBuffer = await sourceFile.arrayBuffer()
      const srcDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true })
      const srcPages = srcDoc.getPages()
      const bleedPt = settings.bleedMm * 2.83465
      const size = PAGE_SIZES[settings.pageSize]
      const targetW = size.width * 2.83465 + bleedPt * 2
      const targetH = size.height * 2.83465 + bleedPt * 2
      const outDoc = await PDFDocument.create()

      for (let i = 0; i < srcPages.length; i++) {
        const src = srcPages[i]
        const { width, height } = src.getSize()
        const page = outDoc.addPage([targetW, targetH])
        const scale = Math.min((targetW - bleedPt * 2) / width, (targetH - bleedPt * 2) / height)
        const drawW = width * scale
        const drawH = height * scale
        const x = (targetW - drawW) / 2
        const y = (targetH - drawH) / 2

        const embedded = await outDoc.embedPage(src)
        page.drawPage(embedded, { x, y, width: drawW, height: drawH })

        const black = rgb(0, 0, 0)
        const gray = rgb(0.6, 0.6, 0.6)

        if (settings.cropMarks) {
          const mark = 8 * 2.83465
          page.drawLine({ start: { x: bleedPt, y: bleedPt - mark }, end: { x: bleedPt, y: bleedPt }, color: black, thickness: 0.5 })
          page.drawLine({ start: { x: bleedPt - mark, y: bleedPt }, end: { x: bleedPt, y: bleedPt }, color: black, thickness: 0.5 })
          page.drawLine({ start: { x: targetW - bleedPt, y: bleedPt - mark }, end: { x: targetW - bleedPt, y: bleedPt }, color: black, thickness: 0.5 })
          page.drawLine({ start: { x: targetW - bleedPt + mark, y: bleedPt }, end: { x: targetW - bleedPt, y: bleedPt }, color: black, thickness: 0.5 })
          page.drawLine({ start: { x: bleedPt, y: targetH - bleedPt + mark }, end: { x: bleedPt, y: targetH - bleedPt }, color: black, thickness: 0.5 })
          page.drawLine({ start: { x: bleedPt - mark, y: targetH - bleedPt }, end: { x: bleedPt, y: targetH - bleedPt }, color: black, thickness: 0.5 })
          page.drawLine({ start: { x: targetW - bleedPt, y: targetH - bleedPt + mark }, end: { x: targetW - bleedPt, y: targetH - bleedPt }, color: black, thickness: 0.5 })
          page.drawLine({ start: { x: targetW - bleedPt + mark, y: targetH - bleedPt }, end: { x: targetW - bleedPt, y: targetH - bleedPt }, color: black, thickness: 0.5 })
        }

        if (settings.registrationMarks) {
          const r = 4 * 2.83465
          const cx = targetW / 2
          const cy = targetH / 2
          page.drawCircle({ x: cx, y: cy, size: r, borderColor: black, borderWidth: 0.5 })
          page.drawCircle({ x: cx, y: cy, size: r * 0.6, borderColor: black, borderWidth: 0.5 })
          page.drawLine({ start: { x: cx - r * 2, y: cy }, end: { x: cx + r * 2, y: cy }, color: black, thickness: 0.5 })
          page.drawLine({ start: { x: cx, y: cy - r * 2 }, end: { x: cx, y: cy + r * 2 }, color: black, thickness: 0.5 })
        }

        if (settings.safeArea) {
          const safe = 5 * 2.83465
          page.drawRectangle({ x: bleedPt + safe, y: bleedPt + safe, width: targetW - bleedPt * 2 - safe * 2, height: targetH - bleedPt * 2 - safe * 2, borderColor: gray, borderWidth: 0.3 })
        }

        setProgress(Math.round(((i + 1) / srcPages.length) * 90))
      }

      const bytes = await outDoc.save()
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      setOutputBlob(blob)
      setProgress(100)
      toast.success('Print-ready PDF created.')
    } catch {
      toast.error('Failed to process PDF.')
    }
  }, [sourceFile, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label>PDF file</Label>
        {input}
        <Button onClick={pick} variant="outline" className="min-h-11 w-full">
          {sourceFile ? sourceFile.name : 'Choose PDF'}
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="bleed">Bleed (mm)</Label>
        <Select value={String(settings.bleedMm)} onValueChange={(v) => set({ bleedMm: Number(v) })}>
          <SelectTrigger id="bleed" className="min-h-11">
            <span>{settings.bleedMm} mm</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1 mm</SelectItem>
            <SelectItem value="2">2 mm</SelectItem>
            <SelectItem value="3">3 mm</SelectItem>
            <SelectItem value="5">5 mm</SelectItem>
            <SelectItem value="10">10 mm</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="pageSize">Page size</Label>
        <Select value={settings.pageSize} onValueChange={(v) => set({ pageSize: v })}>
          <SelectTrigger id="pageSize" className="min-h-11">
            <span>{settings.pageSize}</span>
          </SelectTrigger>
          <SelectContent>
            {Object.keys(PAGE_SIZES).map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="cropMarks">Crop marks</Label>
        <Switch id="cropMarks" checked={settings.cropMarks} onCheckedChange={(v) => set({ cropMarks: v })} />
      </div>
      <div className="flex items-center justify-between">
        <Label htmlFor="registrationMarks">Registration marks</Label>
        <Switch id="registrationMarks" checked={settings.registrationMarks} onCheckedChange={(v) => set({ registrationMarks: v })} />
      </div>
      <div className="flex items-center justify-between">
        <Label htmlFor="safeArea">Safe-area guide</Label>
        <Switch id="safeArea" checked={settings.safeArea} onCheckedChange={(v) => set({ safeArea: v })} />
      </div>

      <Button onClick={process} className="min-h-11 w-full" disabled={!sourceFile}>
        Build print-ready PDF
      </Button>

      {progress > 0 && progress < 100 && (
        <Progress value={progress} className="h-2" />
      )}

      {outputBlob && (
        <DownloadAllButton
          files={[{ name: 'print-ready.pdf', blob: outputBlob }]}
          archiveName="print-ready.zip"
        />
      )}
    </div>
  )
}