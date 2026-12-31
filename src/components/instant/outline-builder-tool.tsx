'use client'

// Outline Builder — build numbered document outlines with keyboard-only moves,
// indents, and live preview. Everything stays in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type OutlineItem = {
  id: number
  text: string
  level: number
}

const DEFAULTS = {}

let nextId = 1

function buildOutline(items: OutlineItem[]): string {
  const lines: string[] = []
  const counts: number[] = []
  for (const item of items) {
    if (!item.text.trim()) continue
    const level = Math.max(0, Math.min(item.level, 6))
    while (counts.length <= level) counts.push(0)
    for (let i = level + 1; i < counts.length; i++) counts[i] = 0
    counts[level]++
    const prefix = counts.slice(0, level + 1).join('.')
    lines.push(`${prefix} ${item.text.trim()}`)
  }
  return lines.join('\n')
}

export function OutlineBuilderTool() {
  const [items, setItems] = useState<OutlineItem[]>([{ id: nextId++, text: '', level: 0 }])
  const [focusedId, setFocusedId] = useState<number | null>(items[0].id)
  const textareaRefs = useRef<Record<number, HTMLTextAreaElement | null>>({})
  const [, set] = useToolSettings('outline-builder', DEFAULTS)

  const updateItem = useCallback((id: number, patch: Partial<OutlineItem>) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, ...patch } : item))
  }, [])

  const addItemAfter = useCallback((id: number) => {
    const newItem = { id: nextId++, text: '', level: 0 }
    setItems(prev => {
      const idx = prev.findIndex(item => item.id === id)
      const next = [...prev]
      next.splice(idx + 1, 0, newItem)
      return next
    })
    setFocusedId(newItem.id)
    setTimeout(() => textareaRefs.current[newItem.id]?.focus(), 0)
  }, [])

  const removeItem = useCallback((id: number) => {
    setItems(prev => {
      if (prev.length <= 1) return prev
      const idx = prev.findIndex(item => item.id === id)
      const next = prev.filter(item => item.id !== id)
      const nextFocus = next[Math.min(idx, next.length - 1)]
      setFocusedId(nextFocus.id)
      setTimeout(() => textareaRefs.current[nextFocus.id]?.focus(), 0)
      return next
    })
  }, [])

  const moveItem = useCallback((id: number, dir: -1 | 1) => {
    setItems(prev => {
      const idx = prev.findIndex(item => item.id === id)
      const target = idx + dir
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return next
    })
  }, [])

  const changeLevel = useCallback((id: number, delta: number) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, level: Math.max(0, Math.min(6, item.level + delta)) } : item))
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent, id: number) => {
    const target = e.target as HTMLTextAreaElement
    const isStart = target.selectionStart === 0
    const isEnd = target.selectionStart === target.value.length

    if (e.key === 'Enter') {
      e.preventDefault()
      addItemAfter(id)
    } else if (e.key === 'Backspace' && isStart && !target.value) {
      e.preventDefault()
      removeItem(id)
    } else if (e.key === 'Tab') {
      e.preventDefault()
      changeLevel(id, e.shiftKey ? -1 : 1)
    } else if (e.key === 'ArrowUp' && isStart) {
      e.preventDefault()
      moveItem(id, -1)
    } else if (e.key === 'ArrowDown' && isEnd) {
      e.preventDefault()
      moveItem(id, 1)
    }
  }, [addItemAfter, removeItem, moveItem, changeLevel])

  const result = buildOutline(items)

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Add at least one item first.')
      return
    }
    const ok = await copyWithFeedback(result)
    if (!ok) toast.error('Copy failed.')
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Add at least one item first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'outline.txt'
    a.click()
    URL.revokeObjectURL(url)
  }, [result])

  const handleClear = useCallback(() => {
    setItems([{ id: nextId++, text: '', level: 0 }])
    setFocusedId(items[0].id)
    setTimeout(() => textareaRefs.current[items[0].id]?.focus(), 0)
  }, [items])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your outline is built right in this tab. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="outline-editor">Outline items</Label>
        <div className="space-y-1">
          {items.map(item => (
            <div key={item.id} className="flex items-start gap-1">
              <span className="mt-3 w-8 shrink-0 text-right text-sm text-muted-foreground" aria-hidden="true">
                {item.level + 1}.
              </span>
              <Textarea
                ref={el => { textareaRefs.current[item.id] = el }}
                id={focusedId === item.id ? 'outline-editor' : undefined}
                value={item.text}
                onChange={e => updateItem(item.id, { text: e.target.value })}
                onKeyDown={e => handleKeyDown(e, item.id)}
                onFocus={() => setFocusedId(item.id)}
                placeholder="Type an item…"
                className="min-h-11 min-w-0 flex-1 resize-y"
                rows={1}
                aria-label={`Outline item ${items.indexOf(item) + 1}`}
              />
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Enter adds an item · Tab indents · Shift+Tab outdents · Arrow keys move items.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">Copy outline</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">Download .txt</Button>
        <TwoStepClear
          question="Clear all outline items?"
          onErase={handleClear}
          className="min-h-11"
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Live preview</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm whitespace-pre-wrap">
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}