'use client'

// Column Extractor — extracts the Nth column from delimited text.
// Everything runs in the browser using plain string parsing. No data leaves
// the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  separator: 'comma',
  column: 1,
}

const SEPARATORS = {
  comma: ',',
  tab: '\t',
  semicolon: ';',
  pipe: '|',
  custom: '|',
}

function parseDelimited(text: string, separator: string): string[][] {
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
      } else if (ch === separator) {
        row.push(field)
        field = ''
      } else if (ch === '\n') {
        row.push(field)
        rows.push(row)
        row = []
        field = ''
      } else if (ch === '\r') {
        // skip carriage returns, they come with \n
      } else {
        field += ch
      }
    }
  }

  // flush last field/row
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows
}

export function ColumnExtractorTool() {
  const [text, setText] = useState('')
  const [customSeparator, setCustomSeparator] = useState('|')
  const [settings, set] = useToolSettings('column-extractor', DEFAULTS)

  const separator = useMemo(() => {
    if (settings.separator === 'custom') {
      return customSeparator || SEPARATORS.custom
    }
    return SEPARATORS[settings.separator as keyof typeof SEPARATORS]
  }, [settings.separator, customSeparator])

  const result = useMemo(() => {
    if (!text.trim()) return ''
    const rows = parseDelimited(text, separator)
    const col = settings.column - 1
    return rows
      .filter((row) => row.length > col)
      .map((row) => row[col])
      .join('\n')
  }, [text, separator, settings.column])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('No column to copy yet.')
      return
    }
    void copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('No column to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `column-${settings.column}.txt`)
  }, [result, settings.column])

  const handleClear = useCallback(() => {
    setText('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="delimited-text">Delimited text</Label>
        <Textarea
          id="delimited-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your CSV, TSV, or delimited text here…"
          rows={8}
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="separator-select">Separator</Label>
          <Select
            value={settings.separator}
            onValueChange={(v) => set({ separator: v })}
          >
            <SelectTrigger id="separator-select" className="min-h-11 w-full">
              <SelectValue placeholder="Choose separator" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="comma">Comma (,)</SelectItem>
              <SelectItem value="tab">Tab</SelectItem>
              <SelectItem value="semicolon">Semicolon (;)</SelectItem>
              <SelectItem value="pipe">Pipe (|)</SelectItem>
              <SelectItem value="custom">Custom…</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.separator === 'custom' ? (
          <div className="space-y-2">
            <Label htmlFor="custom-separator">Custom separator</Label>
            <Input
              id="custom-separator"
              value={customSeparator}
              onChange={(e) => setCustomSeparator(e.target.value)}
              placeholder="e.g. |"
              maxLength={4}
              className="min-h-11 font-mono"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="column-number">Column number</Label>
            <Input
              id="column-number"
              type="number"
              min={1}
              value={settings.column}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10)
                set({ column: Number.isNaN(v) ? 1 : Math.max(1, v) })
              }}
              className="min-h-11"
            />
          </div>
        )}
      </div>

      {settings.separator !== 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="column-number">Column number</Label>
          <Input
            id="column-number"
            type="number"
            min={1}
            value={settings.column}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10)
              set({ column: Number.isNaN(v) ? 1 : Math.max(1, v) })
            }}
            className="min-h-11"
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={handleCopy}
          className="min-h-11"
          disabled={!result}
        >
          Copy column
        </Button>
        <Button
          variant="outline"
          onClick={handleDownload}
          className="min-h-11"
          disabled={!result}
        >
          Download .txt
        </Button>
        <TwoStepClear
          question="Clear all text?"
          onErase={handleClear}
          confirmLabel="Clear"
        />
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Extracted column {settings.column}
            </span>
            <span className="text-xs text-muted-foreground">
              {result.split('\n').filter(Boolean).length} rows
            </span>
          </div>
          <div className="max-h-64 overflow-auto rounded-md border border-border bg-background p-3">
            <pre className="text-sm whitespace-pre-wrap break-words font-mono">
              {result}
            </pre>
          </div>
        </div>
      )}

      {!result && text.trim() && (
        <p className="text-sm text-muted-foreground">
          No rows found with column {settings.column} — check your separator and
          column number.
        </p>
      )}
    </div>
  )
}