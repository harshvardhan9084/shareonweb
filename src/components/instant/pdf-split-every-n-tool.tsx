'use client'

// PDF Split by Count — splits a PDF into chunks of N pages and
// downloads them as a ZIP. All processing happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Download, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, formatBytes, safeFilename, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'
import JSZip from 'jszip'

export function PdfSplitEveryNTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useToolSettings('pdf-split-every-n', {
    pagesPerChunk: 5,
    baseName: 'split',
  })

  const pickFile = useFilePick('application/pdf')

  const handleFile = useCallback(async (picked: File) => {
    setFile(picked)
    try {
      const doc = await PDFDocument.load(await picked.arrayBuffer(), { ignoreEncryption: true })
      setPageCount(doc.getPageCount())
    } catch {
      setPageCount(null)
      toast.error('Could not read this PDF. Try another file.')
    }
  }, [])

  const chunkCount = useMemo(() => {
    if (!pageCount) return 0
    return Math.ceil(pageCount / settings.pagesPerChunk)
  }, [pageCount, settings.pagesPerChunk])

  const run = useCallback(async () => {
    if (!file || !pageCount) {
      toast.error('Pick a PDF file first.')
      return
    }
    if (settings.pagesPerChunk < 1 || settings.pagesPerChunk > 100) {
      toast.error('Pages per chunk must be between 1 and 100.')
      return
    }

    setBusy(true)
    try {
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true })
      const zip = new JSZip()
      const base = safeFilename(settings.baseName || 'split')

      for (let i = 0; i < chunkCount; i++) {
        const start = i * settings.pagesPerChunk
        const end = Math.min(start + settings.pagesPerChunk, pageCount)
        const out = await PDFDocument.create()
        const copied = await out.copyPages(src, Array.from({ length: end - start }, (_, j) => start + j))
        copied.forEach((p) => out.addPage(p))
        const bytes = await out.save()
        const label = chunkCount === 1 ? `${base}.pdf` : `${base}-${i + 1}-of-${chunkCount}.pdf`
        zip.file(label, bytes)
      }

      const blob = await zip.generateAsync({ type: 'blob' })
      downloadBlob(blob, `${base}-${chunkCount}-files.zip`)
      toast.success(`Created ${chunkCount} file${chunkCount > 1 ? 's' : ''}.`)
    } catch {
      toast.error('Splitting failed. Try a smaller file.')
    } finally {
      setBusy(false)
    }
  }, [file, pageCount, chunkCount, settings.pagesPerChunk, settings.baseName])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF never leaves this device." />

      <DropZone
        accept="application/pdf"
        onPick={handleFile}
        pick={pickFile}
        label={file ? file.name : 'Drop your PDF here or click to browse'}
      />

      {file && (
        <div className="rounded-md border p-3 text-sm">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="flex-1 truncate font-medium">{file.name}</span>
            <span className="text-muted-foreground">{formatBytes(file.size)}</span>
          </div>
          {pageCount ? (
            <p className="mt-2 text-muted-foreground">
              {pageCount} page{pageCount !== 1 ? 's' : ''} detected.
            </p>
          ) : (
            <p className="mt-2 text-destructive">Could not read this PDF.</p>
          )}
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="pages-per-chunk">Pages per chunk: {settings.pagesPerChunk}</Label>
          <Slider
            id="pages-per-chunk"
            min={1}
            max={100}
            step={1}
            value={[settings.pagesPerChunk]}
            onValueChange={(v) => setSettings({ pagesPerChunk: v[0] })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="base-name">Base filename</Label>
          <Input
            id="base-name"
            value={settings.baseName}
            onChange={(e) => setSettings({ baseName: e.target.value })}
            placeholder="split"
            className="min-h-11"
          />
        </div>
      </div>

      {pageCount ? (
        <div className="rounded-md border bg-muted/50 p-3 text-sm">
          <p>
            <span className="font-medium">{chunkCount}</span> file{chunkCount !== 1 ? 's' : ''} will be created.{
              chunkCount > 1
                ? ` Last file has ${pageCount - (chunkCount - 1) * settings.pagesPerChunk} page${pageCount - (chunkCount - 1) * settings.pagesPerChunk !== 1 ? 's' : ''}.`
                : ''
            }
          </p>
        </div>
      ) : null}

      <Button
        onClick={run}
        disabled={!file || !pageCount || busy}
        className="min-h-11 w-full sm:w-auto"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {busy ? 'Splitting…' : 'Download ZIP'}
      </Button>
    </div>
  )
}
