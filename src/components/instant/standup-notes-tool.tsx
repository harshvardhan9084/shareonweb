'use client'

// Standup Notes — daily standup note scaffolding with yesterday/today/blocks.
// Everything runs in this tab; drafts persist in local storage only.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

export function StandupNotesTool() {
  const [yesterday, setYesterday] = useState('')
  const [today, setToday] = useState('')
  const [blocks, setBlocks] = useState('')
  const [, set] = useToolSettings('standup-notes', DEFAULTS)

  useEffect(() => {
    // The restore runs inside a task callback (not synchronously in the effect
    // body), so the empty draft paints first and the saved draft lands a tick
    // later — the same pattern useDraft uses.
    const t = setTimeout(() => {
      const saved = localStorage.getItem('standup-notes-draft')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          if (parsed.yesterday) setYesterday(parsed.yesterday)
          if (parsed.today) setToday(parsed.today)
          if (parsed.blocks) setBlocks(parsed.blocks)
        } catch {
          // ignore malformed draft
        }
      }
    }, 0)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      localStorage.setItem('standup-notes-draft', JSON.stringify({ yesterday, today, blocks }))
    }, 300)
    return () => clearTimeout(t)
  }, [yesterday, today, blocks])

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
    setYesterday('')
    setToday('')
    setBlocks('')
    localStorage.removeItem('standup-notes-draft')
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
