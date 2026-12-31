'use client'

// PDF Page Size Picker — reads the MediaBox of a PDF's first page and shows
// its dimensions in pt, mm, and inches. Also provides a quick reference for
// standard ISO and North American paper sizes. Everything runs on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { copyWithFeedback, DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { selectedSize: 'A4' }

interface PaperSize {
  name: string
  pt: { width: number; height: number }
}

const PAPER_SIZES: PaperSize[] = [
  { name: 'A0', pt: { width: 2384, height: 3370 } },
  { name: 'A1', pt: { width: 1684, height: 2384 } },
  { name: 'A2', pt: { width: 1191, height: 1684 } },
  { name: 'A3', pt: { width: 842, height: 1191 } },
  { name: 'A4', pt: { width: 595, height: 842 } },
  { name: 'A5', pt: { width: 420, height: 595 } },
  { name: 'A6', pt: { width: 298, height: 420 } },
  { name: 'A7', pt: { width: 210, height: 298 } },
  { name: 'A8', pt: { width: 148, height: 210 } },
  { name: 'B4', pt: { width: 709, height: 1001 } },
  { name: 'B5', pt: { width: 499, height: 709 } },
  { name: 'C4', pt: { width: 649, height: 918 } },
  { name: 'C5', pt: { width: 459, height: 649 } },
  { name: 'Letter', pt: { width: 612, height: 792 } },
  { name: 'Legal', pt: { width: 612, height: 1008 } },
  { name: 'Tabloid', pt: { width: 792, height: 1224 } },
  { name: 'Executive', pt: { width: 522, height: 756 } },
]

const MM_PER_PT = 0.352778
const INCH_PER_PT = 1 / 72

function ptToMm(pt: number): string {
  return (pt * MM_PER_PT).toFixed(2)
}

function ptToInches(pt: number): string {
  return (pt * INCH_PER_PT).toFixed(3)
}

function parsePdfSize(arrayBuffer: ArrayBuffer): Promise<PaperSize> {
  return new Promise((resolve, reject) => {
    const bytes = new Uint8Array(arrayBuffer)
    const text = new TextDecoder().decode(bytes)

    // Find the MediaBox in the page object. Simple approach: search for "MediaBox"
    // and parse the first matching rectangle coordinates.
    const mediaBoxIndex = text.indexOf('/MediaBox')
    if (mediaBoxIndex === -1) {
      reject(new Error('No MediaBox found in this PDF.'))
      return
    }

    // Extract the four numbers that follow /MediaBox
    const afterMediaBox = text.slice(mediaBoxIndex + 9)
    const rectMatch = afterMediaBox.match(/\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/)
    if (!rectMatch) {
      reject(new Error('Could not parse MediaBox coordinates.'))
      return
    }

    const x1 = parseFloat(rectMatch[1])
    const y1 = parseFloat(rectMatch[2])
    const x2 = parseFloat(rectMatch[3])
    const y2 = parseFloat(rectMatch[4])

    const width = Math.abs(x2 - x1)
    const height = Math.abs(y2 - y1)

    if (!width || !height || isNaN(width) || isNaN(height)) {
      reject(new Error('Invalid MediaBox dimensions.'))
      return
    }

    resolve({ name: 'Uploaded PDF', pt: { width, height } })
  })
}

export function PdfPageSizePickerTool() {
  const [settings, set] = useToolSettings('pdf-page-size-picker', DEFAULTS)
  const [uploadedSize, setUploadedSize] = useState<PaperSize | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)

  const selectedSize = useMemo(() => {
    return PAPER_SIZES.find((s) => s.name === settings.selectedSize) || PAPER_SIZES[0]
  }, [settings.selectedSize])

  const activeSize = uploadedSize || selectedSize

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }

    try {
      const buffer = await file.arrayBuffer()
      const size = await parsePdfSize(buffer)
      setUploadedSize(size)
      setFileName(file.name)
      setFileSize(file.size)
      toast.success('PDF dimensions read successfully.')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not read this PDF.'
      toast.error(message)
      setUploadedSize(null)
      setFileName('')
      setFileSize(0)
    }
  }, [])

  const handleCopy = useCallback(() => {
    const text = `${activeSize.name}: ${Math.round(activeSize.pt.width)} × ${Math.round(activeSize.pt.height)} pt (${ptToMm(activeSize.pt.width)} × ${ptToMm(activeSize.pt.height)} mm, ${ptToInches(activeSize.pt.width)} × ${ptToInches(activeSize.pt.height)} in)`
    copyWithFeedback(text)
  }, [activeSize])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your PDF is read entirely in this tab. Nothing is uploaded or sent anywhere." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="paper-size-select">Standard paper size</Label>
            <Select value={settings.selectedSize} onValueChange={(v) => set({ selectedSize: v })}>
              <SelectTrigger id="paper-size-select" className="min-h-11 w-full">
                <SelectValue placeholder="Select a size" />
              </SelectTrigger>
              <SelectContent>
                {PAPER_SIZES.map((size) => (
                  <SelectItem key={size.name} value={size.name}>
                    {size.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DropZone
            onFiles={handleFiles}
            title="Or upload a PDF"
            hint="Reads the first page's MediaBox — max 10 MB"
            accept=".pdf"
            multiple={false}
          />

          {uploadedSize && (
            <div className="rounded-md border bg-muted/50 p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium truncate">{fileName}</span>
                <span className="text-muted-foreground shrink-0">{formatBytes(fileSize)}</span>
              </div>
              <button
                onClick={() => { setUploadedSize(null); setFileName(''); setFileSize(0) }}
                className="mt-1 text-xs text-primary underline-offset-2 hover:underline min-h-11"
              >
                Clear uploaded PDF
              </button>
            </div>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{activeSize.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-md border p-3">
                <div className="text-xs text-muted-foreground">Points</div>
                <div className="mt-1 font-mono text-sm">
                  {Math.round(activeSize.pt.width)} × {Math.round(activeSize.pt.height)}
                </div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-xs text-muted-foreground">Millimeters</div>
                <div className="mt-1 font-mono text-sm">
                  {ptToMm(activeSize.pt.width)} × {ptToMm(activeSize.pt.height)}
                </div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-xs text-muted-foreground">Inches</div>
                <div className="mt-1 font-mono text-sm">
                  {ptToInches(activeSize.pt.width)} × {ptToInches(activeSize.pt.height)}
                </div>
              </div>
            </div>
            <Button variant="outline" className="min-h-11 w-full" onClick={handleCopy}>
              Copy dimensions
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick reference — common paper sizes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-2 pr-4 font-medium">Name</th>
                  <th className="pb-2 pr-4 font-medium">Points</th>
                  <th className="pb-2 pr-4 font-medium">Millimeters</th>
                  <th className="pb-2 font-medium">Inches</th>
                </tr>
              </thead>
              <tbody>
                {PAPER_SIZES.map((size) => (
                  <tr key={size.name} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-medium">{size.name}</td>
                    <td className="py-2 pr-4 font-mono">
                      {Math.round(size.pt.width)} × {Math.round(size.pt.height)}
                    </td>
                    <td className="py-2 pr-4 font-mono">
                      {ptToMm(size.pt.width)} × {ptToMm(size.pt.height)}
                    </td>
                    <td className="py-2 font-mono">
                      {ptToInches(size.pt.width)} × {ptToInches(size.pt.height)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
