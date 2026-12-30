'use client'

// Gift Tracker — plan gifts per person with budget, ideas, and bought marks.
// All data stays on this device; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Check, Trash2, Download, Gift } from 'lucide-react'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Person {
  id: string
  name: string
  budget: number
  ideas: { id: string; text: string; bought: boolean }[]
}

const DEFAULTS = { people: [] as Person[] }

export function GiftTrackerTool() {
  const [settings, set] = useToolSettings('gift-tracker', DEFAULTS)
  const [name, setName] = useState('')
  const [budget, setBudget] = useState('')
  const [ideaText, setIdeaText] = useState<Record<string, string>>({})

  const people = useMemo(() => settings.people || [], [settings.people])

  const addPerson = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a name first.')
      return
    }
    const person: Person = {
      id: crypto.randomUUID(),
      name: trimmed,
      budget: parseFloat(budget) || 0,
      ideas: [],
    }
    set({ people: [...people, person] })
    setName('')
    setBudget('')
    toast.success(`${trimmed} added.`)
  }, [name, budget, people, set])

  const addIdea = useCallback((personId: string) => {
    const text = (ideaText[personId] || '').trim()
    if (!text) {
      toast.error('Type a gift idea first.')
      return
    }
    set({
      people: people.map((p) =>
        p.id === personId
          ? { ...p, ideas: [...p.ideas, { id: crypto.randomUUID(), text, bought: false }] }
          : p
      ),
    })
    setIdeaText((prev) => ({ ...prev, [personId]: '' }))
  }, [ideaText, people, set])

  const toggleBought = useCallback((personId: string, ideaId: string) => {
    set({
      people: people.map((p) =>
        p.id === personId
          ? {
              ...p,
              ideas: p.ideas.map((i) =>
                i.id === ideaId ? { ...i, bought: !i.bought } : i
              ),
            }
          : p
      ),
    })
  }, [people, set])

  const removeIdea = useCallback((personId: string, ideaId: string) => {
    set({
      people: people.map((p) =>
        p.id === personId
          ? { ...p, ideas: p.ideas.filter((i) => i.id !== ideaId) }
          : p
      ),
    })
  }, [people, set])

  const removePerson = useCallback((personId: string) => {
    set({ people: people.filter((p) => p.id !== personId) })
  }, [people, set])

  const totals = useMemo(() => {
    let spent = 0
    let budgetTotal = 0
    people.forEach((p) => {
      budgetTotal += p.budget
      p.ideas.forEach((i) => {
        if (i.bought) spent += p.budget
      })
    })
    return { spent, budgetTotal }
  }, [people])

  const download = useCallback(() => {
    if (!people.length) {
      toast.error('Add someone first.')
      return
    }
    const lines = people.map((p) => {
      const ideaLines = p.ideas.length
        ? p.ideas.map((i) => `  ${i.bought ? '[x]' : '[ ]'} ${i.text}`).join('\n')
        : '  (no ideas yet)'
      return `${p.name} — Budget: $${p.budget.toFixed(2)}\n${ideaLines}`
    })
    const text = `Gift List\n${'='.repeat(40)}\n\n${lines.join('\n\n')}\n\n${'='.repeat(40)}\nTotal budget: $${totals.budgetTotal.toFixed(2)}\nSpent (bought): $${totals.spent.toFixed(2)}`
    downloadBlob(new Blob([text], { type: 'text/plain' }), 'gift-list.txt')
    toast.success('List downloaded.')
  }, [people, totals])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All gift data stays in this browser tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="person-name">Person&apos;s name</Label>
        <Input
          id="person-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Mom"
          className="min-h-11"
        />
        <Label htmlFor="person-budget">Budget (optional)</Label>
        <Input
          id="person-budget"
          type="number"
          min="0"
          step="0.01"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          placeholder="0.00"
          className="min-h-11"
        />
        <Button onClick={addPerson} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add person
        </Button>
      </div>

      {people.length > 0 && (
        <>
          <div className="rounded-lg border p-4 text-sm">
            <p className="font-medium">Overview</p>
            <p className="text-muted-foreground">
              Total budget: ${totals.budgetTotal.toFixed(2)} — Spent (bought): ${totals.spent.toFixed(2)}
            </p>
          </div>

          <div className="space-y-4">
            {people.map((p) => (
              <div key={p.id} className="rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{p.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Budget: ${p.budget.toFixed(2)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11"
                    onClick={() => removePerson(p.id)}
                    aria-label={`Remove ${p.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="mt-3 space-y-2">
                  {p.ideas.map((idea) => (
                    <div key={idea.id} className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className={`min-h-11 min-w-11 ${idea.bought ? 'bg-primary text-primary-foreground' : ''}`}
                        onClick={() => toggleBought(p.id, idea.id)}
                        aria-label={idea.bought ? 'Mark as not bought' : 'Mark as bought'}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <span className={`flex-1 text-sm ${idea.bought ? 'line-through text-muted-foreground' : ''}`}>
                        {idea.text}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        onClick={() => removeIdea(p.id, idea.id)}
                        aria-label="Remove idea"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex gap-2">
                  <Input
                    value={ideaText[p.id] || ''}
                    onChange={(e) => setIdeaText((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    placeholder="Gift idea…"
                    className="min-h-11"
                    aria-label={`Gift idea for ${p.name}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') addIdea(p.id)
                    }}
                  />
                  <Button onClick={() => addIdea(p.id)} className="min-h-11">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={download} variant="outline" className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Download list
            </Button>
            <TwoStepClear
              question="Clear all people and gift ideas?"
              onErase={() => set({ people: [] })}
              trigger={<Button variant="outline" className="min-h-11">Clear all</Button>}
            />
          </div>
        </>
      )}

      {people.length === 0 && (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <Gift className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-muted-foreground">Add someone above to start planning gifts.</p>
        </div>
      )}
    </div>
  )
}