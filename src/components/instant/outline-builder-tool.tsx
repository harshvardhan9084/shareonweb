'use client'

// Outline Builder — build numbered document outlines with keyboard-only moves.
// Everything runs in this tab: no servers, no uploads, just your browser.

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface OutlineEntry {
  id: number
  text: string
  depth: number
}

let nextId = 1

function buildNumberedOutline(entries: OutlineEntry[]): string {
  const counts: number[] = []
  const lines: string[] = []
  for (const entry of entries) {
    if (!entry.text.trim()) continue
    const depth = Math.max(0, Math.min(5, entry.depth))
    while (counts.length <= depth) counts.push(0)
    counts[depth] = (counts[depth] || 0) + 1
    counts.length = depth + 1
    const number = counts.slice(0, depth + 1).join('.')
    const indent = '  '.repeat(depth)
    lines.push(`${indent}${number}. ${entry.text.trim()}`)
  }
  return lines.join('\n')
}

export function OutlineBuilderTool() {
  const settings = useToolSettings('sow-outline-builder-settings-v1', { maxDepth: 5 })
  const [entries, setEntries] = useState<OutlineEntry[]>([{ id: 0, text: '', depth: 0 }])
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  const updateEntry = useCallback((index: number, text: string) => {
    setEntries(prev => prev.map((e, i) => i === index ? { ...e, text } : e))
  }, [])

  const addEntry = useCallback(() => {
    const newEntry = { id: nextId++, text: '', depth: 0 }
    setEntries(prev => {
      const next = [...prev]
      next.splice(activeIndex + 1, 0, newEntry)
      return next
    })
    setActiveIndex(activeIndex + 1)
    requestAnimationFrame(() => inputRefs.current[activeIndex + 1]?.focus())
  }, [activeIndex])

  const removeEntry = useCallback((index: number) => {
    setEntries(prev => {
      if (prev.length <= 1) return prev
      const next = prev.filter((_, i) => i !== index)
      setActiveIndex(Math.max(0, Math.min(index, next.length - 1)))
      return next
    })
  }, [])

  const moveEntry = useCallback((index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= entries.length) return
    setEntries(prev => {
      const next = [...prev]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return next
    })
    setActiveIndex(target)
    requestAnimationFrame(() => inputRefs.current[target]?.focus())
  }, [entries.length])

  const indentEntry = useCallback((index: number, delta: -1 | 1) => {
    setEntries(prev => prev.map((e, i) => {
      if (i !== index) return e
      const depth = Math.max(0, Math.min(settings.maxDepth, e.depth + delta))
      return { ...e, depth }
    }))
  }, [settings.maxDepth])

  const handleKeyDown = useCallback((e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      indentEntry(index, e.shiftKey ? -1 : 1)
    } else if (e.key === 'ArrowUp' && e.altKey) {
      e.preventDefault()
      moveEntry(index, -1)
    } else if (e.key === 'ArrowDown' && e.altKey) {
      e.preventDefault()
      moveEntry(index, 1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      addEntry()
    }
  }, [indentEntry, moveEntry, addEntry])

  const outline = buildNumberedOutline(entries)

  const handleCopy = useCallback(() => {
    if (!outline) {
      toast.error('Add at least one non-empty entry first.')
      return
    }
    copyWithFeedback(outline)
  }, [outline])

  const handleDownload = useCallback(() => {
    if (!outline) {
      toast.error('Add at least one non-empty entry first.')
      return
    }
    const blob = new Blob([outline], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('outline.txt'))
  }, [outline])

  useEffect(() => {
    inputRefs.current[activeIndex]?.focus()
  }, [activeIndex])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="outline-list">Outline entries</Label>
        <div id="outline-list" className="space-y-2">
          {entries.map((entry, index) => (
            <div key={entry.id} className="flex items-center gap-2">
              <Input
                ref={el => { inputRefs.current[index] = el }}
                value={entry.text}
                onChange={e => updateEntry(index, e.target.value)}
                onKeyDown={e => handleKeyDown(e, index)}
                placeholder={`Entry ${index + 1}`}
                aria-label={`Entry ${index + 1}`}
                className="min-h-11 flex-1"
                style={{ marginLeft: `${entry.depth * 1.5}rem` }}
              />
              <Button variant="outline" size="sm" className="min-h-11 px-2" onClick={() => indentEntry(index, -1)} aria-label="Outdent">
                <ArrowUp className="h-4 w-4 -rotate-90" />
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 px-2" onClick={() => indentEntry(index, 1)} aria-label="Indent">
                <ArrowDown className="h-4 w-4 -rotate-90" />
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 px-2" onClick={() => moveEntry(index, -1)} aria-label="Move up" disabled={index === 0}>
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 px-2" onClick={() => moveEntry(index, 1)} aria-label="Move down" disabled={index === entries.length - 1}>
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="min-h-11 px-2" onClick={() => removeEntry(index)} aria-label="Remove entry" disabled={entries.length <= 1}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={addEntry} className="min-h-11">
          <Plus className="h-4 w-4" /> Add entry
        </Button>
      </div>
      {outline && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm whitespace-pre-wrap">{outline}</pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleCopy} className="min-h-11">
              <Copy className="h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              <Download className="h-4 w-4" /> Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
