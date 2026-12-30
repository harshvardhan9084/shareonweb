'use client'

// Decision Log — a client-side tool for recording decisions with context,
// options, and outcomes. Everything stays in the browser's local storage.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Download } from 'lucide-react'

const DEFAULTS = {
  title: '',
  context: '',
  options: '',
  outcome: '',
}

interface Decision {
  id: string
  title: string
  context: string
  options: string
  outcome: string
  date: string
}

function initialDecisions(): Decision[] {
  const sample: Decision = {
    id: 'sample-1',
    title: 'Launch marketing campaign',
    context: 'We needed to decide when to start promoting the new product.',
    options: 'Q1, Q2, Q3',
    outcome: 'Chose Q1 to align with the trade show.',
    date: new Date().toISOString(),
  }
  return [sample]
}

export function DecisionLogTool() {
  const [decisions, setDecisions] = useState<Decision[]>(initialDecisions)

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem('decision-log-entries')
        if (raw) setDecisions(JSON.parse(raw) as Decision[])
      } catch {
        /* a blocked store keeps the sample entry, never an error */
      }
    }, 0)
    return () => clearTimeout(t)
  }, [])

  const [settings, set] = useToolSettings('decision-log', DEFAULTS)

  const persist = useCallback((next: Decision[]) => {
    setDecisions(next)
    localStorage.setItem('decision-log-entries', JSON.stringify(next))
  }, [])

  const addDecision = useCallback(() => {
    const title = settings.title.trim()
    const context = settings.context.trim()
    const options = settings.options.trim()
    const outcome = settings.outcome.trim()

    if (!title || !context || !options || !outcome) {
      toast.error('Fill in all fields before adding a decision.')
      return
    }

    const entry: Decision = {
      id: crypto.randomUUID(),
      title,
      context,
      options,
      outcome,
      date: new Date().toISOString(),
    }

    persist([entry, ...decisions])
    set({ title: '', context: '', options: '', outcome: '' })
    toast.success('Decision added to your log.')
  }, [settings, decisions, persist, set])

  const downloadLog = useCallback(() => {
    if (decisions.length === 0) {
      toast.error('Your log is empty — nothing to download.')
      return
    }
    const blob = new Blob([JSON.stringify(decisions, null, 2)], { type: 'application/json' })
    downloadBlob(blob, 'decision-log.json')
  }, [decisions])

  const clearAll = useCallback(() => {
    persist([])
    toast.success('Log cleared.')
  }, [persist])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your log is stored only in this browser tab and never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="decision-title">Decision title</Label>
          <Input
            id="decision-title"
            value={settings.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="e.g. Choose a project name"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="decision-context">Context</Label>
          <Textarea
            id="decision-context"
            value={settings.context}
            onChange={(e) => set({ context: e.target.value })}
            placeholder="What led to this decision?"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="decision-options">Options considered</Label>
          <Textarea
            id="decision-options"
            value={settings.options}
            onChange={(e) => set({ options: e.target.value })}
            placeholder="e.g. Option A, Option B, Option C"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="decision-outcome">Outcome</Label>
          <Textarea
            id="decision-outcome"
            value={settings.outcome}
            onChange={(e) => set({ outcome: e.target.value })}
            placeholder="What did you choose and why?"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={addDecision} className="min-h-11">Add Decision</Button>
        <Button variant="outline" onClick={downloadLog} className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download Log
        </Button>
        <TwoStepClear
          question="Are you sure you want to clear your entire decision log?"
          onErase={clearAll}
          confirmLabel="Confirm clear"
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">Your log ({decisions.length})</h2>
        {decisions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No decisions logged yet. Add one above.</p>
        ) : (
          decisions.map((d) => (
            <article key={d.id} className="rounded-lg border bg-background p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium">{d.title}</h3>
                <time className="shrink-0 text-xs text-muted-foreground" dateTime={d.date}>
                  {new Date(d.date).toLocaleDateString()}
                </time>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{d.context}</p>
              <p className="mt-2 text-sm"><span className="font-medium">Options:</span> {d.options}</p>
              <p className="mt-1 text-sm"><span className="font-medium">Outcome:</span> {d.outcome}</p>
            </article>
          ))
        )}
      </div>
    </div>
  )
}