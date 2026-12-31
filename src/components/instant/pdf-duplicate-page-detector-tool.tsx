'use client'

// PDF Duplicate Detector — renders each PDF page to a tiny 64x64 canvas,
// hashes the pixels, and groups near-identical pages. All processing happens
// in this tab; no file ever leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { useFilePick, DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { similarityThreshold: 0.1 }

interface PageHash { page: number; hash: Uint8Array; bytes: number }
interface DuplicateGroup { pages: number[]; score: number }

function hashFromCanvas(canvas: HTMLCanvasElement): Uint8Array {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas not supported')
  const data = ctx.getImageData(0, 0, 64, 64).data
  const hash = new Uint8Array(64)
  for (let i = 0; i < 64; i++) {
    let sum = 0
    for (let j = 0; j < 64; j++) {
      const idx = (i * 64 + j) * 4
      sum += (data[idx] + data[idx + 1] + data[idx + 2]) / 3
    }
    hash[i] = Math.round(sum / 64)
  }
  return hash
}

function hammingDistance(a: Uint8Array, b: Uint8Array): number {
  let dist = 0
  for (let i = 0; i < a.length; i++) {
    const diff = Math.abs(a[i] - b[i])
    if (diff > 24) dist += 1
    else if (diff > 12) dist += 0.5
  }
  return dist / a.length
}

function findDuplicates(hashes: PageHash[], threshold: number): DuplicateGroup[] {
  const groups: DuplicateGroup[] = []
  const seen = new Set<number>()
  for (let i = 0; i < hashes.length; i++) {
    if (seen.has(i)) continue
    const group = { pages: [hashes[i].page], score: 1 }
    for (let j = i + 1; j < hashes.length; j++) {
      if (seen.has(j)) continue
      const dist = hammingDistance(hashes[i].hash, hashes[j].hash)
      const score = 1 - dist
      if (score >= 1 - threshold) {
        group.pages.push(hashes[j].page)
        group.score = Math.min(group.score, score)
        seen.add(j)
      }
    }
    if (group.pages.length > 1) groups.push(group)
    seen.add(i)
  }
  return groups
}

async function renderPageAsHash(pdf: any, pageNum: number): Promise<PageHash> {
  const page = await pdf.getPage(pageNum)
  const viewport = page.getViewport({ scale: 1 })
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, 64, 64)
  const scale = Math.min(64 / viewport.width, 64 / viewport.height)
  ctx.scale(scale, scale)
  await page.render({ canvasContext: ctx, viewport }).promise
  return { page: pageNum, hash: hashFromCanvas(canvas), bytes: viewport.width * viewport.height * 4 }
}

export function PdfDuplicatePageDetectorTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [groups, setGroups] = useState<DuplicateGroup[]>([])
  const [deleteSet, setDeleteSet] = useState<Set<number>>(new Set())
  const [analyzing, setAnalyzing] = useState(false)
  const [done, setDone] = useState(false)
  const [settings, set] = useToolSettings('pdf-duplicate-page-detector', DEFAULTS)

  const onFiles = useCallback(async (files: File[]) => {
    const f = files[0]
    if (!f || f.type !== 'application/pdf') {
      toast.error('Please pick a PDF file.')
      return
    }
    setFile(f)
    setPdfBytes(null)
    setGroups([])
    setDeleteSet(new Set())
    setDone(false)
    const buf = await f.arrayBuffer()
    setPdfBytes(buf)
    try {
      const pdfjsLib = await import('pdfjs-dist')
      const pdf = await pdfjsLib.getDocument({ data: buf }).promise
      setPageCount(pdf.numPages)
    } catch {
      toast.error('Could not read this PDF.')
    }
  }, [])

  const { pick, input } = useFilePick('application/pdf', false, false, onFiles)

  const analyze = useCallback(async () => {
    if (!pdfBytes) {
      toast.error('Pick a PDF first.')
      return
    }
    setAnalyzing(true)
    setGroups([])
    setDeleteSet(new Set())
    try {
      const pdfjsLib = await import('pdfjs-dist')
      const pdf = await pdfjsLib.getDocument({ data: pdfBytes }).promise
      const hashes: PageHash[] = []
      for (let i = 1; i <= pdf.numPages; i++) {
        hashes.push(await renderPageAsHash(pdf, i))
      }
      const found = findDuplicates(hashes, settings.similarityThreshold)
      setGroups(found)
      setDone(true)
      if (found.length === 0) toast.success('No duplicate pages found.')
      else toast.success(`Found ${found.length} duplicate group${found.length > 1 ? 's' : ''}.`)
    } catch {
      toast.error('Analysis failed. Try another PDF.')
    } finally {
      setAnalyzing(false)
    }
  }, [pdfBytes, settings.similarityThreshold])

  const toggleDelete = useCallback((page: number) => {
    setDeleteSet((prev) => {
      const next = new Set(prev)
      if (next.has(page)) next.delete(page)
      else next.add(page)
      return next
    })
  }, [])

  const downloadDeduped = useCallback(async () => {
    if (!pdfBytes || deleteSet.size === 0) {
      toast.error('Select at least one page to remove.')
      return
    }
    try {
      const pdfjsLib = await import('pdfjs-dist')
      const pdf = await pdfjsLib.getDocument({ data: pdfBytes }).promise
      const { PDFDocument } = await import('pdf-lib')
      const out = await PDFDocument.create()
      for (let i = 1; i <= pdf.numPages; i++) {
        if (deleteSet.has(i)) continue
        const page = await pdf.getPage(i)
        const copied = await out.copyPages(pdf as any, [i - 1])
        out.addPage(copied[0])
      }
      const outBytes = await out.save()
      const blob = new Blob([outBytes as BlobPart], { type: 'application/pdf' })
      const name = file ? safeFilename(file.name.replace(/\.pdf$/i, '') + '-deduplicated.pdf', 'deduplicated.pdf') : 'deduplicated.pdf'
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = name
      a.click()
      URL.revokeObjectURL(a.href)
      toast.success('Deduplicated PDF downloaded.')
    } catch {
      toast.error('Could not build the new PDF.')
    }
  }, [pdfBytes, deleteSet, file])

  const allPages = Array.from({ length: pageCount }, (_, i) => i + 1)
  const uniquePages = allPages.filter((p) => !groups.some((g) => g.pages.includes(p)))

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed only in this tab using the browser's PDF and canvas APIs." />
      {!file && (
        <DropZone
          onFiles={onFiles}
          title="Drop a PDF here"
          hint="Pages are rendered and compared locally"
          accept="application/pdf"
          multiple={false}
        />
      )}
      {file && !done && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-md border bg-background p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(file.size)} • {pageCount} pages</p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={pick}>Change</Button>
          </div>
          <Button onClick={analyze} disabled={analyzing} className="min-h-11 w-full sm:w-auto">
            {analyzing ? 'Analyzing…' : 'Find duplicate pages'}
          </Button>
        </div>
      )}
      {done && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={pick} variant="outline" size="sm" className="min-h-11">New PDF</Button>
            <Button onClick={analyze} variant="outline" size="sm" className="min-h-11">Re-analyze</Button>
            <Button onClick={downloadDeduped} disabled={deleteSet.size === 0} size="sm" className="min-h-11">
              Download deduplicated PDF
            </Button>
          </div>
          {groups.length > 0 ? (
            <div className="space-y-3">
              {groups.map((g, idx) => (
                <div key={idx} className="rounded-md border bg-background p-3 space-y-2">
                  <p className="text-sm font-medium">Group {idx + 1} — {Math.round(g.score * 100)}% similar</p>
                  <div className="flex flex-wrap gap-3">
                    {g.pages.map((p) => (
                      <label key={p} className="flex items-center gap-2 text-sm min-h-11 cursor-pointer">
                        <Checkbox
                          checked={deleteSet.has(p)}
                          onCheckedChange={() => toggleDelete(p)}
                          aria-label={`Select page ${p} for deletion`}
                        />
                        Page {p}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <div className="rounded-md border bg-background p-3">
                <p className="text-sm font-medium">Unique pages</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {uniquePages.map((p) => (
                    <span key={p} className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs">
                      Page {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">All {pageCount} pages appear to be unique.</p>
          )}
        </div>
      )}
      {input}
    </div>
  )
}