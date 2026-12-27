'use client'

// HTML Table to CSV — parses pasted HTML table markup with the browser's DOM
// parser and emits clean CSV. All parsing happens in this tab; nothing is sent
// anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { keepHeaders: true }

function escapeCsvCell(value: string): string {
  if (/[,"\n\r]/.test(value)) {
    return '"' + value.replace(/"/g, '""') + '"'
  }
  return value
}

function htmlTableToCsv(html: string, keepHeaders: boolean): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const table = doc.querySelector('table')
  if (!table) return ''
  const rows = Array.from(table.querySelectorAll('tr'))
  const lines: string[] = []
  rows.forEach((row, index) => {
    const cells = Array.from(
      row.querySelectorAll('th, td'),
      (cell) => cell.textContent?.trim() ?? '',
    )
    if (cells.length === 0) return
    if (index === 0 && !keepHeaders && cells.every((c) => /^[a-z]+$/i.test(c))) {
      return
    }
    lines.push(cells.map(escapeCsvCell).join(','))
  })
  return lines.join('\n')
}

export function HtmlTableToCsvTool() {
  const [html, setHtml] = useState('')
  const [settings, set] = useToolSettings('html-table-to-csv', DEFAULTS)

  const csv = useMemo(() => {
    if (!html.trim()) return ''
    try {
      return htmlTableToCsv(html, settings.keepHeaders)
    } catch {
      return ''
    }
  }, [html, settings.keepHeaders])

  const handleDownload = useCallback(() => {
    if (!csv) {
      toast.error('Nothing to download yet — paste an HTML table first.')
      return
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'table.csv')
  }, [csv])

  const handleCopy = useCallback(() => {
    if (!csv) {
      toast.error('Nothing to copy yet — paste an HTML table first.')
      return
    }
    copyWithFeedback(csv)
  }, [csv])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your HTML and CSV never leave this device — parsing happens in this tab." />
      <div className="space-y-2">
        <Label htmlFor="html-input">HTML table markup</Label>
        <Textarea
          id="html-input"
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          placeholder="<table><tr><th>Name</th><th>Age</th></tr><tr><td>Ada</td><td>36</td></tr></table>"
          className="min-h-40 font-mono text-sm"
          spellCheck={false}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.keepHeaders}
            onChange={(e) => set({ keepHeaders: e.target.checked })}
            className="size-4"
          />
          Treat first row as header
        </label>
        <TwoStepClear
          question="Clear the HTML input?"
          onErase={() => setHtml('')}
        />
      </div>
      {csv && (
        <div className="space-y-2">
          <Label>CSV preview</Label>
          <div className="max-h-64 overflow-auto rounded-md border bg-background p-3">
            <pre className="text-sm whitespace-pre-wrap break-all">{csv}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} variant="outline" className="min-h-11">
              Copy CSV
            </Button>
            <Button onClick={handleDownload} className="min-h-11">
              Download .csv
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
