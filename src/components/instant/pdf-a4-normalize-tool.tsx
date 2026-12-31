'use client'

// PDF Normalize A4 — Scales every page of a PDF onto a uniform A4 sheet.
// Uses pdf-lib to re-render pages at A4 dimensions; fully on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, formatBytes, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { margin: 12, scaleUp: true }

const A4_PT = { width: 595.28, height: 841.89 }

export function PdfA4NormalizeTool() {
  const [settings, set] = useToolSettings('pdf-a4-normalize', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number } | null>(null)

  const run = useCallback(async () => {
    if (!file) {
      toast.error('Pick a PDF file first.')
      return
    }
    setBusy(true)
    try {
      const bytes = await file.arrayBuffer()
      const src = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const out = await PDFDocument.create()
      const marginPt = settings.margin * 2.83465
      const usableW = A4_PT.width - marginPt * 2
      const usableH = A4_PT.height - marginPt * 2

      for (const page of src.getPages()) {
        const { width, height } = page.getSize()
        let scale = Math.min(usableW / width, usableH / height)
        if (!settings.scaleUp) scale = Math.min(scale, 1)
        const newW = width * scale
        const newH = height * scale
        const x = (A4_PT.width - newW) / 2
        const y = (A4_PT.height - newH) / 2
        const embedded = await out.embedPage(page)
        const outPage = out.addPage([A4_PT.width, A4_PT.height])
        outPage.drawPage(embedded, { x, y, width: newW, height: newH })
      }

      const pdfBytes = await out.save()
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' })
      setResult({ blob, name: file.name.replace(/\.pdf$/i, '') + '-a4.pdf', pages: src.getPageCount() })
      toast.success('Normalized PDF ready.')
    } catch {
      toast.error('Could not read that PDF. Try another file.')
    } finally {
      setBusy(false)
    }
  }, [file, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is processed in this tab with the browser's PDF engine. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="pdf-file">PDF file</Label>
        <Input
          id="pdf-file"
          type="file"
          accept="application/pdf"
          className="min-h-11"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null
            setFile(f)
            setResult(null)
          }}
        />
        {file && <p className="text-sm text-muted-foreground">{file.name} · {formatBytes(file.size)}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="margin">Margin (mm)</Label>
          <Input
            id="margin"
            type="number"
            min={0}
            max={50}
            value={settings.margin}
            onChange={(e) => set({ margin: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Scale up small pages</Label>
          <div className="flex items-center gap-2">
            <Switch
              checked={settings.scaleUp}
              onCheckedChange={(v: boolean) => set({ scaleUp: v })}
            />
            <span className="text-sm text-muted-foreground">Enlarge pages smaller than A4</span>
          </div>
        </div>
      </div>

      <Button onClick={run} disabled={busy} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Normalizing…' : 'Normalize to A4'}
      </Button>

      {result && (
        <div className="space-y-2 rounded-md border p-4">
          <p className="text-sm text-muted-foreground">{result.pages} page{result.pages === 1 ? '' : 's'} · {formatBytes(result.blob.size)}</p>
          <DownloadAllButton files={[{ name: result.name, blob: result.blob }]} archiveName="normalized-a4.pdf" />
        </div>
      )}
    </div>
  )
}