'use client'

// PDF Image Stamp — place a logo or signature image onto PDF pages.
// Runs fully on-device with pdf-lib; no uploads, no servers.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { x: 50, y: 50, scale: 50 }

export function PdfStampImageTool() {
  const [settings, set] = useToolSettings('pdf-stamp-image', DEFAULTS)
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [output, setOutput] = useState<{ name: string; blob: Blob } | null>(null)
  const [busy, setBusy] = useState(false)
  const pdfInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)

  const handlePdfPick = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    setPdfFile(file)
    setOutput(null)
  }, [])

  const handleImagePick = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    setImageFile(file)
    setOutput(null)
  }, [])

  const runStamp = useCallback(async () => {
    if (!pdfFile || !imageFile) {
      toast.error('Pick both a PDF and an image first.')
      return
    }
    setBusy(true)
    try {
      const pdfBytes = await pdfFile.arrayBuffer()
      const pdfDoc = await PDFDocument.load(pdfBytes)
      const imgBytes = await imageFile.arrayBuffer()
      const mime = imageFile.type.toLowerCase()
      const img = mime.includes('png')
        ? await pdfDoc.embedPng(imgBytes)
        : await pdfDoc.embedJpg(imgBytes)

      const pages = pdfDoc.getPages()
      for (const page of pages) {
        const { width, height } = page.getSize()
        const stampW = (width * settings.scale) / 100
        const stampH = (stampW * img.height) / img.width
        const x = (width * settings.x) / 100 - stampW / 2
        const y = (height * settings.y) / 100 - stampH / 2
        page.drawImage(img, { x, y, width: stampW, height: stampH })
      }

      const outBytes = await pdfDoc.save()
      const blob = new Blob([outBytes as BlobPart], { type: 'application/pdf' })
      const name = pdfFile.name.replace(/\.pdf$/i, '') + '-stamped.pdf'
      setOutput({ name, blob })
      toast.success('Stamped PDF ready.')
    } catch {
      toast.error('Could not process those files.')
    } finally {
      setBusy(false)
    }
  }, [pdfFile, imageFile, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF and image never leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pdf-pick">PDF file</Label>
          <input
            id="pdf-pick"
            type="file"
            accept="application/pdf"
            ref={pdfInputRef}
            onChange={(e) => handlePdfPick(Array.from(e.target.files || []))}
            className="hidden"
          />
          <Button
            variant="outline"
            className="min-h-11 w-full"
            onClick={() => pdfInputRef.current?.click()}
          >
            {pdfFile ? pdfFile.name : 'Choose PDF'}
          </Button>
        </div>
        <div className="space-y-2">
          <Label htmlFor="img-pick">Image to stamp</Label>
          <input
            id="img-pick"
            type="file"
            accept="image/png,image/jpeg"
            ref={imageInputRef}
            onChange={(e) => handleImagePick(Array.from(e.target.files || []))}
            className="hidden"
          />
          <Button
            variant="outline"
            className="min-h-11 w-full"
            onClick={() => imageInputRef.current?.click()}
          >
            {imageFile ? imageFile.name : 'Choose Image'}
          </Button>
        </div>
      </div>

      <div className="space-y-4 rounded-lg border p-4">
        <div className="space-y-2">
          <Label>Horizontal position — {settings.x}%</Label>
          <Slider
            value={[settings.x]}
            min={0}
            max={100}
            step={1}
            onValueChange={(v) => set({ x: v[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Vertical position — {settings.y}%</Label>
          <Slider
            value={[settings.y]}
            min={0}
            max={100}
            step={1}
            onValueChange={(v) => set({ y: v[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Scale — {settings.scale}%</Label>
          <Slider
            value={[settings.scale]}
            min={10}
            max={200}
            step={5}
            onValueChange={(v) => set({ scale: v[0] })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={runStamp} disabled={busy} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Stamping…' : 'Stamp PDF'}
      </Button>

      {output && (
        <div className="flex flex-col gap-2">
          <DownloadAllButton files={[output]} archiveName={output.name} />
        </div>
      )}
    </div>
  )
}
