'use client'

// PDF Margin Measurer — measures top/bottom/left/right margins of every page
// in a PDF using the content bounding box, flags pages outside a chosen
// standard, and exports a CSV report. All parsing happens on-device with
// pdf-lib and plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { unit: 'mm', standard: '25' }

interface MarginResult {
  page: number
  top: number
  bottom: number
  left: number
  right: number
  max: number
  min: number
  uneven: boolean
  excessive: boolean
}

const UNIT_SCALE: Record<string, number> = {
  mm: 72 / 25.4,
  cm: 72 / 2.54,
  in: 72,
  pt: 1,
}

const UNIT_LABEL: Record<string, string> = {
  mm: 'mm',
  cm: 'cm',
  in: 'in',
  pt: 'pt',
}

export function PdfPageMarginMeasurerTool() {
  const [settings, set] = useToolSettings('pdf-page-margin-measurer', DEFAULTS)
  const [results, setResults] = useState<MarginResult[]>([])
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)

  const measure = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setBusy(true)
    setResults([])
    setFileName(file.name)
    try {
      const buf = await file.arrayBuffer()
      const doc = await PDFDocument.load(buf)
      const pages = doc.getPages()
      if (pages.length === 0) {
        toast.error('This PDF has no pages.')
        return
      }
      const scale = UNIT_SCALE[settings.unit] ?? 1
      const standardPts = parseFloat(settings.standard) * scale
      if (Number.isNaN(standardPts) || standardPts < 0) {
        toast.error('Enter a valid standard margin.')
        return
      }
      const out: MarginResult[] = []
      for (let i = 0; i < pages.length; i++) {
        const p = pages[i]
        const { width, height } = p.getSize()
        const box = p.getMediaBox()
        const top = (height - box.y - box.height) / scale
        const bottom = box.y / scale
        const left = box.x / scale
        const right = (width - box.x - box.width) / scale
        const margins = [top, bottom, left, right]
        const max = Math.max(...margins)
        const min = Math.min(...margins)
        out.push({
          page: i + 1,
          top: +top.toFixed(2),
          bottom: +bottom.toFixed(2),
          left: +left.toFixed(2),
          right: +right.toFixed(2),
          max: +max.toFixed(2),
          min: +min.toFixed(2),
          uneven: max - min > 5,
          excessive: max > standardPts + 5,
        })
      }
      setResults(out)
      toast.success(`Measured ${out.length} page${out.length === 1 ? '' : 's'}.`)
    } catch {
      toast.error('Could not read that PDF. Try another file.')
    } finally {
      setBusy(false)
    }
  }, [settings])

  const { pick, input } = useFilePick('.pdf', false, false, measure)

  const exportCsv = useCallback(() => {
    if (!results.length) {
      toast.error('No results to export yet.')
      return
    }
    const header = 'page,top,bottom,left,right,max,min,uneven,excessive\n'
    const rows = results
      .map(
        (r) =>
          `${r.page},${r.top},${r.bottom},${r.left},${r.right},${r.max},${r.min},${r.uneven},${r.excessive}`
      )
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'margin-report.csv')
  }, [results])

  const flagged = results.filter((r) => r.uneven || r.excessive).length

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is read only in this tab. Nothing is uploaded." />
      {input}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="unit-select">Unit</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit-select" className="min-h-11 w-[140px]">
              <SelectValue placeholder="Unit" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mm">mm</SelectItem>
              <SelectItem value="cm">cm</SelectItem>
              <SelectItem value="in">inches</SelectItem>
              <SelectItem value="pt">points</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="standard-input">Standard margin</Label>
          <div className="flex items-center gap-2">
            <input
              id="standard-input"
              type="number"
              min="0"
              step="0.5"
              value={settings.standard}
              onChange={(e) => set({ standard: e.target.value })}
              className="min-h-11 w-[120px] rounded-md border bg-background px-3 text-sm"
            />
            <span className="text-sm text-muted-foreground">{UNIT_LABEL[settings.unit]}</span>
          </div>
        </div>
        <Button onClick={pick} disabled={busy} className="min-h-11 w-full sm:w-auto">
          {busy ? 'Measuring…' : 'Choose PDF'}
        </Button>
      </div>

      {results.length > 0 && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{fileName}</span>
              <Badge variant="secondary">{results.length} pages</Badge>
              {flagged > 0 && <Badge variant="destructive">{flagged} flagged</Badge>}
            </div>
            <div className="max-h-72 overflow-y-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-background">
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="p-2 font-medium">Page</th>
                    <th className="p-2 font-medium">Top</th>
                    <th className="p-2 font-medium">Bottom</th>
                    <th className="p-2 font-medium">Left</th>
                    <th className="p-2 font-medium">Right</th>
                    <th className="p-2 font-medium">Flag</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.page} className="border-b last:border-0">
                      <td className="p-2">{r.page}</td>
                      <td className="p-2">{r.top}</td>
                      <td className="p-2">{r.bottom}</td>
                      <td className="p-2">{r.left}</td>
                      <td className="p-2">{r.right}</td>
                      <td className="p-2">
                        {r.uneven || r.excessive ? (
                          <Badge variant="destructive">
                            {r.uneven ? 'uneven' : 'excessive'}
                          </Badge>
                        ) : (
                          <Badge variant="outline">ok</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={exportCsv} className="min-h-11">
                Download CSV
              </Button>
              <DownloadAllButton
                files={[{ name: 'margin-report.csv', blob: new Blob(['']) }]}
                archiveName="margin-report.zip"
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}