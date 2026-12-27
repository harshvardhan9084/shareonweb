'use client'

// Data Anonymizer — masks emails, phones, names, and IDs in tabular data.
// Everything is processed locally in this tab with plain text handling.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'partial', delimiter: ',' }

export function DataAnonymizerTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [selectedCols, setSelectedCols] = useState<number[]>([])
  const [settings, set] = useToolSettings('data-anonymizer', DEFAULTS)

  const rows = useMemo(() => {
    const lines = input.split(/\r?\n/).filter((l) => l.trim())
    if (lines.length < 2) return []
    const delim = settings.delimiter === 'tab' ? '\t' : ','
    return lines.map((line) => line.split(delim))
  }, [input, settings.delimiter])

  const headers = rows.length > 0 ? rows[0] : []

  const maskValue = useCallback((value: string, colIndex: number) => {
    const isSelected = selectedCols.includes(colIndex)
    if (!isSelected) return value
    const trimmed = value.trim()
    if (!trimmed) return value
    if (settings.mode === 'full') return '[REDACTED]'
    const emailMatch = trimmed.match(/^([^@]+)@([^@]+)$/)
    if (emailMatch) {
      const name = emailMatch[1]
      const domain = emailMatch[2]
      const maskedName = name.length <= 2 ? name[0] + '*' : name.slice(0, 2) + '*'.repeat(Math.max(1, name.length - 2))
      return `${maskedName}@${domain}`
    }
    if (/^[\+]?[\d\s\-\(\)]{7,}$/.test(trimmed)) {
      const digits = trimmed.replace(/\D/g, '')
      if (digits.length >= 7) {
        return digits.slice(0, 3) + '***' + digits.slice(-2)
      }
    }
    if (trimmed.split(/\s+/).length >= 2 && /^[A-Za-zÀ-ÖØ-öø-ÿ'\-]+$/.test(trimmed.replace(/\s+/g, ''))) {
      const parts = trimmed.split(/\s+/)
      return parts.map((p) => p[0] + '.').join(' ')
    }
    if (/^[A-Za-z0-9_-]{4,}$/.test(trimmed) && /\d/.test(trimmed)) {
      return trimmed.slice(0, 2) + '***' + trimmed.slice(-1)
    }
    return '###'
  }, [selectedCols, settings.mode])

  const run = useCallback(() => {
    if (rows.length < 2) {
      toast.error('Paste a dataset with at least a header and one row.')
      return
    }
    if (selectedCols.length === 0) {
      toast.error('Select at least one column to anonymize.')
      return
    }
    const delim = settings.delimiter === 'tab' ? '\t' : ','
    const output = rows
      .map((row, rIdx) =>
        row.map((cell, cIdx) => maskValue(cell, cIdx)).join(delim)
      )
      .join('\n')
    setResult(output)
    toast.success('Anonymized ' + rows.length + ' rows.')
  }, [rows, selectedCols, settings.delimiter, maskValue])

  const toggleCol = useCallback((idx: number) => {
    setSelectedCols((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    )
  }, [])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'anonymized-data.csv')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your data never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="data-input">Paste your dataset (CSV or TSV)</Label>
        <Textarea
          id="data-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="name,email,phone,id\nAlice,alice@example.com,555-1234,AB12345\nBob,bob@example.org,555-5678,CD67890"
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="space-y-1">
          <Label htmlFor="delimiter-select">Delimiter</Label>
          <Select value={settings.delimiter} onValueChange={(v) => set({ delimiter: v })}>
            <SelectTrigger id="delimiter-select" className="min-h-11 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value=",">Comma</SelectItem>
              <SelectItem value="tab">Tab</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="mode-select">Masking mode</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
            <SelectTrigger id="mode-select" className="min-h-11 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="partial">Partial</SelectItem>
              <SelectItem value="full">Full replacement</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {headers.length > 0 && (
        <div className="space-y-2">
          <Label>Columns to anonymize</Label>
          <div className="flex flex-wrap gap-2">
            {headers.map((h, idx) => (
              <label
                key={idx}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm"
              >
                <Checkbox
                  checked={selectedCols.includes(idx)}
                  onCheckedChange={() => toggleCol(idx)}
                />
                <span className="max-w-40 truncate">{h}</span>
              </label>
            ))}
          </div>
        </div>
      )}
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Anonymize
      </Button>
      {result && (
        <div className="space-y-2">
          <Label>Anonymized result</Label>
          <div className="flex items-start gap-2">
            <code className="min-h-32 flex-1 overflow-x-auto whitespace-pre rounded-md border bg-background p-3 text-sm">
              {result}
            </code>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={download}
              >
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
