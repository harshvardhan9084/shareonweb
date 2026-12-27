'use client'

// PDF Orientation Checker — scans a PDF's /Rotate entries and page dimensions,
// flags pages that differ from the majority orientation, and lets the user
// rotate them to match. All processing happens in this tab with pdf-lib.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, RotationTypes } from 'pdf-lib'

const DEFAULTS = { rotation: '90' as '90' | '270' | '180' }

interface PageInfo {
  index: number
  width: number
  height: number
  rotate: number
  isLandscape: boolean
  mismatched: boolean
}

function orientationOf(page: { getWidth(): number; getHeight(): number; getRotation(): { angle: number } }) {
  const angle = ((page.getRotation().angle % 360) + 360) % 360
  const w = page.getWidth()
  const h = page.getHeight()
  const isLandscape = angle % 180 === 90 ? w < h : w > h
  return { isLandscape, angle }
}

export function PdfOrientationCheckTool() {
  const [pages, setPages] = useState<PageInfo[]>([])
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [sourceDoc, setSourceDoc] = useState<PDFDocument | null>(null)
  const [busy, setBusy] = useState(false)
  const [settings, set] = useToolSettings('pdf-orientation-check', DEFAULTS)
  const fileRef = useRef<File | null>(null)

  const { pick, input } = useFilePick('application/pdf', false, false, async (files) => {
    const file = files[0]
    if (!file) return
    fileRef.current = file
    try {
      const buf = await file.arrayBuffer()
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true })
      setSourceDoc(doc)
      const infos: PageInfo[] = []
      const orientations: boolean[] = []
      for (let i = 0; i < doc.getPageCount(); i++) {
        const page = doc.getPage(i)
        const { isLandscape } = orientationOf(page)
        orientations.push(isLandscape)
        infos.push({
          index: i,
          width: Math.round(page.getWidth()),
          height: Math.round(page.getHeight()),
          rotate: ((page.getRotation().angle % 360) + 360) % 360,
          isLandscape,
          mismatched: false,
        })
      }
      const majority = orientations.filter(Boolean).length >= orientations.length / 2
      infos.forEach((p) => (p.mismatched = p.isLandscape !== majority))
      setPages(infos)
      setSelected(new Set(infos.filter((p) => p.mismatched).map((p) => p.index)))
      if (!infos.some((p) => p.mismatched)) {
        toast.success('All pages share the same orientation.')
      } else {
        toast.info(`${infos.filter((p) => p.mismatched).length} page(s) differ from the majority.`)
      }
    } catch {
      toast.error('Could not read that PDF. Try a different file.')
      setPages([])
      setSourceDoc(null)
    }
  })

  const toggle = useCallback((i: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })
  }, [])

  const fix = useCallback(async () => {
    if (!sourceDoc || selected.size === 0) {
      toast.error('Select at least one page to rotate.')
      return
    }
    setBusy(true)
    try {
      const doc = sourceDoc
      const delta = settings.rotation === '90' ? 90 : settings.rotation === '270' ? -90 : 180
      for (const idx of selected) {
        const page = doc.getPage(idx)
        const current = page.getRotation().angle
        page.setRotation({ angle: current + delta, type: RotationTypes.Degrees })
      }
      const bytes = await doc.save()
      const blob = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })
      const name = fileRef.current ? fileRef.current.name.replace(/\.pdf$/i, '') + '-orientation-fixed.pdf' : 'orientation-fixed.pdf'
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = name
      link.click()
      URL.revokeObjectURL(link.href)
      toast.success('Corrected PDF downloaded.')
      const infos: PageInfo[] = []
      const orientations: boolean[] = []
      for (let i = 0; i < doc.getPageCount(); i++) {
        const page = doc.getPage(i)
        const { isLandscape } = orientationOf(page)
        orientations.push(isLandscape)
        infos.push({
          index: i,
          width: Math.round(page.getWidth()),
          height: Math.round(page.getHeight()),
          rotate: ((page.getRotation().angle % 360) + 360) % 360,
          isLandscape,
          mismatched: false,
        })
      }
      const majority = orientations.filter(Boolean).length >= orientations.length / 2
      infos.forEach((p) => (p.mismatched = p.isLandscape !== majority))
      setPages(infos)
      setSelected(new Set(infos.filter((p) => p.mismatched).map((p) => p.index)))
    } catch {
      toast.error('Failed to rotate pages.')
    } finally {
      setBusy(false)
    }
  }, [sourceDoc, selected, settings.rotation])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed in this tab with pdf-lib. Nothing is uploaded." />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
          Choose PDF
        </Button>
        {input}
        {fileRef.current && <span className="text-sm text-muted-foreground">{fileRef.current.name}</span>}
      </div>
      {pages.length > 0 && (
        <>
          <div className="space-y-2">
            <Label>Rotation to apply</Label>
            <Select value={settings.rotation} onValueChange={(v) => set({ rotation: v as '90' | '270' | '180' })}>
              <SelectTrigger id="rotation-select" className="min-h-11 w-full sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="90">90° clockwise</SelectItem>
                <SelectItem value="270">90° counterclockwise</SelectItem>
                <SelectItem value="180">180°</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            {pages.map((p) => (
              <div key={p.index} className="flex items-center gap-3 rounded-md border border-border p-3">
                <Checkbox id={`page-${p.index}`} checked={selected.has(p.index)} onCheckedChange={() => toggle(p.index)} className="h-5 w-5" />
                <Label htmlFor={`page-${p.index}`} className="flex-1 text-sm font-normal">
                  Page {p.index + 1} — {p.width}×{p.height}pt (rot {p.rotate}°)
                </Label>
                {p.mismatched ? (
                  <Badge variant="destructive">Mismatch</Badge>
                ) : (
                  <Badge variant="outline">OK</Badge>
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={fix} disabled={busy || selected.size === 0} className="min-h-11 w-full sm:w-auto">
              {busy ? 'Working…' : `Rotate selected (${selected.size})`}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
