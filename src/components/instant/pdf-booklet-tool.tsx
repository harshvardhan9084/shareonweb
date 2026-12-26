'use client'

// Booklet PDF — reorders PDF pages into a fold-and-staple booklet imposition.
// Everything runs on this device with pdf-lib; no files are uploaded.

import { useCallback, useMemo, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfBookletTool() {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<string>('')
  const settings = useToolSettings('sow-pdf-booklet-settings-v1', {
    sheet: 'a4',
    perSheet: 2,
  })

  const sheetMm = useMemo(() => {
    switch (settings.sheet) {
      case 'letter': return { w: 215.9, h: 279.4 }
      case 'legal': return { w: 215.9, h: 355.6 }
      default: return { w: 210, h: 297 }
    }
  }, [settings.sheet])

  const buildOrder = useCallback((count: number) => {
    const pages = settings.perSheet
    const sheets = Math.ceil(count / (pages * 2))
    const total = sheets * pages * 2
    const order: number[] = []
    for (let s = 0; s < sheets; s++) {
      const base = s * pages * 2
      for (let p = 0; p < pages; p++) {
        const front = base + p
        const back = base + pages * 2 - 1 - p
        if (front < count) order.push(front)
        if (back < count) order.push(back)
      }
    }
    return order
  }, [settings.perSheet])

  const run = useCallback(async () => {
    if (!file) {
      toast.error('Drop a PDF file first.')
      return
    }
    setBusy(true)
    try {
      const bytes = await file.arrayBuffer()
      const src = await PDFDocument.load(bytes)
      const count = src.getPageCount()
      if (count < 4) {
        toast.error('A booklet needs at least 4 pages.')
        return
      }
      const order = buildOrder(count)
      const out = await PDFDocument.create()
      const pages = await out.copyPages(src, order)
      pages.forEach((p) => out.addPage(p))
      const pdfBytes = await out.save()
      const blob = new Blob([pdfBytes], { type: 'application/pdf' })
      const base = file.name.replace(/\.pdf$/i, '') || 'booklet'
      downloadBlob(blob, safeFilename(`${base}-booklet.pdf`))
      setPreview(order.map((i) => i + 1).join(' → '))
      toast.success('Booklet PDF created and downloaded.')
    } catch {
      toast.error('Could not read that file. Is it a valid PDF?')
    } finally {
      setBusy(false)
    }
  }, [file, buildOrder])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="sheet-size">Sheet size</Label>
        <Select
          id="sheet-size"
          value={settings.sheet}
          onValueChange={(v) => settings.set({ sheet: v })}
          className="min-h-11"
        >
          <option value="a4">A4 — 210 × 297 mm</option>
          <option value="letter">Letter — 215.9 × 279.4 mm</option>
          <option value="legal">Legal — 215.9 × 355.6 mm</option>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="per-sheet">Pages per sheet</Label>
        <Select
          id="per-sheet"
          value={String(settings.perSheet)}
          onValueChange={(v) => settings.set({ perSheet: Number(v) })}
          className="min-h-11"
        >
          <option value="2">2 (fold once)</option>
          <option value="4">4 (fold twice)</option>
        </Select>
      </div>
      <DropZone
        accept="application/pdf"
        onFile={(f) => {
          setFile(f)
          setPreview('')
        }}
        className="min-h-44"
      />
      {file && (
        <p className="text-sm text-muted-foreground break-all">
          {file.name} — {file.size} bytes
        </p>
      )}
      <Button onClick={run} disabled={busy} className="min-h-11 w-full sm:w-auto">
        <BookOpen className="mr-2 h-4 w-4" />
        {busy ? 'Working…' : 'Create booklet'}
      </Button>
      {preview && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Page order:</p>
          <code className="block rounded-md border bg-background p-3 text-sm break-all">{preview}</code>
          <p className="text-xs text-muted-foreground">
            Print double-sided, fold, and staple. Sheet: {sheetMm.w} × {sheetMm.h} mm.
          </p>
        </div>
      )}
    </div>
  )
}
