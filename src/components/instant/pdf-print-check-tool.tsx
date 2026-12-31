'use client'

// Print Checker — checks a PDF for print readiness: page size consistency,
// minimum margins, and embedded fonts. Everything runs on-device with pdf-lib.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = { minMargin: 12 }

interface Issue {
  severity: 'error' | 'warning' | 'info'
  message: string
}

export function PdfPrintCheckTool() {
  const [issues, setIssues] = useState<Issue[]>([])
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('pdf-print-check', DEFAULTS)

  const analyze = useCallback(async (file: File) => {
    setFileName(file.name)
    try {
      const bytes = await file.arrayBuffer()
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const found: Issue[] = []
      const pages = pdf.getPages()

      if (pages.length === 0) {
        found.push({ severity: 'error', message: 'The PDF has no pages.' })
        setIssues(found)
        return
      }

      const first = pages[0].getSize()
      const firstWidth = first.width
      const firstHeight = first.height

      for (let i = 1; i < pages.length; i++) {
        const size = pages[i].getSize()
        if (Math.abs(size.width - firstWidth) > 0.5 || Math.abs(size.height - firstHeight) > 0.5) {
          found.push({
            severity: 'error',
            message: `Page ${i + 1} size (${Math.round(size.width)}×${Math.round(size.height)} pt) differs from page 1 (${Math.round(firstWidth)}×${Math.round(firstHeight)} pt).`,
          })
        }
      }

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i]
        const box = page.getMediaBox()
        const left = box.x
        const right = firstWidth - (box.x + box.width)
        const top = box.y
        const bottom = firstHeight - (box.y + box.height)
        const min = Math.min(left, right, top, bottom)
        if (min < settings.minMargin) {
          found.push({
            severity: 'warning',
            message: `Page ${i + 1} has a margin of ${Math.round(min)} pt (below your ${settings.minMargin} pt minimum).`,
          })
        }
      }

      const fonts = (pdf.catalog as any).Fonts as any[] | undefined
      const fontNames = new Set<string>()
      if (fonts && Array.isArray(fonts)) {
        for (const font of fonts) {
          const name = font?.Name
          if (typeof name === 'string') fontNames.add(name)
        }
      }

      if (fontNames.size === 0) {
        found.push({ severity: 'info', message: 'No fonts found in the PDF.' })
      } else {
        for (const name of fontNames) {
          if (!name.includes('+')) {
            found.push({
              severity: 'error',
              message: `Font "${name}" may not be embedded (no subset prefix).`,
            })
          } else {
            found.push({ severity: 'info', message: `Font "${name}" is embedded as a subset.` })
          }
        }
      }

      if (found.length === 0) {
        found.push({ severity: 'info', message: 'No print issues detected.' })
      }
      setIssues(found)
    } catch {
      toast.error('Could not read this PDF. Make sure it is a valid file.')
      setIssues([])
    }
  }, [settings.minMargin])

  const handleFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please pick a PDF file.')
      return
    }
    void analyze(file)
  }, [analyze])

  const downloadReport = useCallback(() => {
    if (issues.length === 0) return
    const lines = [
      'Print Checker Report',
      `File: ${fileName}`,
      `Checked: ${new Date().toLocaleString()}`,
      `Minimum margin: ${settings.minMargin} pt`,
      '',
      `Issues (${issues.length}):`,
      '',
      ...issues.map((i) => `[${i.severity.toUpperCase()}] ${i.message}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename(fileName.replace(/\.pdf$/i, '') + '-print-check-report.txt', 'print-check-report.txt'))
  }, [issues, fileName, settings.minMargin])

  const pickFile = useCallback(() => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/pdf'
    input.onchange = () => {
      const f = input.files?.[0]
      if (f) handleFile(f)
    }
    input.click()
  }, [handleFile])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PDF is analyzed in this tab with pdf-lib. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="min-margin">Minimum margin (points)</Label>
        <Input
          id="min-margin"
          type="number"
          min={0}
          max={200}
          value={settings.minMargin}
          onChange={(e) => set({ minMargin: Math.max(0, Number(e.target.value) || 0) })}
          className="min-h-11 w-32"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={pickFile} className="min-h-11">Pick PDF</Button>
        {issues.length > 0 && (
          <Button variant="outline" className="min-h-11" onClick={downloadReport}>Download report</Button>
        )}
      </div>
      {issues.length > 0 && (
        <div className="space-y-2" role="list" aria-label="Print check issues">
          {issues.map((issue, idx) => (
            <div
              key={idx}
              role="listitem"
              className={`flex items-start gap-2 rounded-md border p-3 text-sm ${
                issue.severity === 'error'
                  ? 'border-red-300 bg-red-50 text-red-800'
                  : issue.severity === 'warning'
                    ? 'border-yellow-300 bg-yellow-50 text-yellow-800'
                    : 'border-border bg-background text-muted-foreground'
              }`}
            >
              <Badge variant={issue.severity === 'error' ? 'destructive' : issue.severity === 'warning' ? 'secondary' : 'outline'}>
                {issue.severity}
              </Badge>
              <span>{issue.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
