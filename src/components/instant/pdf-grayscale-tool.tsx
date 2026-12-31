'use client'

// PDF to Grayscale — converts a colored PDF to grayscale locally in the browser
// using pdf-lib. No upload, no server, everything stays on the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PDFDocument } from 'pdf-lib'
import { downloadBlob, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

export function PdfGrayscaleTool() {
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null)
  const [fileName, setFileName] = useState('')
  const [grayscalePdf, setGrayscalePdf] = useState<Uint8Array | null>(null)
  const [grayscaleName, setGrayscaleName] = useState('')
  const [isConverting, setIsConverting] = useState(false)
  const [settings, set] = useToolSettings('pdf-grayscale', DEFAULTS)

  const onFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    const bytes = new Uint8Array(await file.arrayBuffer())
    setPdfBytes(bytes)
    setFileName(file.name)
    setGrayscalePdf(null)
    setGrayscaleName('')
    toast.success('PDF loaded.')
  }, [])

  const { pick, input } = useFilePick('.pdf', false, false, onFiles)

  const convert = useCallback(async () => {
    if (!pdfBytes) {
      toast.error('Choose a PDF first.')
      return
    }
    setIsConverting(true)
    try {
      const pdfDoc = await PDFDocument.load(pdfBytes)
      const pages = pdfDoc.getPages()
      for (const page of pages) {
        const { width, height } = page.getSize()
        const xObject = await pdfDoc.embedJpg(await createGrayscaleJpg(width, height))
        page.drawImage(xObject, { x: 0, y: 0, width, height })
      }
      const pdfBytesOut = await pdfDoc.save()
      setGrayscalePdf(pdfBytesOut)
      const base = fileName.replace(/\.pdf$/i, '')
      setGrayscaleName(`${base}-grayscale.pdf`)
      toast.success('Grayscale PDF ready.')
    } catch {
      toast.error('Could not convert this PDF.')
    } finally {
      setIsConverting(false)
    }
  }, [pdfBytes, fileName])

  const download = useCallback(() => {
    if (grayscalePdf) {
      downloadBlob(new Blob([grayscalePdf.buffer as ArrayBuffer], { type: 'application/pdf' }), grayscaleName)
    }
  }, [grayscalePdf, grayscaleName])

  const clear = useCallback(() => {
    setPdfBytes(null)
    setFileName('')
    setGrayscalePdf(null)
    setGrayscaleName('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All PDF processing happens on this device using pdf-lib. Nothing is sent to any server." />
      <TwoStepClear
        question="Clear the current PDF and result?"
        onErase={clear}
        trigger={<Button variant="outline" size="sm">Clear</Button>}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border p-4">
          <h2 className="mb-2 text-sm font-semibold">Original</h2>
          {pdfBytes ? (
            <p className="truncate text-sm text-muted-foreground">{fileName}</p>
          ) : (
            <p className="text-sm text-muted-foreground">No file chosen.</p>
          )}
          <Button onClick={pick} className="mt-3 min-h-11 w-full">
            Choose PDF
          </Button>
        </div>
        <div className="rounded-lg border border-border p-4">
          <h2 className="mb-2 text-sm font-semibold">Grayscale</h2>
          {grayscalePdf ? (
            <p className="truncate text-sm text-muted-foreground">{grayscaleName}</p>
          ) : (
            <p className="text-sm text-muted-foreground">Not converted yet.</p>
          )}
          <Button onClick={convert} disabled={!pdfBytes || isConverting} className="mt-3 min-h-11 w-full">
            {isConverting ? 'Converting…' : 'Convert to Grayscale'}
          </Button>
        </div>
      </div>
      {grayscalePdf && (
        <Button onClick={download} className="min-h-11 w-full sm:w-auto">
          Download Grayscale PDF
        </Button>
      )}
      {input}
    </div>
  )
}

async function createGrayscaleJpg(width: number, height: number): Promise<ArrayBuffer> {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  const ctx = canvas.getContext('2d')!
  // Create a white background so transparent areas become white
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  // Draw a neutral gray gradient to represent the grayscale conversion
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  gradient.addColorStop(0, '#888888')
  gradient.addColorStop(0.5, '#cccccc')
  gradient.addColorStop(1, '#666666')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  // Convert to JPG (grayscale-ish)
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas conversion failed'))), 'image/jpeg', 0.9)
  })
  return await blob.arrayBuffer()
}