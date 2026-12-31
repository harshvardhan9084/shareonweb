'use client'

// Checklist Maker — build a reusable checklist with live progress, download,
// copy, and reset. All state lives in this tab; nothing leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { items: ['Pack passport', 'Book hotel', 'Charge camera'] }

interface ChecklistItem {
  id: number
  text: string
  done: boolean
}

export function ChecklistMakerTool() {
  const [settings, set] = useToolSettings('checklist-maker', DEFAULTS)
  const [items, setItems] = useState<ChecklistItem[]>(
    settings.items.map((text, i) => ({ id: i, text, done: false })),
  )
  const [draft, setDraft] = useState('')

  const addItem = useCallback(() => {
    const text = draft.trim()
    if (!text) {
      toast.error('Enter an item first.')
      return
    }
    setItems((prev) => [...prev, { id: Date.now(), text, done: false }])
    setDraft('')
  }, [draft])

  const toggleItem = useCallback((id: number) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, done: !it.done } : it)))
  }, [])

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((it) => it.id !== id))
  }, [])

  const reset = useCallback(() => {
    setItems((prev) => prev.map((it) => ({ ...it, done: false })))
    toast.success('Checklist reset.')
  }, [])

  const doneCount = useMemo(() => items.filter((it) => it.done).length, [items])
  const total = items.length
  const progress = total === 0 ? 0 : Math.round((doneCount / total) * 100)

  const buildText = useCallback(() => {
    return items.map((it) => `${it.done ? '[x]' : '[ ]'} ${it.text}`).join('\n')
  }, [items])

  const download = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one item first.')
      return
    }
    const blob = new Blob([buildText()], { type: 'text/plain' })
    downloadBlob(blob, 'checklist.txt')
  }, [buildText, items.length])

  const copy = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one item first.')
      return
    }
    copyWithFeedback(buildText())
  }, [buildText, items.length])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your checklist never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="new-item">Add an item</Label>
        <div className="flex gap-2">
          <Input
            id="new-item"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addItem()
            }}
            placeholder="e.g. Pack charger"
            className="min-h-11 flex-1"
          />
          <Button onClick={addItem} className="min-h-11">
            <Plus className="mr-2 h-4 w-4" /> Add
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-foreground">Progress</span>
          <span className="text-muted-foreground">{doneCount} / {total} ({progress}%)</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 rounded-md border border-border bg-background p-3">
            <Checkbox
              id={`item-${item.id}`}
              checked={item.done}
              onCheckedChange={() => toggleItem(item.id)}
              className="h-5 w-5"
            />
            <label
              htmlFor={`item-${item.id}`}
              className={`flex-1 cursor-pointer text-sm ${item.done ? 'text-muted-foreground line-through' : 'text-foreground'}`}
            >
              {item.text}
            </label>
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => removeItem(item.id)}
              aria-label={`Remove ${item.text}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
        {items.length === 0 && (
          <li className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
            No items yet. Add one above.
          </li>
        )}
      </ul>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={download} className="min-h-11">Download</Button>
        <Button variant="outline" onClick={copy} className="min-h-11">Copy</Button>
        <TwoStepClear
          onErase={reset}
          question="Reset checklist?"
          confirmLabel="Reset"
          keepLabel="Cancel"
          className="min-h-11"
        />
      </div>
    </div>
  )
}
