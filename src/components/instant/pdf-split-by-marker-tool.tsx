'use client'

// Split by Marker — Load a PDF, see its pages as thumbnails, and click between
// pages to place split markers. Each segment becomes its own PDF; you can
// download them individually or as a zip. Everything runs in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { DownloadAllButton, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

export function PdfSplitByMarkerTool() {
  const [, set] = useToolSettings('pdf-split-by-marker', DEFAULTS)
  const [pages, setPages] = useState<{ blob: Blob; url: string }[]>([])
  const [markers, setMarkers] = useState<Set<number>>(new Set())
  const [segments, setSegments] = useState<{ name: string; blob: Blob }[]>([])
  const [loading, setLoading] = useState(false)

  const splitPdf = useCallback(async (file: File) => {
    setLoading(true)
    try {
      const buf = await file.arrayBuffer()
      const { PDFDocument } = await import('pdf-lib')
      const doc = await PDFDocument.load(buf)
      const count = doc.getPageCount()
      const pageBlobs: { blob: Blob; url: string }[] = []
      for (let i = 0; i < count; i++) {
        const sub = await PDFDocument.create()
        const [copied] = await sub.copyPages(doc, [i])
        sub.addPage(copied)
        const bytes = await sub.save()
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
        pageBlobs.push({ blob, url: URL.createObjectURL(blob) })
      }
      setPages(pageBlobs)
      setMarkers(new Set())
      setSegments([])
    } catch {
      toast.error('Could not read that PDF.')
    } finally {
      setLoading(false)
    }
  }, [])

  const toggleMarker = useCallback((index: number) => {
    setMarkers((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }, [])

  const buildSegments = useCallback(async () => {
    if (!pages.length) return
    const sorted = [...markers].sort((a, b) => a - b)
    const bounds = [0, ...sorted, pages.length]
    const { PDFDocument } = await import('pdf-lib')
    const segs: { name: string; blob: Blob }[] = []
    for (let s = 0; s < bounds.length - 1; s++) {
      const start = bounds[s]
      const end = bounds[s + 1]
      if (start >= end) continue
      const doc = await PDFDocument.create()
      const src = await PDFDocument.load(await pages[0].blob.arrayBuffer())
      const copied = await doc.copyPages(src, Array.from({ length: end - start }, (_, i) => start + i))
      copied.forEach((p) => doc.addPage(p))
      const bytes = await doc.save()
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      segs.push({ name: `split-${s + 1}.pdf`, blob })
    }
    setSegments(segs)
    if (!segs.length) toast.error('No pages to split.')
  }, [pages, markers])

  const clearAll = useCallback(() => {
    setPages([])
    setMarkers(new Set())
    setSegments([])
  }, [])

  const segmentCounts = useCallback(() => {
    const sorted = [...markers].sort((a, b) => a - b)
    const bounds = [0, ...sorted, pages.length]
    const counts: number[] = []
    for (let i = 0; i < bounds.length - 1; i++) {
      const c = bounds[i + 1] - bounds[i]
      if (c > 0) counts.push(c)
    }
    return counts
  }, [markers, pages.length])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF never leaves this device. All splitting happens in your browser." />
      <DropZone
        onFiles={(files) => {
          if (files[0]) splitPdf(files[0])
        }}
        title="Drop a PDF to split"
        hint="You'll see thumbnails of every page."
        accept="application/pdf"
        multiple={false}
      />
      {pages.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Pages ({pages.length})</Label>
            <Button variant="outline" size="sm" className="min-h-11" onClick={clearAll}>
              Clear
            </Button>
          </div>
          <div className="flex flex-wrap gap-3">
            {pages.map((page, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <img src={page.url} alt={`Page ${i + 1}`} className="h-40 w-auto rounded-md border border-border object-contain" />
                <span className="text-xs text-muted-foreground">{i + 1}</span>
                {i < pages.length - 1 && (
                  <Button
                    variant={markers.has(i) ? 'default' : 'outline'}
                    size="sm"
                    className="min-h-11 min-w-11"
                    onClick={() => toggleMarker(i)}
                    aria-label={markers.has(i) ? `Remove split after page ${i + 1}` : `Split after page ${i + 1}`}
                  >
                    {markers.has(i) ? '|' : '•'}
                  </Button>
                )}
              </div>
            ))}
          </div>
          {segmentCounts().length > 0 && (
            <div className="flex flex-wrap gap-2">
              {segmentCounts().map((c, i) => (
                <Badge key={i} variant="secondary">
                  Segment {i + 1}: {c} page{c === 1 ? '' : 's'}
                </Badge>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11" onClick={buildSegments} disabled={loading}>
              {loading ? 'Splitting…' : 'Build segments'}
            </Button>
            {segments.length > 0 && (
              <>
                <DownloadAllButton files={segments} archiveName="splits.zip" />
                {segments.map((seg, i) => (
                  <Button
                    key={i}
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() => downloadBlob(seg.blob, seg.name)}
                  >
                    {seg.name}
                  </Button>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}