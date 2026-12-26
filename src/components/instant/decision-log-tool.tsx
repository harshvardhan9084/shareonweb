'use client'

// Decision Log — record decisions with context, options, and outcomes.
// Everything stays in this tab; entries are saved to local storage.

import { useCallback, useState } from 'react'
import { Check, Download, Pencil, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface DecisionEntry {
  id: string
  title: string
  context: string
  options: string
  outcome: string
  date: string
}

const emptyDraft = { title: '', context: '', options: '', outcome: '', date: '' }

export function DecisionLogTool() {
  const [entries, setEntries] = useState<DecisionEntry[]>([])
  const [draft, setDraft] = useState(emptyDraft)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState(emptyDraft)
  const [settings, setSettings] = useToolSettings('decision-log', { sortNewest: true })

  const saveEntries = useCallback((next: DecisionEntry[]) => {
    setEntries(next)
    localStorage.setItem('sow-decision-log', JSON.stringify(next))
  }, [])

  const loadEntries = useCallback(() => {
    try {
      const raw = localStorage.getItem('sow-decision-log')
      if (raw) {
        const parsed = JSON.parse(raw) as DecisionEntry[]
        if (Array.isArray(parsed)) setEntries(parsed)
      }
    } catch {
      // ignore corrupt storage
    }
  }, [])

  useState(() => {
    loadEntries()
  })

  const addEntry = useCallback(() => {
    if (!draft.title.trim()) {
      toast.error('Give your decision a title.')
      return
    }
    if (!draft.context.trim()) {
      toast.error('Add some context for the decision.')
      return
    }
    const entry: DecisionEntry = {
      id: crypto.randomUUID(),
      title: draft.title.trim(),
      context: draft.context.trim(),
      options: draft.options.trim(),
      outcome: draft.outcome.trim(),
      date: draft.date || new Date().toISOString().slice(0, 10),
    }
    saveEntries([...entries, entry])
    setDraft(emptyDraft)
    toast.success('Decision logged.')
  }, [draft, entries, saveEntries])

  const deleteEntry = useCallback((id: string) => {
    saveEntries(entries.filter(e => e.id !== id))
    toast.success('Entry deleted.')
  }, [entries, saveEntries])

  const startEdit = useCallback((entry: DecisionEntry) => {
    setEditingId(entry.id)
    setEditText({ title: entry.title, context: entry.context, options: entry.options, outcome: entry.outcome, date: entry.date })
  }, [])

  const saveEdit = useCallback(() => {
    if (!editingId) return
    if (!editText.title.trim()) {
      toast.error('Title cannot be empty.')
      return
    }
    saveEntries(entries.map(e => e.id === editingId ? { ...e, ...editText } : e))
    setEditingId(null)
    setEditText(emptyDraft)
    toast.success('Entry updated.')
  }, [editingId, editText, entries, saveEntries])

  const downloadLog = useCallback(() => {
    if (entries.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename('decision-log'))
  }, [entries])

  const sortedEntries = [...entries].sort((a, b) => settings.sortNewest ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date))

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All decisions stay in this tab, saved to your browser's local storage." />
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">New Decision</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="decision-title">Title</Label>
            <Input id="decision-title" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="What did you decide?" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="decision-context">Context</Label>
            <Textarea id="decision-context" value={draft.context} onChange={e => setDraft({ ...draft, context: e.target.value })} placeholder="Why was this decision needed?" className="min-h-20" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="decision-options">Options Considered</Label>
            <Textarea id="decision-options" value={draft.options} onChange={e => setDraft({ ...draft, options: e.target.value })} placeholder="List the alternatives you weighed." className="min-h-20" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="decision-outcome">Outcome</Label>
            <Textarea id="decision-outcome" value={draft.outcome} onChange={e => setDraft({ ...draft, outcome: e.target.value })} placeholder="What happened after the decision?" className="min-h-20" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="decision-date">Date</Label>
            <Input id="decision-date" type="date" value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} className="min-h-11" />
          </div>
          <Button onClick={addEntry} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add Entry
          </Button>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Your Log ({entries.length})</h2>
        <Button variant="outline" size="sm" className="min-h-11" onClick={downloadLog}>
          <Download className="mr-2 h-4 w-4" /> Download JSON
        </Button>
      </div>

      {sortedEntries.length === 0 ? (
        <p className="text-muted-foreground">No decisions logged yet. Add your first one above.</p>
      ) : (
        <div className="space-y-3">
          {sortedEntries.map(entry => (
            <Card key={entry.id}>
              <CardContent className="pt-4">
                {editingId === entry.id ? (
                  <div className="space-y-3">
                    <Input value={editText.title} onChange={e => setEditText({ ...editText, title: e.target.value })} className="min-h-11" />
                    <Textarea value={editText.context} onChange={e => setEditText({ ...editText, context: e.target.value })} className="min-h-16" />
                    <Textarea value={editText.options} onChange={e => setEditText({ ...editText, options: e.target.value })} className="min-h-16" />
                    <Textarea value={editText.outcome} onChange={e => setEditText({ ...editText, outcome: e.target.value })} className="min-h-16" />
                    <Input type="date" value={editText.date} onChange={e => setEditText({ ...editText, date: e.target.value })} className="min-h-11" />
                    <div className="flex gap-2">
                      <Button size="sm" className="min-h-11" onClick={saveEdit}>
                        <Check className="mr-2 h-4 w-4" /> Save
                      </Button>
                      <Button size="sm" variant="outline" className="min-h-11" onClick={() => { setEditingId(null); setEditText(emptyDraft) }}>
                        <X className="mr-2 h-4 w-4" /> Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold">{entry.title}</h3>
                      <Badge variant="secondary">{entry.date}</Badge>
                    </div>
                    {entry.context && <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Context: </span>{entry.context}</p>}
                    {entry.options && <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Options: </span>{entry.options}</p>}
                    {entry.outcome && <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Outcome: </span>{entry.outcome}</p>}
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" variant="outline" className="min-h-11" onClick={() => startEdit(entry)}>
                        <Pencil className="mr-2 h-4 w-4" /> Edit
                      </Button>
                      <Button size="sm" variant="outline" className="min-h-11" onClick={() => deleteEntry(entry.id)}>
                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}