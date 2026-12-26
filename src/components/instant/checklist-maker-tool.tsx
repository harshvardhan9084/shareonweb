'use client'

// Checklist Maker — create reusable checklists with live progress and reset.
// Everything runs in this tab; the list is saved in the browser via settings.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface ChecklistItem {
  id: number
  text: string
  done: boolean
}

export function ChecklistMakerTool() {
  const [draft, setDraft] = useState('')
  const [items, setItems] = useState<ChecklistItem[]>([])
  const settings = useToolSettings('sow-checklist-maker-settings-v1', { items: [] as ChecklistItem[] })

  const addItem = useCallback(() => {
    const text = draft.trim()
    if (!text) {
      toast.error('Enter an item first.')
      return
    }
    if (text.length > 500) {
      toast.error('Keep each item under 500 characters.')
      return
    }
    const next = [...items, { id: Date.now(), text, done: false }]
    setItems(next)
    settings.set({ items: next })
    setDraft('')
  }, [draft, items, settings])

  const toggleItem = useCallback((id: number) => {
    const next = items.map((i) => (i.id === id ? { ...i, done: !i.done } : i))
    setItems(next)
    settings.set({ items: next })
  }, [items, settings])

  const removeItem = useCallback((id: number) => {
    const next = items.filter((i) => i.id !== id)
    setItems(next)
    settings.set({ items: next })
  }, [items, settings])

  const resetAll = useCallback(() => {
    const next = items.map((i) => ({ ...i, done: false }))
    setItems(next)
    settings.set({ items: next })
    toast.success('Checklist reset.')
  }, [items, settings])

  const clearAll = useCallback(() => {
    setItems([])
    settings.set({ items: [] })
    toast.success('Checklist cleared.')
  }, [settings])

  const copyList = useCallback(() => {
    if (!items.length) {
      toast.error('Add at least one item first.')
      return
    }
    const text = items.map((i) => `${i.done ? '[x]' : '[ ]'} ${i.text}`).join('\n')
    copyWithFeedback(text)
  }, [items])

  const downloadList = useCallback(() => {
    if (!items.length) {
      toast.error('Add at least one item first.')
      return
    }
    const text = items.map((i) => `${i.done ? '[x]' : '[ ]'} ${i.text}`).join('\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('checklist.txt'))
  }, [items])

  const doneCount = items.filter((i) => i.done).length
  const percent = items.length ? Math.round((doneCount / items.length) * 100) : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your checklist never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="checklist-item">New item</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="checklist-item"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addItem()
            }}
            placeholder="Type an item…"
            className="min-h-11 flex-1"
          />
          <Button onClick={addItem} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
        </div>
      </div>

      {items.length > 0 && (
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{doneCount} of {items.length} done</span>
              <span>{percent}%</span>
            </div>
            <Progress value={percent} className="h-2" />
          </div>

          <ul className="space-y-2" aria-label="Checklist items">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-1 rounded-md border bg-background p-1 sm:gap-2 sm:p-2">
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`flex min-h-11 flex-1 items-center gap-2 text-left ${item.done ? 'text-muted-foreground line-through' : ''}`}
                  aria-pressed={item.done}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${item.done ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}
                  >
                    {item.done && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span className="break-words">{item.text}</span>
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 shrink-0"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.text}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={resetAll}>
              <RotateCcw className="mr-1 h-4 w-4" /> Reset
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyList}>
              <Copy className="mr-1 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadList}>
              <Download className="mr-1 h-4 w-4" /> Download
            </Button>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={clearAll}>
              <Trash2 className="mr-1 h-4 w-4" /> Clear all
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}