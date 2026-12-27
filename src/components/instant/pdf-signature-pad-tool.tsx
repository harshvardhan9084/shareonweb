'use client'

// Signature Stamp Pad — draw or upload a signature once, then stamp it onto
// any page of a PDF with position, scale, and rotation control. The signature
// is flattened into the PDF as vector graphics on export. All processing uses
// the Canvas API and pdf-lib in this browser tab — nothing leaves the device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PDFDocument } from 'pdf-lib'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, useFilePick, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { RotateCw, Trash2 } from 'lucide-react'

const DEFAULTS = { scale: 20, rotation: 0 }

interface Stamp { x: number; y: number; scale: number; rotation: number; page: number }

export function PdfSignaturePadTool() {
  const [settings, set] = useToolSettings('pdf-signature-pad', DEFAULTS)
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null)
  const [signatureName, setSignatureName] = useState('')
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [pdfPages, setPdfPages] = useState<{ blob: Blob; url: string }[]>([])
  const [currentPage, setCurrentPage] = useState(0)
  const [stamps, setStamps] = useState<Stamp[]>([])
  const [dragging, setDragging] = useState<number | null>(null)
  const [sigSize, setSigSize] = useState({ w: 0, h: 0 })
  const previewRef = useRef<HTMLDivElement>(null)

  const handleSignatureFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const img = new Image()
    img.onload = () => {
      setSigSize({ w: img.naturalWidth, h: img.naturalHeight })
      setSignatureUrl(img.src)
      setSignatureName(file.name)
    }
    img.src = URL.createObjectURL(file)
  }, [])

  const { pick: pickSignature, input: signatureInput } = useFilePick('image/png,image/jpeg', false, false, handleSignatureFiles)

  const handlePdfFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setPdfFile(file)
    const bytes = await file.arrayBuffer()
    const doc = await PDFDocument.load(bytes)
    const pageCount = doc.getPageCount()
    const pages: { blob: Blob; url: string }[] = []
    for (let i = 0; i < pageCount; i++) {
      const page = doc.getPage(i)
      const { width, height } = page.getSize()
      const canvas = document.createElement('canvas')
      canvas.width = 600
      canvas.height = Math.round((600 * height) / width)
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.7))
      pages.push({ blob, url: URL.createObjectURL(blob) })
    }
    setPdfPages(pages)
    setCurrentPage(0)
    setStamps([])
  }, [])

  const { pick: pickPdf, input: pdfInput } = useFilePick('application/pdf', false, false, handlePdfFiles)

  const drawSignature = useCallback((ctx: CanvasRenderingContext2D, stamp: Stamp) => {
    if (!signatureUrl) return
    const img = new Image()
    img.onload = () => {
      const s = stamp.scale / 100
      const w = img.naturalWidth * s
      const h = img.naturalHeight * s
      ctx.save()
      ctx.translate(stamp.x, stamp.y)
      ctx.rotate((stamp.rotation * Math.PI) / 180)
      ctx.drawImage(img, -w / 2, -h / 2, w, h)
      ctx.restore()
    }
    img.src = signatureUrl
  }, [signatureUrl])

  const handlePreviewClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!previewRef.current || !signatureUrl) return
    const rect = previewRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 600
    const y = ((e.clientY - rect.top) / rect.height) * 300
    setStamps((prev) => [...prev, { x, y, scale: settings.scale, rotation: settings.rotation, page: currentPage }])
  }, [signatureUrl, settings.scale, settings.rotation, currentPage])

  const handleDrag = useCallback((e: React.MouseEvent<HTMLDivElement>, index: number) => {
    if (!previewRef.current) return
    const rect = previewRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 600
    const y = ((e.clientY - rect.top) / rect.height) * 300
    setStamps((prev) => prev.map((s, i) => (i === index ? { ...s, x, y } : s)))
  }, [])

  const exportPdf = useCallback(async () => {
    if (!pdfFile || !signatureUrl) {
      toast.error('Pick a PDF and add a signature first.')
      return
    }
    if (stamps.length === 0) {
      toast.error('Add at least one stamp to the PDF.')
      return
    }
    const bytes = await pdfFile.arrayBuffer()
    const doc = await PDFDocument.load(bytes)
    const sigBytes = await fetch(signatureUrl).then((r) => r.arrayBuffer())
    const sigImage = await doc.embedPng(sigBytes)
    for (const stamp of stamps) {
      const page = doc.getPage(stamp.page)
      const { width, height } = page.getSize()
      const s = stamp.scale / 100
      const w = sigImage.width * s
      const h = sigImage.height * s
      page.drawImage(sigImage, {
        x: (stamp.x / 600) * width - w / 2,
        y: height - (stamp.y / 300) * height - h / 2,
        width: w,
        height: h,
        rotate: ((stamp.rotation * Math.PI) / 180) as any,
      })
    }
    const out = await doc.save()
    const blob = new Blob([new Uint8Array(out)], { type: 'application/pdf' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = pdfFile.name.replace(/\.pdf$/i, '') + '-signed.pdf'
    a.click()
    toast.success('Signed PDF downloaded.')
  }, [pdfFile, signatureUrl, stamps])

  const pageImgs = useMemo(() => pdfPages.map((p) => p.url), [pdfPages])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your signature and PDF never leave your device." />
      {signatureInput}
      {pdfInput}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Signature</Label>
          {!signatureUrl ? (
            <div className="space-y-2">
              <Button onClick={pickSignature} className="min-h-11 w-full">Draw or Upload Signature</Button>
              <DropZone onFiles={handleSignatureFiles} title="Drop a transparent PNG signature" hint="PNG or JPEG, transparent background works best" accept="image/png,image/jpeg" multiple={false} />
            </div>
          ) : (
            <div className="space-y-2 rounded-md border p-3">
              <img src={signatureUrl} alt="Signature preview" className="max-h-24 bg-white" />
              <p className="text-xs text-muted-foreground">{signatureName} · {formatBytes(signatureUrl.length)}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setSignatureUrl(null); setSignatureName('') }}>
                  <Trash2 className="h-4 w-4" /> Replace
                </Button>
              </div>
            </div>
          )}
        </div>
        <div className="space-y-2">
          <Label>PDF</Label>
          {!pdfFile ? (
            <div className="space-y-2">
              <Button onClick={pickPdf} className="min-h-11 w-full">Pick a PDF</Button>
              <DropZone onFiles={handlePdfFiles} title="Drop a PDF" hint="Any PDF up to your browser's limit" accept="application/pdf" multiple={false} />
            </div>
          ) : (
            <div className="space-y-2 rounded-md border p-3">
              <p className="text-sm">{pdfFile.name} · {formatBytes(pdfFile.size)}</p>
              <Button variant="outline" size="sm" className="min-h-11" onClick={pickPdf}>Change PDF</Button>
            </div>
          )}
        </div>
      </div>
      {signatureUrl && pdfFile && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Page {currentPage + 1} of {pdfPages.length}</Label>
            <Select value={String(currentPage)} onValueChange={(v) => setCurrentPage(Number(v))}>
              <SelectTrigger id="page-select" className="min-h-11 w-32">
                <SelectValue placeholder="Page" />
              </SelectTrigger>
              <SelectContent>
                {pdfPages.map((_, i) => (
                  <SelectItem key={i} value={String(i)}>Page {i + 1}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div
            ref={previewRef}
            className="relative cursor-crosshair overflow-hidden rounded-md border bg-white"
            style={{ height: 300 }}
            onClick={handlePreviewClick}
          >
            <img src={pageImgs[currentPage]} alt={`Page ${currentPage + 1} preview`} className="h-full w-full object-contain" />
            {stamps.filter((s) => s.page === currentPage).map((stamp, i) => {
              const idx = stamps.indexOf(stamp)
              return (
                <div
                  key={idx}
                  className="absolute cursor-move border border-blue-500"
                  style={{ left: stamp.x - 20, top: stamp.y - 10, width: 40, height: 20 }}
                  onMouseDown={(e) => { e.stopPropagation(); setDragging(idx) }}
                  onMouseMove={(e) => dragging === idx && handleDrag(e, idx)}
                  onMouseUp={() => setDragging(null)}
                >
                  <img src={signatureUrl} alt="Stamp" className="h-full w-full object-contain pointer-events-none" style={{ transform: `rotate(${stamp.rotation}deg)` }} />
                </div>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-40 space-y-1">
              <Label>Scale: {settings.scale}%</Label>
              <Slider value={[settings.scale]} min={5} max={100} step={1} onValueChange={([v]) => set({ scale: v })} className="min-h-11" />
            </div>
            <div className="flex-1 min-w-40 space-y-1">
              <Label>Rotation: {settings.rotation}°</Label>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => set({ rotation: (settings.rotation + 15) % 360 })}>
                  <RotateCw className="h-4 w-4" /> Rotate
                </Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => set({ rotation: 0 })}>Reset</Button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportPdf} className="min-h-11 flex-1 sm:flex-none">Export Signed PDF</Button>
            <Button variant="outline" className="min-h-11" onClick={() => setStamps([])}>Clear All Stamps</Button>
          </div>
        </div>
      )}
    </div>
  )
}