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

const STORAGE_KEY = 'kontivo-decision-log-v1'

/** Read the key back, the house way: validate every field, drop entries
 *  with no title text or an unparseable date; clamp the text fields to
 *  sane lengths. An entry kept is an entry the tool can render whole.
 *  Anything structurally off returns null and the sample log stays up.
 *  An empty list is a real cleared book and comes back as one. */
function loadStored(): Decision[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const list: unknown[] = parsed
    const decisions: Decision[] = []
    for (const e of list) {
      if (typeof e !== 'object' || e === null || Array.isArray(e)) continue
      const r = e as Record<string, unknown>
      const title = typeof r.title === 'string' ? r.title.slice(0, 120) : ''
      const date = typeof r.date === 'string' && !Number.isNaN(new Date(r.date).getTime()) ? r.date : ''
      if (title === '' || date === '') continue
      decisions.push({
        id: typeof r.id === 'string' && r.id !== '' ? r.id.slice(0, 64) : crypto.randomUUID(),
        title,
        context: typeof r.context === 'string' ? r.context.slice(0, 2000) : '',
        options: typeof r.options === 'string' ? r.options.slice(0, 2000) : '',
        outcome: typeof r.outcome === 'string' ? r.outcome.slice(0, 2000) : '',
        date,
      })
    }
    return decisions
  } catch {
    return null
  }
}

export function DecisionLogTool() {
  // Sample entry on both server and client for the first render; the stored
  // log replaces it after mount when the key holds one — stored wins when
  // present, and a cleared book (an empty list) stays cleared.
  const [decisions, setDecisions] = useState<Decision[]>(initialDecisions)
  const [loaded, setLoaded] = useState(false)

  const [settings, set] = useToolSettings('decision-log', DEFAULTS)

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setDecisions(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!loaded) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [decisions, loaded])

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

    setDecisions([entry, ...decisions])
    set({ title: '', context: '', options: '', outcome: '' })
    toast.success('Decision added to your log.')
  }, [settings, decisions, set])

  const downloadLog = useCallback(() => {
    if (decisions.length === 0) {
      toast.error('Your log is empty — nothing to download.')
      return
    }
    const blob = new Blob([JSON.stringify(decisions, null, 2)], { type: 'application/json' })
    downloadBlob(blob, 'decision-log.json')
  }, [decisions])

  const clearAll = useCallback(() => {
    // The empty book is written back (not removed) so a cleared log stays
    // cleared on reload instead of the sample entry resurfacing.
    setDecisions([])
    toast.success('Log cleared.')
  }, [])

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