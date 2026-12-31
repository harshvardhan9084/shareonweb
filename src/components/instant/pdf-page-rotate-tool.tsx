'use client'

// Rotate PDF Pages — rotate all or selected pages of a PDF by 90, 180, or 270 degrees.
// Uses pdf-lib entirely in the browser; no file ever leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { PDFDocument, degrees } from 'pdf-lib'

const DEFAULTS = { angle: '90', pages: '' }

export function PdfPageRotateTool() {
  const [file, setFile] = useState<File | null>(null)
  const [settings, set] = useToolSettings('pdf-page-rotate', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    toast.success(`${f.name} loaded`)
  }, [])

  const runRotate = useCallback(async () => {
    if (!file) {
      toast.error('Drop a PDF file first.')
      return
    }
    try {
      const bytes = await file.arrayBuffer()
      const pdf = await PDFDocument.load(bytes)
      const pageCount = pdf.getPageCount()
      if (pageCount === 0) {
        toast.error('This PDF has no pages to rotate.')
        return
      }
      const angle = parseInt(settings.angle, 10)
      const selected = settings.pages
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
        .map((s) => parseInt(s, 10) - 1)
        .filter((n) => !isNaN(n) && n >= 0 && n < pageCount)

      const pagesToRotate = selected.length > 0 ? selected : Array.from({ length: pageCount }, (_, i) => i)
      if (pagesToRotate.length === 0) {
        toast.error('No valid page numbers entered.')
        return
      }
      for (const idx of pagesToRotate) {
        pdf.getPage(idx).setRotation(degrees(angle))
      }
      const outBytes = await pdf.save()
      const outBlob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' })
      const outName = file.name.replace(/\.pdf$/i, '') + '-rotated.pdf'
      downloadBlob(outBlob, outName)
      toast.success(`Rotated ${pagesToRotate.length} page${pagesToRotate.length === 1 ? '' : 's'}.`)
    } catch {
      toast.error('Could not read that PDF. Is it a valid file?')
    }
  }, [file, settings])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your PDF is processed in this tab with pdf-lib — nothing is uploaded." />
      {!file ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop your PDF here"
          hint="or click to browse — the file stays on this device"
          accept="application/pdf"
          multiple={false}
        />
      ) : (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium truncate">{file.name}</span>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => setFile(null)}>
              Choose another
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="angle-select">Rotation angle</Label>
              <Select value={settings.angle} onValueChange={(v) => set({ angle: v })}>
                <SelectTrigger id="angle-select" className="min-h-11 w-full">
                  <span>{settings.angle}°</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="90">90° clockwise</SelectItem>
                  <SelectItem value="180">180°</SelectItem>
                  <SelectItem value="270">270° clockwise</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pages-input">Pages (leave empty for all)</Label>
              <Input
                id="pages-input"
                placeholder="e.g. 1, 3, 5"
                value={settings.pages}
                onChange={(e) => set({ pages: e.target.value })}
                className="min-h-11"
              />
            </div>
          </div>
          <Button onClick={runRotate} className="min-h-11 w-full">
            Rotate PDF
          </Button>
        </div>
      )}
    </div>
  )
}
