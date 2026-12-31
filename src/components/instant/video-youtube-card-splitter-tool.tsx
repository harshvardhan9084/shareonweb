'use client'

// YouTube Card Splitter — parses pasted text for timestamp+label lines,
// extracts them into editable rows, and exports CSV/JSON. Runs entirely in
// this tab: no server, no upload, no external calls.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  copyWithFeedback,
  downloadBlob,
  PrivacyStrip,
  PasteButton,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  format: 'csv',
  sort: 'time',
}

interface CardRow {
  id: number
  time: string
  seconds: number
  label: string
  url: string
}

function parseTime(raw: string): number | null {
  const m = raw.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
  if (!m) return null
  const h = m[3] ? parseInt(m[1], 10) : 0
  const mm = parseInt(m[3] ? m[2] : m[1], 10)
  const ss = parseInt(m[3] ? m[3] : m[2], 10)
  if (mm > 59 || ss > 59) return null
  return h * 3600 + mm * 60 + ss
}

function formatSeconds(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return h > 0
    ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function extractCards(text: string): CardRow[] {
  const lines = text.split(/\r?\n/)
  const out: CardRow[] = []
  let nextId = 1
  for (const line of lines) {
    const m = line.match(/(\d{1,2}[:.]\d{2}(?::\d{2})?)/)
    if (!m) continue
    const rawTime = m[1].replace(/\./g, ':')
    const seconds = parseTime(rawTime)
    if (seconds === null) continue
    const label = line.replace(m[0], '').trim().replace(/^[-–—:]+/, '').trim()
    out.push({
      id: nextId++,
      time: formatSeconds(seconds),
      seconds,
      label: label || 'Untitled',
      url: '',
    })
  }
  return out
}

function toCSV(rows: CardRow[]): string {
  const header = 'Time,Label,URL'
  const body = rows
    .map((r) => {
      const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
      return [esc(r.time), esc(r.label), esc(r.url)].join(',')
    })
    .join('\n')
  return header + '\n' + body + '\n'
}

function toJSON(rows: CardRow[]): string {
  return JSON.stringify(
    rows.map((r) => ({ time: r.time, label: r.label, url: r.url })),
    null,
    2,
  ) + '\n'
}

export function VideoYoutubeCardSplitterTool() {
  const [text, setText] = useState('')
  const [rows, setRows] = useState<CardRow[]>([])
  const [hasRun, setHasRun] = useState(false)
  const [settings, set] = useToolSettings('video-youtube-card-splitter', DEFAULTS)

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some YouTube description or comment text first.')
      return
    }
    const cards = extractCards(text)
    if (cards.length === 0) {
      toast.error('No valid timestamps found. Try lines like "01:23 Intro".')
      setRows([])
      setHasRun(true)
      return
    }
    setRows(cards)
    setHasRun(true)
    toast.success(`Found ${cards.length} card${cards.length === 1 ? '' : 's'}.`)
  }, [text])

  const sortedRows = useMemo(() => {
    const copy = [...rows]
    if (settings.sort === 'time') {
      copy.sort((a, b) => a.seconds - b.seconds)
    } else {
      copy.sort((a, b) => a.label.localeCompare(b.label))
    }
    return copy
  }, [rows, settings.sort])

  const output = useMemo(() => {
    if (sortedRows.length === 0) return ''
    return settings.format === 'json' ? toJSON(sortedRows) : toCSV(sortedRows)
  }, [sortedRows, settings.format])

  const updateRow = useCallback((id: number, patch: Partial<CardRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }, [])

  const removeRow = useCallback((id: number) => {
    setRows((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const download = useCallback(() => {
    if (!output) return
    const ext = settings.format === 'json' ? 'json' : 'csv'
    downloadBlob(new Blob([output], { type: 'text/plain' }), `youtube-cards.${ext}`)
  }, [output, settings.format])

  const clearAll = useCallback(() => {
    setText('')
    setRows([])
    setHasRun(false)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="src-text">YouTube description or comments</Label>
          <PasteButton target="YouTube text" onPaste={(t) => setText(t)} />
        </div>
        <Textarea
          id="src-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste text with timestamps like:&#10;00:00 Intro&#10;01:23 Setup&#10;03:45 Results"
          className="min-h-32"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          Extract cards
        </Button>
        <TwoStepClear
          question="Clear all cards and input?"
          onErase={clearAll}
        />
      </div>

      {hasRun && rows.length === 0 && (
        <p className="text-sm text-muted-foreground">No cards extracted from that text.</p>
      )}

      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <Label>Sort by</Label>
              <Select
                value={settings.sort}
                onValueChange={(v) => set({ sort: v })}
              >
                <SelectTrigger id="sort-select" className="min-h-11 w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="time">Time</SelectItem>
                  <SelectItem value="label">Label</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Export format</Label>
              <Select
                value={settings.format}
                onValueChange={(v) => set({ format: v })}
              >
                <SelectTrigger id="format-select" className="min-h-11 w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-3 py-2 text-left font-medium">Time</th>
                  <th className="px-3 py-2 text-left font-medium">Label</th>
                  <th className="px-3 py-2 text-left font-medium">URL</th>
                  <th className="px-3 py-2 text-right font-medium">Remove</th>
                </tr>
              </thead>
              <tbody>
                {sortedRows.map((row) => (
                  <tr key={row.id} className="border-b last:border-0">
                    <td className="px-3 py-2">
                      <Input
                        value={row.time}
                        onChange={(e) => {
                          const sec = parseTime(e.target.value)
                          updateRow(row.id, {
                            time: e.target.value,
                            seconds: sec ?? row.seconds,
                          })
                        }}
                        aria-label={`Time for ${row.label}`}
                        className="min-h-11 w-28"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={row.label}
                        onChange={(e) => updateRow(row.id, { label: e.target.value })}
                        aria-label={`Label for ${row.time}`}
                        className="min-h-11 w-full min-w-40"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={row.url}
                        onChange={(e) => updateRow(row.id, { url: e.target.value })}
                        placeholder="https://..."
                        aria-label={`URL for ${row.label}`}
                        className="min-h-11 w-full min-w-40"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        onClick={() => removeRow(row.id)}
                        aria-label={`Remove ${row.label}`}
                      >
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2">
            <Label>Output</Label>
            <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs">
              {output}
            </pre>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => copyWithFeedback(output)}
              >
                Copy {settings.format.toUpperCase()}
              </Button>
              <Button variant="outline" className="min-h-11" onClick={download}>
                Download {settings.format.toUpperCase()}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
