'use client'

// CSV to Markdown Tool — converts CSV text into markdown tables with alignment.
// All parsing and generation happens on-device with plain browser APIs.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Copy, Download, FileUp, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Align = 'left' | 'center' | 'right'

export function CsvToMarkdownTool() {
  const [input, setInput] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [alignments, setAlignments] = useState<Align[]>([])
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('csv-to-markdown', { align: 'left' as Align })

  const parseCSV = useCallback((text: string): string[][] => {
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
        } else if (ch === ',') {
          row.push(field)
          field = ''
        } else if (ch === '\n') {
          row.push(field)
          rows.push(row)
          row = []
          field = ''
        } else if (ch === '\r') {
          // skip
        } else {
          field += ch
        }
      }
    }

    if (field || row.length) {
      row.push(field)
      rows.push(row)
    }

    return rows.filter((r) => r.some((c) => c.trim() !== ''))
  }, [])

  const rows = useMemo(() => (input.trim() ? parseCSV(input) : []), [input, parseCSV])

  const columnCount = useMemo(() => {
    if (!rows.length) return 0
    return Math.max(...rows.map((r) => r.length))
  }, [rows])

  useEffect(() => {
    if (columnCount > 0 && alignments.length !== columnCount) {
      setAlignments(Array(columnCount).fill(settings.align))
    }
  }, [columnCount, alignments.length, settings.align])

  const markdown = useMemo(() => {
    if (!rows.length) return ''

    const cols = columnCount
    const normalized = rows.map((r) => {
      const out = [...r]
      while (out.length < cols) out.push('')
      return out.slice(0, cols)
    })

    const escape = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')
    const pad = (s: string) => (s.length ? ` ${s} ` : '')

    const header = normalized[0].map((c) => pad(escape(c))).join('|')
    const separator = Array.from({ length: cols }, (_, i) => {
      const a = alignments[i] ?? settings.align
      const dashes = '---'
      if (a === 'left') return `:${dashes}`
      if (a === 'right') return `${dashes}:`
      return `:${dashes}:`
    }).join('|')

    const body = normalized.slice(1).map((r) => r.map((c) => pad(escape(c))).join('|'))

    return `|${header}|\n|${separator}|\n${body.map((b) => `|${b}|`).join('\n')}`
  }, [rows, columnCount, alignments, settings.align])

  const handleFile = useCallback(async (f: File) => {
    setFile(f)
    const text = await f.text()
    setInput(text)
    toast.success(`Loaded ${safeFilename(f.name)}`)
  }, [])

  const clear = useCallback(() => {
    setInput('')
    setFile(null)
    setAlignments([])
  }, [])

  const copy = useCallback(() => {
    if (!markdown) return
    copyWithFeedback(markdown)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [markdown])

  const download = useCallback(() => {
    if (!markdown) return
    const base = file ? file.name.replace(/\.csv$/i, '') : 'converted'
    downloadBlob(
      new Blob([markdown], { type: 'text/markdown;charset=utf-8' }),
      `${safeFilename(base)}.md`
    )
  }, [markdown, file])

  const setAlign = useCallback((index: number, value: Align) => {
    setAlignments((prev) => prev.map((a, i) => (i === index ? value : a)))
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your CSV never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV input</Label>
        <Textarea
          id="csv-input"
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            setFile(null)
          }}
          placeholder="name,age,city&#10;Alice,30,New York&#10;Bob,25,London"
          className="min-h-40 font-mono text-sm"
          aria-describedby="csv-hint"
        />
        <p id="csv-hint" className="text-xs text-muted-foreground">
          Paste CSV or drop a file below.
        </p>
      </div>

      <DropZone
        accept=".csv,text/csv"
        onFile={handleFile}
        label="Drop a .csv file here"
      />

      {rows.length > 0 && (
        <div className="space-y-2">
          <Label>Column alignment</Label>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: columnCount }, (_, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{i + 1}</span>
                <Select value={alignments[i] ?? settings.align} onValueChange={(v) => setAlign(i, v as Align)}>
                  <SelectTrigger className="w-28 min-h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left">Left</SelectItem>
                    <SelectItem value="center">Center</SelectItem>
                    <SelectItem value="right">Right</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={clear} variant="outline" className="min-h-11" disabled={!input}>
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
        <Button onClick={copy} className="min-h-11" disabled={!markdown}>
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button onClick={download} variant="outline" className="min-h-11" disabled={!markdown}>
          <Download className="mr-2 h-4 w-4" /> Download .md
        </Button>
      </div>

      {markdown && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-4 text-xs">
            {markdown}
          </pre>
        </div>
      )}

      {!rows.length && input.trim() && (
        <p className="text-sm text-destructive">Could not parse CSV. Check your input.</p>
      )}
    </div>
  )
}
