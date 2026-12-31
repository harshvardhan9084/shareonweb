'use client'

// Standup Notes — daily standup note scaffolding with yesterday/today/blocks.
// Everything runs in this tab; the draft persists in this browser's local
// storage only, under the key kontivo-standup-notes-v1.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

const STORAGE_KEY = 'kontivo-standup-notes-v1'
const FIELD_CAP = 20000

// Read the draft back: each field must be a string of sane length (anything
// else falls back to empty), and a book that is not an object counts as
// absent.
function loadStored(): { yesterday: string; today: string; blocks: string } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const str = (v: unknown): string => (typeof v === 'string' ? v.slice(0, FIELD_CAP) : '')
    return { yesterday: str(e.yesterday), today: str(e.today), blocks: str(e.blocks) }
  } catch {
    return null
  }
}

export function StandupNotesTool() {
  const [yesterday, setYesterday] = useState('')
  const [today, setToday] = useState('')
  const [blocks, setBlocks] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [, set] = useToolSettings('standup-notes', DEFAULTS)
  // Armed by Clear: the save effect skips one round so the wiped key stays
  // dead instead of being immediately rewritten with an empty draft.
  const skipSaveRef = useRef(false)

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a draft is only restored
  // when the key actually holds one.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setYesterday(stored.yesterday)
        setToday(stored.today)
        setBlocks(stored.blocks)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ yesterday, today, blocks }))
    } catch {
      /* storage full or blocked, the tab still works, it just won't persist */
    }
  }, [yesterday, today, blocks, loaded])

  const buildNote = useCallback(() => {
    const lines: string[] = []
    lines.push('Standup Notes')
    lines.push('---')
    lines.push('Yesterday:')
    lines.push(yesterday.trim() || '—')
    lines.push('')
    lines.push('Today:')
    lines.push(today.trim() || '—')
    lines.push('')
    lines.push('Blocks:')
    lines.push(blocks.trim() || 'None')
    return lines.join('\n')
  }, [yesterday, today, blocks])

  const note = buildNote()

  const handleCopy = useCallback(async () => {
    const ok = await copyWithFeedback(note)
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [note])

  const handleDownload = useCallback(() => {
    const blob = new Blob([note], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'standup-notes.txt')
  }, [note])

  const handleClear = useCallback(() => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked, the state still clears */
    }
    setYesterday('')
    setToday('')
    setBlocks('')
    set({})
    toast.success('Draft cleared.')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your notes are saved only in this browser's local storage and never leave this device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="yesterday">Yesterday</Label>
            <Textarea
              id="yesterday"
              placeholder="What did you finish yesterday?"
              value={yesterday}
              onChange={(e) => setYesterday(e.target.value)}
              className="min-h-24 resize-y"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="today">Today</Label>
            <Textarea
              id="today"
              placeholder="What are you working on today?"
              value={today}
              onChange={(e) => setToday(e.target.value)}
              className="min-h-24 resize-y"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="blocks">Blocks</Label>
            <Textarea
              id="blocks"
              placeholder="Anything blocking your progress?"
              value={blocks}
              onChange={(e) => setBlocks(e.target.value)}
              className="min-h-24 resize-y"
            />
          </div>
        </div>
        <div className="space-y-3">
          <Label>Preview</Label>
          <pre className="whitespace-pre-wrap rounded-md border bg-background p-4 text-sm">{note}</pre>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11">Copy</Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11">Download</Button>
            <TwoStepClear
              question="Clear this draft?"
              onErase={handleClear}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
