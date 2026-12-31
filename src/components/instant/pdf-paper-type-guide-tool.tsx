'use client'

// Paper Type Guide — estimates page dimensions from a PDF's page boxes and
// classifies them to common paper sizes. Fully on-device via pdf-lib.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { DropZone, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { unit: 'in' }

const MM_PER_INCH = 25.4

function classifyPaper(widthIn: number, heightIn: number): string {
  const tolerance = 0.25
  const candidates = [
    { name: 'A4', w: 8.27, h: 11.69 },
    { name: 'Letter', w: 8.5, h: 11 },
    { name: 'Legal', w: 8.5, h: 14 },
    { name: 'A5', w: 5.83, h: 8.27 },
    { name: 'A3', w: 11.69, h: 16.54 },
    { name: 'Tabloid', w: 11, h: 17 },
  ]
  const roundedW = Math.round(widthIn * 100) / 100
  const roundedH = Math.round(heightIn * 100) / 100
  for (const c of candidates) {
    if (
      Math.abs(roundedW - c.w) <= tolerance &&
      Math.abs(roundedH - c.h) <= tolerance
    ) {
      return c.name
    }
  }
  return 'Other'
}

export function PdfPaperTypeGuideTool() {
  const [settings, set] = useToolSettings('pdf-paper-type-guide', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [report, setReport] = useState<{ width: number; height: number; paper: string } | null>(null)

  const processFile = useCallback(async (files: File[]) => {
    const f = files[0]
    if (!f) {
      toast.error('Please choose a PDF file.')
      return
    }
    try {
      const bytes = await f.arrayBuffer()
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const page = pdf.getPage(0)
      const { width, height } = page.getSize()
      const widthIn = width / 72
      const heightIn = height / 72
      const paper = classifyPaper(widthIn, heightIn)
      setReport({ width: widthIn, height: heightIn, paper })
      setFile(f)
    } catch {
      toast.error('Could not read that PDF. Try another file.')
      setReport(null)
    }
  }, [])

  const clear = useCallback(() => {
    setFile(null)
    setReport(null)
  }, [])

  const makeSummary = useCallback(() => {
    if (!report) return ''
    const unit = settings.unit
    const factor = unit === 'mm' ? MM_PER_INCH : 1
    const suffix = unit === 'mm' ? 'mm' : 'in'
    const w = (report.width * factor).toFixed(unit === 'mm' ? 1 : 2)
    const h = (report.height * factor).toFixed(unit === 'mm' ? 1 : 2)
    return `Paper Type Report\nFile: ${file?.name ?? 'unknown'}\nEstimated size: ${w} × ${h} ${suffix}\nClassification: ${report.paper}`
  }, [report, settings.unit, file])

  const downloadReport = useCallback(() => {
    if (!report) return
    const text = makeSummary()
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'paper-report.txt')
  }, [report, makeSummary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is read entirely in this tab. Nothing is uploaded." />
      {!report ? (
        <DropZone
          onFiles={processFile}
          title="Drop a PDF here"
          hint="or click to browse"
          accept="application/pdf,.pdf"
          multiple={false}
        />
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="unit-select">Units</Label>
            <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
              <SelectTrigger id="unit-select" className="min-h-11 w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="in">Inches</SelectItem>
                <SelectItem value="mm">Millimeters</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="rounded-md border bg-background p-4 space-y-1">
            <p className="text-sm font-medium">Estimated page size</p>
            {report && (
              <p className="text-sm text-muted-foreground">
                {settings.unit === 'mm'
                  ? `${(report.width * MM_PER_INCH).toFixed(1)} × ${(report.height * MM_PER_INCH).toFixed(1)} mm`
                  : `${report.width.toFixed(2)} × ${report.height.toFixed(2)} in`}
              </p>
            )}
            <p className="text-sm text-muted-foreground">Classification: {report.paper}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(makeSummary())}>
              Copy summary
            </Button>
            <Button variant="outline" className="min-h-11" onClick={downloadReport}>
              Download report
            </Button>
            <TwoStepClear
              question="Clear the current report?"
              onErase={clear}
              confirmLabel="Clear"
              keepLabel="Cancel"
            />
          </div>
        </>
      )}
    </div>
  )
}