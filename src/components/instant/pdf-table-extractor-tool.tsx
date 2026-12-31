'use client'

// PDF Table Extractor — reads the text layer of a PDF, finds lines with
// multiple columns, and produces a CSV you can preview and download.
// Runs entirely on-device via PDF.js from the browser bundle.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useFilePick, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { DropZone } from '@/components/instant/instant-kit'
import { FileText, AlertTriangle } from 'lucide-react'

const DEFAULTS = { delimiter: ',' }

interface Row { cells: string[] }

function parsePdfText(text: string): Row[] {
  const lines = text.split(/\r?\n/)
  const rows: Row[] = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const cells = trimmed.split(/\t| {2,}/).map(c => c.trim()).filter(Boolean)
    if (cells.length > 1) rows.push({ cells })
  }
  return rows
}

function toCsv(rows: Row[], delimiter: string): string {
  if (rows.length === 0) return ''
  const maxCols = Math.max(...rows.map(r => r.cells.length))
  const header = Array.from({ length: maxCols }, (_, i) => `Column${i + 1}`).join(delimiter)
  const body = rows.map(r => {
    const padded = [...r.cells]
    while (padded.length < maxCols) padded.push('')
    return padded.map(c => {
      const needsQuote = c.includes(delimiter) || c.includes('"') || c.includes('\n')
      return needsQuote ? `"${c.replace(/"/g, '""')}"` : c
    }).join(delimiter)
  }).join('\n')
  return `# Extracted by PDF Table Extractor — merged cells may appear split.\n${header}\n${body}`
}

export function PdfTableExtractorTool() {
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [error, setError] = useState('')
  const [settings, set] = useToolSettings('pdf-table-extractor', DEFAULTS)

  const extract = useCallback(async (file: File) => {
    setError('')
    setRows([])
    try {
      const buf = await file.arrayBuffer()
      const pdfjsLib = await import('pdfjs-dist')
      const pdf = await pdfjsLib.getDocument({ data: buf }).promise
      let fullText = ''
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const content = await page.getTextContent()
        fullText += content.items.map((item: any) => ('str' in item ? item.str : '')).join(' ') + '\n'
      }
      const parsed = parsePdfText(fullText)
      if (parsed.length === 0) {
        setError('No multi-column text found. This PDF may be scanned — try OCR first.')
        toast.error('No table detected. Scanned PDFs need OCR.')
        return
      }
      setRows(parsed)
      setFileName(file.name.replace(/\.pdf$/i, ''))
      toast.success(`Extracted ${parsed.length} rows from ${file.name}`)
    } catch {
      setError('Could not read this PDF. It may be corrupted or password-protected.')
      toast.error('Failed to read the PDF.')
    }
  }, [])

  const { pick, input } = useFilePick('.pdf', false, false, files => {
    if (files[0]) extract(files[0])
  })

  const download = useCallback(() => {
    if (rows.length === 0) return
    const csv = toCsv(rows, settings.delimiter)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, `${safeFilename(fileName || 'table')}.csv`)
  }, [rows, settings.delimiter, fileName])

  const previewRows = rows.slice(0, 20)
  const maxCols = Math.max(1, ...previewRows.map(r => r.cells.length))

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="The PDF is read entirely in this tab. Nothing is uploaded or sent anywhere." />
      <DropZone onFiles={files => { if (files[0]) extract(files[0]) }} title="Drop a PDF here" hint="Must have a selectable text layer (not scanned)" accept=".pdf" multiple={false} />
      {input}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={pick} className="min-h-11">
          <FileText className="mr-2 h-4 w-4" /> Choose PDF
        </Button>
        {fileName && <span className="text-sm text-muted-foreground">{fileName}</span>}
      </div>
      {error && (
        <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="w-48">
              <Label htmlFor="delimiter">Delimiter</Label>
              <Select value={settings.delimiter} onValueChange={v => set({ delimiter: v })}>
                <SelectTrigger id="delimiter" className="mt-1 min-h-11">
                  <SelectValue placeholder="Delimiter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value=",">Comma (,)</SelectItem>
                  <SelectItem value="\t">Tab</SelectItem>
                  <SelectItem value=";">Semicolon (;)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={download} className="min-h-11">Download CSV</Button>
          </div>
          <div className="max-h-96 overflow-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  {Array.from({ length: Math.min(maxCols, 8) }, (_, i) => (
                    <TableHead key={i}>Column {i + 1}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {previewRows.map((row, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: Math.min(maxCols, 8) }, (_, j) => (
                      <TableCell key={j}>{row.cells[j] || ''}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">Showing first {previewRows.length} of {rows.length} rows. Merged cells may appear split.</p>
        </div>
      )}
    </div>
  )
}

function safeFilename(name: string): string {
  return name.replace(/[^a-z0-9-_]/gi, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'table'
}
