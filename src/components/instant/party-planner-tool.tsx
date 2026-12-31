'use client'

// Party Planner — plan guests, budget, food, and tasks for any event.
// All data stays in this tab; no server involved.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  eventName: 'Birthday Party',
  date: '',
  budget: '200',
  guests: 'Alex\nJordan\nSam',
  food: 'Cake\nChips\nSoda',
  tasks: 'Send invites\nBuy decorations\nClean up'
}

export function PartyPlannerTool() {
  const [settings, set] = useToolSettings('party-planner', DEFAULTS)

  const guestList = settings.guests.split('\n').map((s) => s.trim()).filter(Boolean)
  const foodList = settings.food.split('\n').map((s) => s.trim()).filter(Boolean)
  const taskList = settings.tasks.split('\n').map((s) => s.trim()).filter(Boolean)
  const budgetNum = Number(settings.budget) || 0

  const planText = useCallback(() => {
    const lines = [
      `Party Plan: ${settings.eventName || 'Untitled Event'}`,
      `Date: ${settings.date || 'Not set'}`,
      `Budget: $${budgetNum.toFixed(2)}`,
      '',
      `Guests (${guestList.length}):`,
      ...guestList.map((g) => `- ${g}`),
      '',
      `Food & Drinks (${foodList.length}):`,
      ...foodList.map((f) => `- ${f}`),
      '',
      `Tasks (${taskList.length}):`,
      ...taskList.map((t) => `- ${t}`),
      '',
      `Total items: ${guestList.length + foodList.length + taskList.length}`
    ]
    return lines.join('\n')
  }, [settings, budgetNum, guestList, foodList, taskList])

  const handleCopy = useCallback(async () => {
    const ok = await copyWithFeedback(planText())
    if (!ok) toast.error('Could not copy the plan.')
  }, [planText])

  const handleDownload = useCallback(() => {
    const blob = new Blob([planText()], { type: 'text/plain' })
    const name = `${(settings.eventName || 'party').toLowerCase().replace(/\s+/g, '-')}-plan.txt`
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = name
    link.click()
    URL.revokeObjectURL(link.href)
  }, [planText, settings.eventName])

  const validate = useCallback(() => {
    if (!settings.eventName.trim()) {
      toast.error('Give your party a name.')
      return false
    }
    if (guestList.length === 0) {
      toast.error('Add at least one guest.')
      return false
    }
    if (foodList.length === 0) {
      toast.error('Add at least one food item.')
      return false
    }
    return true
  }, [settings.eventName, guestList.length, foodList.length])

  const handlePlan = useCallback(() => {
    if (validate()) {
      handleCopy()
    }
  }, [validate, handleCopy])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything you type stays on this device." />

      <div className="space-y-2">
        <Label htmlFor="event-name">Event name</Label>
        <Input
          id="event-name"
          value={settings.eventName}
          onChange={(e) => set({ eventName: e.target.value })}
          placeholder="Birthday Party"
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={settings.date}
            onChange={(e) => set({ date: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="budget">Budget ($)</Label>
          <Input
            id="budget"
            type="number"
            min="0"
            step="10"
            value={settings.budget}
            onChange={(e) => set({ budget: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <Separator />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="guests">Guests (one per line)</Label>
          <Textarea
            id="guests"
            value={settings.guests}
            onChange={(e) => set({ guests: e.target.value })}
            placeholder="Alex\nJordan\nSam"
            rows={5}
            className="min-h-32"
          />
          <p className="text-xs text-muted-foreground">{guestList.length} guest{guestList.length === 1 ? '' : 's'}</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="food">Food & drinks (one per line)</Label>
          <Textarea
            id="food"
            value={settings.food}
            onChange={(e) => set({ food: e.target.value })}
            placeholder="Cake\nChips\nSoda"
            rows={5}
            className="min-h-32"
          />
          <p className="text-xs text-muted-foreground">{foodList.length} item{foodList.length === 1 ? '' : 's'}</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tasks">Tasks (one per line)</Label>
          <Textarea
            id="tasks"
            value={settings.tasks}
            onChange={(e) => set({ tasks: e.target.value })}
            placeholder="Send invites\nBuy decorations\nClean up"
            rows={5}
            className="min-h-32"
          />
          <p className="text-xs text-muted-foreground">{taskList.length} task{taskList.length === 1 ? '' : 's'}</p>
        </div>
      </div>

      <Separator />

      <div className="rounded-lg border bg-card p-4">
        <h3 className="text-sm font-medium">Plan summary</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {guestList.length} guests, {foodList.length} food items, {taskList.length} tasks
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Budget: ${budgetNum.toFixed(2)}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handlePlan} className="min-h-11">Copy plan</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">Download .txt</Button>
      </div>
    </div>
  )
}
