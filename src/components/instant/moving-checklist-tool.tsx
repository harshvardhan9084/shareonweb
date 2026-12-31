'use client'

// Moving Checklist — builds a week-by-week moving plan from packing to utilities.
// All logic runs in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { moveDate: '', weeks: 4 }

interface PlanItem {
  week: number
  text: string
}

const buildPlan = (weeks: number): PlanItem[] => {
  const plan: PlanItem[] = []
  const total = Math.max(1, Math.min(12, weeks))
  for (let w = total; w >= 1; w--) {
    if (w === total) {
      plan.push({ week: w, text: 'Book movers or reserve a rental truck.' })
      plan.push({ week: w, text: 'Create a master inventory of everything you own.' })
      plan.push({ week: w, text: 'Collect boxes, tape, and packing supplies.' })
    }
    if (w === total - 1 && w > 0) {
      plan.push({ week: w, text: 'Start packing non-essential items like books and off-season clothes.' })
      plan.push({ week: w, text: 'Call utility companies to schedule disconnection at your old place.' })
      plan.push({ week: w, text: 'Set up mail forwarding with the post office.' })
    }
    if (w === total - 2 && w > 0) {
      plan.push({ week: w, text: 'Pack kitchen items and label each box with its room.' })
      plan.push({ week: w, text: 'Update your address with banks, employers, and subscriptions.' })
      plan.push({ week: w, text: 'Arrange utility hookups at your new place.' })
    }
    if (w === total - 3 && w > 0) {
      plan.push({ week: w, text: 'Pack daily-use items except a small essentials bag.' })
      plan.push({ week: w, text: 'Confirm move-in date and time with your landlord or agent.' })
      plan.push({ week: w, text: 'Clean and prepare the new place if possible.' })
    }
    if (w <= Math.max(1, total - 4)) {
      plan.push({ week: w, text: 'Pack your essentials bag: toiletries, charger, and a change of clothes.' })
      plan.push({ week: w, text: 'Do a final walkthrough of your old home.' })
      plan.push({ week: w, text: 'Take photos of the empty old place for your records.' })
    }
  }
  return plan
}

export function MovingChecklistTool() {
  const [settings, set] = useToolSettings('moving-checklist', DEFAULTS)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [copied, setCopied] = useState(false)

  const plan = useMemo(() => buildPlan(settings.weeks), [settings.weeks])

  const toggle = useCallback((id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }))
  }, [])

  const formattedDate = useMemo(() => {
    if (!settings.moveDate) return null
    const d = new Date(settings.moveDate + 'T00:00:00')
    if (isNaN(d.getTime())) return null
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  }, [settings.moveDate])

  const copyPlan = useCallback(async () => {
    const header = `Moving Checklist${formattedDate ? ` — ${formattedDate}` : ''}`
    const lines = plan.map((item, i) => `${item.week ? `Week ${item.week}: ` : ''}${item.text}${checked[`${i}`] ? ' ✓' : ''}`)
    const ok = await copyWithFeedback(header + '\n' + lines.join('\n'))
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [plan, checked, formattedDate])

  const clearAll = useCallback(() => {
    setChecked({})
    toast('Progress cleared.')
  }, [])

  const updateDate = useCallback((v: string) => {
    set({ moveDate: v })
  }, [set])

  const updateWeeks = useCallback((v: string) => {
    const n = parseInt(v, 10)
    if (!isNaN(n) && n >= 1 && n <= 12) set({ weeks: n })
    else toast.error('Weeks must be between 1 and 12.')
  }, [set])

  const todayYMD = useCallback(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your moving plan is built and stored only in this tab on your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="move-date">Move date</Label>
          <Input
            id="move-date"
            type="date"
            min={todayYMD()}
            value={settings.moveDate}
            onChange={(e) => updateDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="weeks">Weeks to prepare</Label>
          <Input
            id="weeks"
            type="number"
            min={1}
            max={12}
            value={settings.weeks}
            onChange={(e) => updateWeeks(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={copyPlan} variant="outline" className="min-h-11">
          {copied ? 'Copied!' : 'Copy plan'}
        </Button>
        <TwoStepClear question="Clear all progress?" onErase={clearAll} />
      </div>

      {formattedDate && (
        <p className="text-sm text-muted-foreground">
          Moving on {formattedDate} — {plan.length} tasks across {settings.weeks} weeks.
        </p>
      )}

      {plan.length > 0 && (
        <div className="rounded-md border border-border">
          {plan.map((item, i) => (
            <label
              key={i}
              className="flex items-start gap-3 border-b border-border p-3 last:border-b-0 hover:bg-muted/50"
            >
              <Checkbox
                checked={!!checked[`${i}`]}
                onCheckedChange={() => toggle(`${i}`)}
                className="mt-1 min-h-11 min-w-11"
                aria-label={item.text}
              />
              <span className={`text-sm leading-relaxed ${checked[`${i}`] ? 'text-muted-foreground line-through' : ''}`}>
                <span className="font-medium">Week {item.week}:</span> {item.text}
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}