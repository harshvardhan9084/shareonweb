'use client'

// Markdown Table to CSV — parses markdown table syntax into CSV.
// All parsing happens locally in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function MarkdownToCsvTool() {
  const [input, setInput] = useState('')
  const [csv, setCsv] = useState('')
  const settings = useToolSettings('sow-markdown-to-csv-settings-v1', { delimiter: ',' })

  const parseMarkdownTable = useCallback((text: string): string => {
    if (!text.trim()) return ''

    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
    const tableLines = lines.filter((l) => l.includes('|'))
    if (tableLines.length < 2) return ''

    const splitRow = (row: string): string[] => {
      let cleaned = row.trim()
      if (cleaned.startsWith('|')) cleaned = cleaned.slice(1)
      if (cleaned.endsWith('|')) cleaned = cleaned.slice(0, -1)
      const cells: string[] = []
      let current = ''
      let escaped = false
      for (const ch of cleaned) {
        if (ch === '\\' && !escaped) {
          escaped = true
          continue
        }
        if (ch === '|' && !escaped) {
          cells.push(current.trim())
          current = ''
        } else {
          current += ch
          escaped = false
        }
      }
      cells.push(current.trim())
      return cells
    }

    const escapeCsv = (cell: string): string => {
      if (/[,"\n]/.test(cell)) {
        return `"${cell.replace(/"/g, '""')}"`
      }
      return cell
    }

    const rows = tableLines
      .filter((line, idx) => {
        if (idx === 1) {
          return !/^[\s|:\-]+$/.test(line)
        }
        return true
      })
      .map(splitRow)

    if (rows.length === 0) return ''

    const delim = settings.delimiter
    return rows.map((row) => row.map(escapeCsv).join(delim)).join('\n')
  }, [settings.delimiter])

  const handleInput = useCallback((value: string) => {
    setInput(value)
    const result = parseMarkdownTable(value)
    setCsv(result)
    if (value.trim() && !result) {
      toast.error('No markdown table found.')
    }
  }, [parseMarkdownTable])

  const handleDownload = useCallback(() => {
    if (!csv) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('markdown-table.csv'))
  }, [csv])

  const charCount = useMemo(() => input.length, [input])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="md-input">Markdown table</Label>
        <Textarea
          id="md-input"
          value={input}
          onChange={(e) => handleInput(e.target.value)}
          placeholder="| Name | Age |\n|------|-----|\n| Alice | 30  |\n| Bob   | 25  |"
          className="min-h-40 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">{charCount} characters</p>
      </div>
      {csv && (
        <div className="space-y-2">
          <Label htmlFor="csv-output">CSV output</Label>
          <Textarea
            id="csv-output"
            readOnly
            value={csv}
            className="min-h-40 font-mono text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(csv)}
            >
              Copy CSV
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleDownload}
            >
              <Download className="mr-2 h-4 w-4" />
              Download .csv
            </Button>
          </div>
        </div>
      )}
      {!csv && input.trim() && (
        <div className="flex items-center gap-2 rounded-md border border-border bg-background p-3 text-sm text-muted-foreground">
          <FileText className="h-4 w-4" />
          Paste a markdown table to see CSV output.
        </div>
      )}
    </div>
  )
}