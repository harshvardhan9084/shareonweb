'use client'

// Retrospective Notes — run a keep/change/try retrospective and export
// the summary. Everything is processed locally in this tab with plain
// browser APIs; no data ever leaves your device.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface RetroItem {
  id: number
  text: string
}

const COLUMNS = [
  { key: 'keep', title: 'Keep', hint: 'What worked well?' },
  { key: 'change', title: 'Change', hint: 'What needs adjusting?' },
  { key: 'try', title: 'Try', hint: 'What new idea to test?' },
] as const

type ColumnKey = (typeof COLUMNS)[number]['key']

export function RetroNotesTool() {
  const settings = useToolSettings('sow-retro-notes-settings-v1', {
    keep: [] as RetroItem[],
    change: [] as RetroItem[],
    try: [] as RetroItem[],
    nextId: 1,
  })

  const [items, setItems] = useState<Record<ColumnKey, RetroItem[]>>({
    keep: settings.keep,
    change: settings.change,
    try: settings.try,
  })
  const [nextId, setNextId] = useState(settings.nextId)

  const persist = useCallback((next: Record<ColumnKey, RetroItem[]>, id: number) => {
    settings.set({ keep: next.keep, change: next.change, try: next.try, nextId: id })
  }, [settings])

  const addItem = useCallback((col: ColumnKey) => {
    const id = nextId
    const next = { ...items, [col]: [...items[col], { id, text: '' }] }
    setItems(next)
    setNextId(id + 1)
    persist(next, id + 1)
  }, [items, nextId, persist])

  const updateItem = useCallback((col: ColumnKey, id: number, text: string) => {
    const next = {
      ...items,
      [col]: items[col].map((it) => (it.id === id ? { ...it, text } : it)),
    }
    setItems(next)
    persist(next, nextId)
  }, [items, nextId, persist])

  const removeItem = useCallback((col: ColumnKey, id: number) => {
    const next = {
      ...items,
      [col]: items[col].filter((it) => it.id !== id),
    }
    setItems(next)
    persist(next, nextId)
  }, [items, nextId, persist])

  const buildSummary = useCallback(() => {
    const lines: string[] = ['Retrospective Notes', '']
    for (const col of COLUMNS) {
      const colItems = items[col.key].map((it) => it.text.trim()).filter(Boolean)
      lines.push(`${col.title}:`)
      if (colItems.length === 0) {
        lines.push('  (none)')
      } else {
        colItems.forEach((t) => lines.push(`  - ${t}`))
      }
      lines.push('')
    }
    return lines.join('\n').trim()
  }, [items])

  const copySummary = useCallback(() => {
    const summary = buildSummary()
    if (!summary) {
      toast.error('Add at least one item first.')
      return
    }
    copyWithFeedback(summary)
  }, [buildSummary])

  const downloadSummary = useCallback(() => {
    const summary = buildSummary()
    if (!summary) {
      toast.error('Add at least one item first.')
      return
    }
    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('retrospective-notes.txt'))
  }, [buildSummary])

  const hasAny = Object.values(items).some((arr) => arr.some((it) => it.text.trim()))

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => (
          <div key={col.key} className="space-y-2 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">{col.title}</Label>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11"
                onClick={() => addItem(col.key)}
                aria-label={`Add ${col.title.toLowerCase()} item`}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">{col.hint}</p>
            {items[col.key].length === 0 && (
              <p className="py-2 text-sm text-muted-foreground">No items yet.</p>
            )}
            {items[col.key].map((it) => (
              <div key={it.id} className="flex items-start gap-2">
                <Input
                  value={it.text}
                  onChange={(e) => updateItem(col.key, it.id, e.target.value)}
                  placeholder={`Add a ${col.title.toLowerCase()} item…`}
                  aria-label={`${col.title} item`}
                  className="min-h-11 flex-1"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 shrink-0"
                  onClick={() => removeItem(col.key, it.id)}
                  aria-label={`Remove ${col.title.toLowerCase()} item`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        ))}
      </div>

      {hasAny && (
        <div className="space-y-2">
          <Label>Summary Preview</Label>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-background p-3 font-mono text-sm">
            {buildSummary()}
          </pre>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={copySummary} className="min-h-11 flex-1 sm:flex-none">
              <Copy className="mr-2 h-4 w-4" /> Copy Summary
            </Button>
            <Button onClick={downloadSummary} variant="outline" className="min-h-11 flex-1 sm:flex-none">
              <Download className="mr-2 h-4 w-4" /> Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
