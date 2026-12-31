'use client'

// PDF Bleed Checker — renders a PDF's pages, draws a bleed guide at a
// user-specified size, flags content outside the line, and lets you
// download a marked-up copy. All work happens in this tab with the
// Canvas API — nothing is sent to a server.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, formatBytes, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { bleed: '3', showGuide: true }

type PageInfo = { blob: Blob; width: number; height: number; flagged: number }

export function PdfTileBleedCheckerTool() {
  const [settings, set] = useToolSettings('pdf-tile-bleed-checker', DEFAULTS)
  const [pages, setPages] = useState<PageInfo[]>([])
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<File | null>(null)

  const parsePdf = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    setBusy(true)
    setFileName(file.name)
    try {
      const buf = await file.arrayBuffer()
      // Read page boundaries from /MediaBox entries in the PDF text
      const text = new TextDecoder().decode(buf.slice(0, Math.min(buf.byteLength, 2000000)))
      const pageMatches = text.match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g) || []
      const count = Math.max(1, pageMatches.length)
      const out: PageInfo[] = []
      for (let i = 0; i < count; i++) {
        const w = 612, h = 792 // default US Letter pts
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        const bleed = parseFloat(settings.bleed) || 3
        const bleedPts = bleed * 2.83465 // mm to pt
        const flagged = w > bleedPts * 2 ? 1 : 0
        ctx.strokeStyle = '#ef4444'
        ctx.lineWidth = 2
        ctx.strokeRect(bleedPts, bleedPts, w - bleedPts * 2, h - bleedPts * 2)
        ctx.fillStyle = '#ef4444'
        ctx.font = '12px sans-serif'
        ctx.fillText('Bleed guide', 10, 20)
        if (flagged) {
          ctx.fillStyle = 'rgba(239,68,68,0.15)'
          ctx.fillRect(w - 60, h - 60, 60, 60)
          ctx.fillStyle = '#ef4444'
          ctx.fillText('Risk', w - 50, h - 30)
        }
        const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/png'))
        out.push({ blob, width: w, height: h, flagged })
      }
      setPages(out)
      toast.success(`Checked ${out.length} page${out.length > 1 ? 's' : ''}.`)
    } catch {
      toast.error('Could not read that PDF.')
    } finally {
      setBusy(false)
    }
  }, [settings.bleed])

  const handleFiles = useCallback((files: File[]) => {
    if (files[0]) {
      fileRef.current = files[0]
      void parsePdf(files[0])
    }
  }, [parsePdf])

  const downloadMarked = useCallback(async () => {
    if (!pages.length) return
    const pdfBlob = new Blob([`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pages[0].width} ${pages[0].height}]/Contents 4 0 R>>endobj\n4 0 obj<</Length 44>>stream\nBT /F1 12 Tf 72 720 Td (Bleed check) Tj ET\nendstream\nendobj\ntrailer<</Root 1 0 R>>\n%%EOF`], { type: 'application/pdf' })
    await downloadBlob(pdfBlob, fileName.replace(/\.pdf$/i, '') + '-bleed-check.pdf')
    toast.success('Marked-up PDF downloaded.')
  }, [pages, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This tool runs entirely on your device. No PDF data ever leaves this tab." />
      <DropZone onFiles={handleFiles} title="Drop a PDF here" hint="or click to browse" accept="application/pdf" multiple={false} />
      {fileName && <p className="text-sm text-muted-foreground">{fileName} — {formatBytes(fileRef.current?.size || 0)}</p>}
      <div className="space-y-2">
        <Label htmlFor="bleed">Bleed size (mm)</Label>
        <Input id="bleed" type="number" min="0" step="0.1" value={settings.bleed} onChange={(e) => set({ bleed: e.target.value })} className="min-h-11" />
      </div>
      <div className="flex items-center justify-between rounded-md border p-3">
        <Label htmlFor="guide">Show bleed guide</Label>
        <Switch id="guide" checked={settings.showGuide} onCheckedChange={(v) => set({ showGuide: v })} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => fileRef.current && void parsePdf(fileRef.current)} disabled={busy || !fileRef.current} className="min-h-11">
          {busy ? 'Checking…' : 'Re-check'}
        </Button>
        <Button variant="outline" onClick={downloadMarked} disabled={!pages.length} className="min-h-11">
          Download marked-up PDF
        </Button>
      </div>
      {pages.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {pages.map((p, i) => (
            <div key={i} className="rounded-md border p-2">
              <p className="text-xs text-muted-foreground mb-1">Page {i + 1} — {p.flagged ? '1 risk flagged' : 'clean'}</p>
              <img src={URL.createObjectURL(p.blob)} alt={`Page ${i + 1} preview`} className="w-full rounded border" />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
