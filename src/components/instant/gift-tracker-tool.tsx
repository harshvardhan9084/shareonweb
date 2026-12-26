'use client'

// Gift Tracker — plan gifts per person with budget, ideas, and bought marks.
// All data lives in your browser's local storage; nothing leaves this device.

import { useCallback, useState } from 'react'
import { Check, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Person {
  id: string
  name: string
  budget: number
  ideas: { id: string; text: string; bought: boolean }[]
}

interface Settings {
  people: Person[]
}

export function GiftTrackerTool() {
  const [settings, setSettings] = useToolSettings<Settings>('sow-gift-tracker-settings-v1', { people: [] })
  const [newName, setNewName] = useState('')
  const [newBudget, setNewBudget] = useState('')
  const [ideaText, setIdeaText] = useState<Record<string, string>>({})

  const addPerson = useCallback(() => {
    const name = newName.trim()
    if (!name) {
      toast.error('Enter a name first.')
      return
    }
    const budget = Math.max(0, parseFloat(newBudget) || 0)
    const person: Person = {
      id: crypto.randomUUID(),
      name,
      budget,
      ideas: [],
    }
    setSettings({ people: [...settings.people, person] })
    setNewName('')
    setNewBudget('')
  }, [newName, newBudget, settings.people, setSettings])

  const removePerson = useCallback((id: string) => {
    setSettings({ people: settings.people.filter((p) => p.id !== id) })
  }, [settings.people, setSettings])

  const addIdea = useCallback((personId: string) => {
    const text = (ideaText[personId] || '').trim()
    if (!text) {
      toast.error('Write a gift idea first.')
      return
    }
    setSettings({
      people: settings.people.map((p) =>
        p.id === personId
          ? { ...p, ideas: [...p.ideas, { id: crypto.randomUUID(), text, bought: false }] }
          : p,
      ),
    })
    setIdeaText((prev) => ({ ...prev, [personId]: '' }))
  }, [ideaText, settings.people, setSettings])

  const toggleBought = useCallback((personId: string, ideaId: string) => {
    setSettings({
      people: settings.people.map((p) =>
        p.id === personId
          ? {
              ...p,
              ideas: p.ideas.map((i) =>
                i.id === ideaId ? { ...i, bought: !i.bought } : i,
              ),
            }
          : p,
      ),
    })
  }, [settings.people, setSettings])

  const removeIdea = useCallback((personId: string, ideaId: string) => {
    setSettings({
      people: settings.people.map((p) =>
        p.id === personId
          ? { ...p, ideas: p.ideas.filter((i) => i.id !== ideaId) }
          : p,
      ),
    })
  }, [settings.people, setSettings])

  const totalBudget = settings.people.reduce((sum, p) => sum + p.budget, 0)

  const downloadList = useCallback(() => {
    if (settings.people.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const lines = settings.people.map((p) => {
      const bought = p.ideas.filter((i) => i.bought).length
      return `${p.name} | Budget: $${p.budget.toFixed(2)} | Ideas: ${p.ideas.length} (${bought} bought)\n${p.ideas.map((i) => `  ${i.bought ? '[x]' : '[ ]'} ${i.text}`).join('\n')}`
    })
    const content = `Gift Tracker\n${'='.repeat(40)}\nTotal Budget: $${totalBudget.toFixed(2)}\n\n${lines.join('\n\n')}`
    const blob = new Blob([content], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('gift-tracker.txt'))
  }, [settings.people, totalBudget])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your list is stored only in your browser." />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-2">
          <Label htmlFor="person-name">Person’s name</Label>
          <Input id="person-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Mom" className="min-h-11" />
        </div>
        <div className="w-full space-y-2 sm:w-32">
          <Label htmlFor="person-budget">Budget ($)</Label>
          <Input id="person-budget" type="number" min="0" step="0.01" value={newBudget} onChange={(e) => setNewBudget(e.target.value)} placeholder="0" className="min-h-11" />
        </div>
        <Button onClick={addPerson} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add Person
        </Button>
      </div>

      {settings.people.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">Total budget: ${totalBudget.toFixed(2)}</Badge>
          <Badge variant="secondary">Total ideas: {settings.people.reduce((s, p) => s + p.ideas.length, 0)}</Badge>
        </div>
      )}

      {settings.people.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No people yet. Add someone above to start planning.
          </CardContent>
        </Card>
      ) : (
        settings.people.map((person) => (
          <Card key={person.id}>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{person.name}</h3>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">Budget: ${person.budget.toFixed(2)}</Badge>
                  <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => removePerson(person.id)} aria-label={`Remove ${person.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <Separator />
              <div className="space-y-2">
                {person.ideas.map((idea) => (
                  <div key={idea.id} className="flex items-center gap-2">
                    <Button
                      variant={idea.bought ? 'default' : 'outline'}
                      size="sm"
                      className="min-h-11 min-w-11"
                      onClick={() => toggleBought(person.id, idea.id)}
                      aria-label={idea.bought ? 'Mark as not bought' : 'Mark as bought'}
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                    <span className={`flex-1 text-sm ${idea.bought ? 'text-muted-foreground line-through' : ''}`}>{idea.text}</span>
                    <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => removeIdea(person.id, idea.id)} aria-label="Remove idea">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Gift idea…"
                  value={ideaText[person.id] || ''}
                  onChange={(e) => setIdeaText((prev) => ({ ...prev, [person.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addIdea(person.id)
                    }
                  }}
                  className="min-h-11 flex-1"
                  aria-label="Gift idea"
                />
                <Button onClick={() => addIdea(person.id)} className="min-h-11" variant="secondary">
                  <Plus className="mr-2 h-4 w-4" /> Add
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}

      {settings.people.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={downloadList} className="min-h-11 flex-1">
            <Download className="mr-2 h-4 w-4" /> Download List
          </Button>
        </div>
      )}
    </div>
  )
}