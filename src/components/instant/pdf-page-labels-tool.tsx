'use client'

// PDF Page Labels — rewrites page label metadata in a PDF so viewers show
// custom labels (Roman numerals, section names, etc.) without changing page art.
// Runs 100% in the browser with pdf-lib — nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useFilePick, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, PDFName } from 'pdf-lib'
import { Trash2, Plus, Download } from 'lucide-react'

const DEFAULTS = { startPage: '1', endPage: '1', prefix: '', style: 'roman' }

interface LabelRange {
  start: number
  end: number
  prefix: string
  style: 'roman' | 'decimal' | 'alpha' | 'custom'
  customFormat?: string
}

function toRoman(num: number): string {
  if (num < 1) return String(num)
  const map: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ]
  let result = ''
  for (const [value, symbol] of map) {
    while (num >= value) {
      result += symbol
      num -= value
    }
  }
  return result
}

function toAlpha(num: number): string {
  let s = ''
  let n = num
  while (n > 0) {
    n -= 1
    s = String.fromCharCode(65 + (n % 26)) + s
    n = Math.floor(n / 26)
  }
  return s || 'A'
}

function buildLabel(r: LabelRange, pageNum: number): string {
  const offset = pageNum - r.start + 1
  let base = ''
  switch (r.style) {
    case 'roman': base = toRoman(offset); break
    case 'decimal': base = String(offset); break
    case 'alpha': base = toAlpha(offset); break
    case 'custom': base = (r.customFormat || '{n}').replace('{n}', String(offset)); break
  }
  return r.prefix ? `${r.prefix} ${base}` : base
}

export function PdfPageLabelsTool() {
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null)
  const [fileName, setFileName] = useState('')
  const [pageCount, setPageCount] = useState(0)
  const [ranges, setRanges] = useState<LabelRange[]>([])
  const [settings, set] = useToolSettings('pdf-page-labels', DEFAULTS)

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true })
      setPdfBytes(bytes)
      setFileName(file.name)
      setPageCount(doc.getPageCount())
      setRanges([])
      set({ startPage: '1', endPage: String(doc.getPageCount()), prefix: '', style: 'roman' })
      toast.success(`Loaded ${file.name} — ${doc.getPageCount()} pages`)
    } catch {
      toast.error('Could not read that PDF. Try another file.')
    }
  }, [set])

  const { pick, input } = useFilePick('.pdf', false, false, handleFiles)

  const addRange = useCallback(() => {
    const start = parseInt(settings.startPage, 10)
    const end = parseInt(settings.endPage, 10)
    if (isNaN(start) || isNaN(end) || start < 1 || end > pageCount || start > end) {
      toast.error('Enter valid page numbers within the document range.')
      return
    }
    const overlap = ranges.some(r => !(end < r.start || start > r.end))
    if (overlap) {
      toast.error('Ranges overlap. Each page can have only one label.')
      return
    }
    const newRange: LabelRange = {
      start,
      end,
      prefix: settings.prefix.trim(),
      style: settings.style as LabelRange['style'],
      customFormat: settings.style === 'custom' ? settings.prefix || '{n}' : undefined
    }
    setRanges([...ranges, newRange].sort((a, b) => a.start - b.start))
  }, [settings, ranges, pageCount])

  const removeRange = useCallback((index: number) => {
    setRanges(ranges.filter((_, i) => i !== index))
  }, [ranges])

  const labelsForPage = useCallback((page: number) => {
    const r = ranges.find(r => page >= r.start && page <= r.end)
    return r ? buildLabel(r, page) : String(page)
  }, [ranges])

  const exportPdf = useCallback(async () => {
    if (!pdfBytes || ranges.length === 0) {
      toast.error('Add at least one label range first.')
      return
    }
    try {
      const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true })
      const pages = doc.getPages()
      for (const r of ranges) {
        for (let i = r.start; i <= r.end; i++) {
          const page = pages[i - 1]
          const label = buildLabel(r, i)
          page.node.set(PDFName.of('Label'), PDFName.of(label))
        }
      }
      const out = await doc.save()
      const blob = new Blob([out as unknown as BlobPart], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName.replace(/\.pdf$/i, '') + '-labeled.pdf'
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Labeled PDF downloaded.')
    } catch {
      toast.error('Failed to write labels to the PDF.')
    }
  }, [pdfBytes, ranges, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves your device." />
      {input}
      {!pdfBytes ? (
        <button
          onClick={pick}
          className="flex min-h-11 w-full flex-col items-center justify-center rounded-md border-2 border-dashed border-border bg-background p-8 text-center hover:border-primary"
        >
          <span className="text-sm font-medium">Click to pick a PDF file</span>
          <span className="text-xs text-muted-foreground">Supports .pdf up to your browser's limit</span>
        </button>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{fileName}</Badge>
            <Badge variant="outline">{pageCount} pages</Badge>
            <Badge variant="outline">{formatBytes(pdfBytes.length)}</Badge>
          </div>

          <div className="grid gap-3 rounded-md border p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="start-page">Start page</Label>
              <Input
                id="start-page"
                type="number"
                min={1}
                max={pageCount}
                value={settings.startPage}
                onChange={(e) => set({ startPage: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="end-page">End page</Label>
              <Input
                id="end-page"
                type="number"
                min={1}
                max={pageCount}
                value={settings.endPage}
                onChange={(e) => set({ endPage: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="label-style">Label style</Label>
              <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
                <SelectTrigger id="label-style" className="min-h-11">
                  <span>{settings.style === 'roman' ? 'Roman numerals' : settings.style === 'decimal' ? 'Numbers (1, 2, 3)' : settings.style === 'alpha' ? 'Letters (A, B, C)' : 'Custom format'}</span>
                </SelectTrigger>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="prefix">Prefix (optional)</Label>
              <Input
                id="prefix"
                placeholder={settings.style === 'custom' ? 'Chapter {n}' : 'Chapter'}
                value={settings.prefix}
                onChange={(e) => set({ prefix: e.target.value })}
                className="min-h-11"
              />
            </div>
          </div>

          <Button onClick={addRange} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add label range
          </Button>

          {ranges.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Label ranges</h3>
              {ranges.map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                  <span className="text-sm">
                    Pages {r.start}–{r.end}: <span className="font-medium">{r.prefix ? r.prefix + ' ' : ''}{r.style === 'roman' ? 'i, ii, iii…' : r.style === 'decimal' ? '1, 2, 3…' : r.style === 'alpha' ? 'A, B, C…' : r.customFormat}</span>
                  </span>
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeRange(i)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {ranges.length > 0 && (
            <div className="overflow-hidden rounded-md border">
              <div className="scroll-area max-h-64 overflow-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Page</th>
                      <th className="px-3 py-2 text-left font-medium">Final label</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: pageCount }, (_, i) => i + 1).map(p => (
                      <tr key={p} className="border-t">
                        <td className="px-3 py-1.5 text-muted-foreground">{p}</td>
                        <td className="px-3 py-1.5 font-medium">{labelsForPage(p)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <Button onClick={exportPdf} className="min-h-11 w-full sm:w-auto" disabled={ranges.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Download labeled PDF
          </Button>
        </div>
      )}
    </div>
  )
}