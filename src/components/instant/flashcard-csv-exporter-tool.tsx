'use client'

// Flashcard CSV Exporter — build Anki-ready CSV files from two-column text
// or pasted CSV. Fully client-side: parsing, quoting, preview, and download
// all happen in this tab with no network calls.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { delimiter: ',' }

const DELIMITERS = [
  { value: ',', label: 'Comma (,)' },
  { value: '\t', label: 'Tab' },
  { value: ';', label: 'Semicolon (;)' },
]

function parseCsv(text: string, delim: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === delim) {
        row.push(field)
        field = ''
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++
        row.push(field)
        if (row.some(c => c.trim() !== '')) rows.push(row)
        row = []
        field = ''
      } else {
        field += ch
      }
    }
  }
  row.push(field)
  if (row.some(c => c.trim() !== '')) rows.push(row)
  return rows
}

function quoteField(field: string, delim: string): string {
  if (field.includes(delim) || field.includes('"') || field.includes('\n')) {
    return '"' + field.replace(/"/g, '""') + '"'
  }
  return field
}

function toCsv(rows: string[][], delim: string): string {
  return rows.map(row => row.map(cell => quoteField(cell, delim)).join(delim)).join('\n')
}

export function FlashcardCsvExporterTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('flashcard-csv-exporter', DEFAULTS)

  const rows = useMemo(() => parseCsv(text, settings.delimiter), [text, settings.delimiter])
  const csv = useMemo(() => toCsv(rows, settings.delimiter), [rows, settings.delimiter])

  const download = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add at least one term and definition pair first.')
      return
    }
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'flashcards.csv')
  }, [csv, rows.length])

  const copy = useCallback(async () => {
    if (rows.length === 0) {
      toast.error('Add at least one term and definition pair first.')
      return
    }
    const ok = await copyWithFeedback(csv)
    if (!ok) toast.error('Copy failed — try the download button instead.')
  }, [csv, rows.length])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="flashcard-input">Paste two-column text or CSV</Label>
        <textarea
          id="flashcard-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'term, definition\ncat, small furry animal\ndog, loyal companion'}
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="delimiter-select">CSV delimiter</Label>
        <Select value={settings.delimiter} onValueChange={(v) => set({ delimiter: v })}>
          <SelectTrigger id="delimiter-select" className="min-h-11 w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DELIMITERS.map(d => (
              <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={download} className="min-h-11 w-full sm:w-auto">Download CSV</Button>
        <Button onClick={copy} variant="outline" className="min-h-11 w-full sm:w-auto">Copy to clipboard</Button>
      </div>
      {rows.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Preview ({rows.length} rows)</h3>
          <div className="max-h-64 overflow-auto rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Term</TableHead>
                  <TableHead>Definition</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{row[0] || ''}</TableCell>
                    <TableCell>{row[1] || ''}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
