'use client'

// Retrospective Notes — keep/change/try retro board with live summary,
// copy, and download. All processing happens in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  keep: ['Ship the MVP', 'Daily standups'],
  change: ['Long meetings', 'Manual QA'],
  try: ['Pair programming', 'Automated tests'],
}

export function RetroNotesTool() {
  const [settings, set] = useToolSettings('retro-notes', DEFAULTS)

  const updateItem = useCallback(
    (list: 'keep' | 'change' | 'try', index: number, value: string) => {
      const next = [...settings[list]]
      next[index] = value
      set({ [list]: next })
    },
    [settings, set]
  )

  const addItem = useCallback(
    (list: 'keep' | 'change' | 'try') => {
      set({ [list]: [...settings[list], ''] })
    },
    [settings, set]
  )

  const removeItem = useCallback(
    (list: 'keep' | 'change' | 'try', index: number) => {
      const next = settings[list].filter((_, i) => i !== index)
      set({ [list]: next })
    },
    [settings, set]
  )

  const buildSummary = useCallback(() => {
    const sections = [
      { title: 'Keep', items: settings.keep },
      { title: 'Change', items: settings.change },
      { title: 'Try', items: settings.try },
    ]

    return sections
      .map(({ title, items }) => {
        const clean = items.map((i) => i.trim()).filter(Boolean)
        if (clean.length === 0) return ''
        return `${title}:\n${clean.map((i) => `- ${i}`).join('\n')}`
      })
      .filter(Boolean)
      .join('\n\n')
  }, [settings])

  const summary = buildSummary()

  const handleCopy = useCallback(async () => {
    if (!summary) {
      toast.error('Add at least one item first.')
      return
    }
    await copyWithFeedback(summary)
  }, [summary])

  const handleDownload = useCallback(() => {
    if (!summary) {
      toast.error('Add at least one item first.')
      return
    }
    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'retrospective-notes.txt')
  }, [summary])

  const renderList = (label: string, key: 'keep' | 'change' | 'try', accent: string) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className={`text-sm font-semibold ${accent}`}>{label}</h3>
        <Button variant="ghost" size="sm" className="min-h-11" onClick={() => addItem(key)}>
          + Add
        </Button>
      </div>
      {settings[key].map((item, i) => (
        <div key={i} className="flex gap-2">
          <Input
            value={item}
            onChange={(e) => updateItem(key, i, e.target.value)}
            placeholder={`${label} item...`}
            aria-label={`${label} item ${i + 1}`}
            className="min-h-11 flex-1"
          />
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 shrink-0"
            onClick={() => removeItem(key, i)}
            aria-label={`Remove ${label} item ${i + 1}`}
          >
            ✕
          </Button>
        </div>
      ))}
    </div>
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-6 md:grid-cols-3">
        {renderList('Keep', 'keep', 'text-green-600')}
        {renderList('Change', 'change', 'text-amber-600')}
        {renderList('Try', 'try', 'text-blue-600')}
      </div>

      <TwoStepClear
        question="Erase all retro notes?"
        onErase={() => set({ keep: [], change: [], try: [] })}
      />

      <div className="space-y-3">
        <Label>Summary Preview</Label>
        <div className="min-h-32 rounded-md border bg-muted/50 p-4 font-mono text-sm whitespace-pre-wrap">
          {summary || 'Add items to see your summary here.'}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleCopy} className="min-h-11">Copy Summary</Button>
          <Button variant="outline" onClick={handleDownload} className="min-h-11">Download .txt</Button>
        </div>
      </div>
    </div>
  )
}
