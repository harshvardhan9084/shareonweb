'use client'

// PDF Color Inverter — inverts every page of a PDF for dark-mode reading.
// Pages are rendered with pdf-lib and the Canvas API, all on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = {}

export function PdfInvertColorsTool() {
  const [file, setFile] = useState<File | null>(null)
  const [inverted, setInverted] = useState<Blob | null>(null)
  const [busy, setBusy] = useState(false)
  const [originalSize, setOriginalSize] = useState(0)
  const [invertedSize, setInvertedSize] = useState(0)

  const invertPdf = useCallback(async (pdfBytes: Uint8Array) => {
    const pdf = await PDFDocument.load(pdfBytes)
    const pages = pdf.getPages()

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i]
      const { width, height } = page.getSize()

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas not supported')

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, width, height)

      const url = URL.createObjectURL(new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' }))
      const img = new Image()
      img.src = url
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = reject
      })
      ctx.drawImage(img, 0, 0, width, height)
      URL.revokeObjectURL(url)

      const data = ctx.getImageData(0, 0, width, height)
      const d = data.data
      for (let p = 0; p < d.length; p += 4) {
        d[p] = 255 - d[p]
        d[p + 1] = 255 - d[p + 1]
        d[p + 2] = 255 - d[p + 2]
      }
      ctx.putImageData(data, 0, 0)

      const png = canvas.toDataURL('image/png')
      const pngBytes = await fetch(png).then((r) => r.arrayBuffer())
      const pngImage = await pdf.embedPng(pngBytes)

      const newPage = pdf.addPage([width, height])
      newPage.drawImage(pngImage, { x: 0, y: 0, width, height })
    }

    const bytes = await pdf.save()
    return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
  }, [])

  const handleFiles = useCallback(async (files: File[]) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    setOriginalSize(f.size)
    setInverted(null)
    setBusy(true)
    try {
      const bytes = new Uint8Array(await f.arrayBuffer())
      const blob = await invertPdf(bytes)
      setInverted(blob)
      setInvertedSize(blob.size)
      toast.success('Colors inverted!')
    } catch {
      toast.error('Could not invert this PDF.')
    } finally {
      setBusy(false)
    }
  }, [invertPdf])

  const handleDownload = useCallback(() => {
    if (!inverted || !file) return
    const stem = file.name.replace(/\.pdf$/i, '')
    downloadBlob(inverted, `${stem}-inverted.pdf`)
  }, [inverted, file])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your PDF is processed entirely on this device — it is never uploaded." />

      <DropZone
        onFiles={handleFiles}
        title="Drop your PDF here"
        hint="The colors on every page will be inverted"
        accept="application/pdf"
        multiple={false}
      />

      {file && (
        <Card className="p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-sm text-muted-foreground">{formatBytes(originalSize)}</p>
            </div>
            {busy && <p className="text-sm text-muted-foreground">Inverting…</p>}
          </div>
        </Card>
      )}

      {inverted && (
        <Card className="p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Inverted PDF ready</p>
              <p className="text-sm text-muted-foreground">{formatBytes(invertedSize)}</p>
            </div>
            <Button onClick={handleDownload} className="min-h-11">
              Download
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}