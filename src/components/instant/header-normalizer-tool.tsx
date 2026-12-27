'use client'

// Header Normalizer — rewrites CSV headers to snake_case, camelCase or
// Title Case entirely in the browser. Parses CSV with a small state machine
// that respects quoted fields, so it works on messy real-world files.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { format: 'snake' as 'snake' | 'camel' | 'title' }

const toSnake = (s: string) =>
  s
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[\s\W]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .toLowerCase()

const toCamel = (s: string) =>
  toSnake(s)
    .split('_')
    .map((w, i) => (i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join('')

const toTitle = (s: string) =>
  s
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[\s\W]+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(' ')

const parseCSV = (text: string): string[][] => {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += c
      }
    } else {
      if (c === '"') {
        inQuotes = true
      } else if (c === ',') {
        row.push(field)
        field = ''
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++
        row.push(field)
        rows.push(row)
        row = []
        field = ''
      } else {
        field += c
      }
    }
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ''))
}

const normalizeHeaders = (rows: string[][], format: string): string[][] => {
  if (!rows.length) return []
  const seen = new Map<string, number>()
  const headers = rows[0].map((h) => {
    const base = format === 'snake' ? toSnake(h) : format === 'camel' ? toCamel(h) : toTitle(h)
    const clean = base || 'column'
    const count = seen.get(clean) || 0
    seen.set(clean, count + 1)
    return count === 0 ? clean : `${clean}_${count + 1}`
  })
  return [headers, ...rows.slice(1)]
}

const rowsToCSV = (rows: string[][]): string =>
  rows
    .map((r) =>
      r
        .map((f) => (f.includes(',') || f.includes('"') || f.includes('\n') ? `"${f.replace(/"/g, '""')}"` : f))
        .join(',')
    )
    .join('\n')

export function HeaderNormalizerTool() {
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('header-normalizer', DEFAULTS)

  const { pick, input } = useFilePick('text/csv,.csv', false, false, (files) => {
    const file = files[0]
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => setText(String(reader.result || ''))
    reader.readAsText(file)
  })

  const result = useMemo(() => {
    if (!text.trim()) return ''
    const rows = parseCSV(text)
    if (rows.length < 2) {
      toast.error('Need a header row plus at least one data row.')
      return ''
    }
    return rowsToCSV(normalizeHeaders(rows, settings.format))
  }, [text, settings.format])

  const handleDownload = useCallback(() => {
    if (!result) return
    const base = fileName ? fileName.replace(/\.csv$/i, '') : 'headers'
    downloadBlob(new Blob([result], { type: 'text/csv;charset=utf-8' }), `${base}-${settings.format}.csv`)
  }, [result, fileName, settings.format])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your CSV never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV text</Label>
        <Textarea
          id="csv-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="name, age, email\nAlice, 30, alice@example.com"
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="format-select">Header format</Label>
          <Select value={settings.format} onValueChange={(v) => set({ format: v as 'snake' | 'camel' | 'title' })}>
            <SelectTrigger id="format-select" className="min-h-11 w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="snake">snake_case</SelectItem>
              <SelectItem value="camel">camelCase</SelectItem>
              <SelectItem value="title">Title Case</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" className="min-h-11" onClick={pick}>
          Pick CSV file
        </Button>
        {input}
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Normalized result</Label>
          <Textarea readOnly value={result} className="min-h-32 font-mono text-sm" />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button className="min-h-11" onClick={handleDownload}>
              Download CSV
            </Button>
            <DownloadAllButton files={[{ name: `headers-${settings.format}.csv`, blob: new Blob([result], { type: 'text/csv;charset=utf-8' }) }]} archiveName="headers-normalized.zip" />
          </div>
        </div>
      )}
    </div>
  )
}
