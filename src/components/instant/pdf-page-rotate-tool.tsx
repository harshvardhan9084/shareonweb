'use client'

// Rotate PDF Pages — rotate all or selected pages of a PDF by 90 or 180 degrees.
// Uses pdf-lib in the browser; no file ever leaves this device.

import { useCallback, useState } from 'react'
import { RotateCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { PrivacyStrip, DropZone, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

export function PdfPageRotateTool() {
  const [file, setFile] = useState<File | null>(null)
  const [angle, setAngle] = useState<'90' | '180' | '270'>('90')
  const [selected, setSelected] = useState<number[]>([])
  const [allPages, setAllPages] = useState(true)
  const [pageCount, setPageCount] = useState(0)
  const [busy, setBusy] = useState(false)

  const settings = useToolSettings('sow-pdf-page-rotate-settings-v1', { angle: '90' })

  const handleFile = useCallback(async (f: File) => {
    if (!f.type.includes('pdf') && !f.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    setFile(f)
    try {
      const buf = await f.arrayBuffer()
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true })
      const n = doc.getPageCount()
      setPageCount(n)
      setSelected([])
      setAllPages(true)
      if (n === 0) toast.error('This PDF has no pages.')
    } catch {
      toast.error('Could not read that PDF.')
      setFile(null)
    }
  }, [])

  const togglePage = useCallback((i: number) => {
    setSelected(prev => prev.includes(i) ? prev.filter(p => p !== i) : [...prev, i])
  }, [])

  const run = useCallback(async () => {
    if (!file) {
      toast.error('Pick a PDF first.')
      return
    }
    if (!allPages && selected.length === 0) {
      toast.error('Select at least one page.')
      return
    }
    setBusy(true)
    try {
      const buf = await file.arrayBuffer()
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true })
      const deg = parseInt(settings.angle || angle, 10)
      const pagesToRotate = allPages
        ? doc.getPageIndices()
        : selected
      for (const idx of pagesToRotate) {
        const page = doc.getPage(idx)
        const current = page.getRotation().angle
        page.setRotation((current + deg) % 360)
      }
      const out = await doc.save()
      const blob = new Blob([out], { type: 'application/pdf' })
      const base = file.name.replace(/\.pdf$/i, '')
      downloadBlob(blob, safeFilename(`${base}-rotated.pdf`))
      toast.success('Rotated PDF downloaded.')
    } catch {
      toast.error('Rotation failed. Try another PDF.')
    } finally {
      setBusy(false)
    }
  }, [file, allPages, selected, angle, settings.angle])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      <DropZone onFile={handleFile} accept="application/pdf" />
      {file && (
        <>
          <div className="text-sm text-muted-foreground">
            {file.name} · {pageCount} page{pageCount === 1 ? '' : 's'}
          </div>
          <div className="space-y-2">
            <Label htmlFor="angle">Rotation</Label>
            <Select
              id="angle"
              value={settings.angle || angle}
              onValueChange={(v) => settings.update({ angle: v })}
            >
              <option value="90">90° clockwise</option>
              <option value="270">90° counterclockwise</option>
              <option value="180">180°</option>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="all-pages"
              checked={allPages}
              onCheckedChange={(v: boolean) => {
                setAllPages(v)
                if (v) setSelected([])
              }}
            />
            <Label htmlFor="all-pages" className="font-normal">All pages</Label>
          </div>
          {!allPages && (
            <ScrollArea className="h-32 rounded-md border">
              <div className="p-2 space-y-1">
                {Array.from({ length: pageCount }, (_, i) => (
                  <label key={i} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-muted cursor-pointer">
                    <Checkbox
                      checked={selected.includes(i)}
                      onCheckedChange={() => togglePage(i)}
                    />
                    <span className="text-sm">Page {i + 1}</span>
                  </label>
                ))}
              </div>
            </ScrollArea>
          )}
          <Button onClick={run} disabled={busy} className="min-h-11 w-full sm:w-auto">
            <RotateCw className="mr-2 h-4 w-4" />
            {busy ? 'Rotating…' : 'Rotate & Download'}
          </Button>
        </>
      )}
    </div>
  )
}
