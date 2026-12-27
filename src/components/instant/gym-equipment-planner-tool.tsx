'use client'

// Gym Equipment Planner — builds a session-by-session workout plan from
// selected equipment and a training split, entirely in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { split: '3', bench: true, dumbbells: true, cables: false, machines: false }

type Exercise = { name: string; sets: number; reps: string; rest: string }
type Session = { day: number; focus: string; exercises: Exercise[] }

const EXERCISES: Record<string, { name: string; sets: number; reps: string; rest: string }[]> = {
  bench: [
    { name: 'Barbell Bench Press', sets: 4, reps: '8-10', rest: '90 sec' },
    { name: 'Incline Dumbbell Press', sets: 3, reps: '10-12', rest: '75 sec' },
    { name: 'Push-Ups', sets: 3, reps: '12-15', rest: '60 sec' },
    { name: 'Chest Fly (Dumbbell)', sets: 3, reps: '12', rest: '60 sec' },
  ],
  dumbbells: [
    { name: 'Dumbbell Shoulder Press', sets: 4, reps: '8-10', rest: '90 sec' },
    { name: 'Dumbbell Row', sets: 4, reps: '10-12', rest: '75 sec' },
    { name: 'Dumbbell Curl', sets: 3, reps: '10-12', rest: '60 sec' },
    { name: 'Dumbbell Lunges', sets: 3, reps: '12 per leg', rest: '75 sec' },
    { name: 'Dumbbell Romanian Deadlift', sets: 3, reps: '10', rest: '90 sec' },
    { name: 'Dumbbell Lateral Raise', sets: 3, reps: '12-15', rest: '45 sec' },
  ],
  cables: [
    { name: 'Cable Pulldown', sets: 4, reps: '10-12', rest: '75 sec' },
    { name: 'Cable Row', sets: 4, reps: '10-12', rest: '75 sec' },
    { name: 'Cable Triceps Pushdown', sets: 3, reps: '12', rest: '60 sec' },
    { name: 'Cable Lateral Raise', sets: 3, reps: '12-15', rest: '45 sec' },
    { name: 'Cable Face Pull', sets: 3, reps: '15', rest: '45 sec' },
  ],
  machines: [
    { name: 'Leg Press Machine', sets: 4, reps: '10-12', rest: '90 sec' },
    { name: 'Lat Pulldown Machine', sets: 4, reps: '10-12', rest: '75 sec' },
    { name: 'Seated Row Machine', sets: 3, reps: '10-12', rest: '75 sec' },
    { name: 'Chest Press Machine', sets: 3, reps: '10-12', rest: '75 sec' },
    { name: 'Leg Extension Machine', sets: 3, reps: '12-15', rest: '60 sec' },
    { name: 'Leg Curl Machine', sets: 3, reps: '12-15', rest: '60 sec' },
  ],
}

const FOCUS = ['Chest & Triceps', 'Back & Biceps', 'Legs & Shoulders', 'Full Body', 'Upper Body', 'Lower Body']

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function generatePlan(equipment: string[], split: number): Session[] {
  const focusPool = FOCUS.slice()
  const sessions: Session[] = []
  for (let d = 0; d < split; d++) {
    const focus = pickRandom(focusPool)
    const pool = equipment.flatMap((eq) => EXERCISES[eq])
    const exercises = shuffle(pool).slice(0, 4)
    sessions.push({ day: d + 1, focus, exercises })
  }
  return sessions
}

function planToText(plan: Session[]): string {
  const lines = ['GYM EQUIPMENT PLANNER', '='.repeat(24), '']
  plan.forEach((s) => {
    lines.push(`Day ${s.day} — ${s.focus}`, '-'.repeat(20))
    s.exercises.forEach((e, i) => {
      lines.push(`${i + 1}. ${e.name} — ${e.sets} sets × ${e.reps} (rest ${e.rest})`)
    })
    lines.push('')
  })
  return lines.join('\n')
}

export function GymEquipmentPlannerTool() {
  const [settings, set] = useToolSettings('gym-equipment-planner', DEFAULTS)
  const [plan, setPlan] = useState<Session[] | null>(null)

  const equipment = useMemo(() => {
    const list: string[] = []
    if (settings.bench) list.push('bench')
    if (settings.dumbbells) list.push('dumbbells')
    if (settings.cables) list.push('cables')
    if (settings.machines) list.push('machines')
    return list
  }, [settings])

  const run = useCallback(() => {
    if (equipment.length === 0) {
      toast.error('Select at least one piece of equipment.')
      return
    }
    const split = parseInt(settings.split, 10)
    setPlan(generatePlan(equipment, split))
  }, [equipment, settings.split])

  const download = useCallback(() => {
    if (!plan) return
    const blob = new Blob([planToText(plan)], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'gym-plan.txt')
  }, [plan])

  const copyPlan = useCallback(() => {
    if (!plan) return
    copyWithFeedback(planToText(plan))
  }, [plan])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All planning happens in this tab — your equipment choices and plan never leave this device." />

      <div className="space-y-2">
        <Label className="text-sm font-medium">Available equipment</Label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(['bench', 'dumbbells', 'cables', 'machines'] as const).map((eq) => (
            <label key={eq} className="flex items-center gap-2 rounded-md border p-3 text-sm cursor-pointer min-h-11">
              <Checkbox checked={settings[eq]} onCheckedChange={(v) => set({ [eq]: !!v })} />
              <span className="capitalize">{eq}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="split-select">Training split</Label>
        <Select value={settings.split} onValueChange={(v) => set({ split: v })}>
          <SelectTrigger id="split-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select split" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3">3 days / week</SelectItem>
            <SelectItem value="4">4 days / week</SelectItem>
            <SelectItem value="5">5 days / week</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate plan</Button>

      {plan && plan.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-semibold">Your plan</h3>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => setPlan(generatePlan(equipment, parseInt(settings.split, 10)))}>
                Regenerate
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyPlan}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                Download
              </Button>
            </div>
          </div>
          <div className="space-y-4 rounded-lg border bg-background p-4">
            {plan.map((s) => (
              <div key={s.day} className="space-y-2">
                <p className="text-sm font-semibold">Day {s.day} — {s.focus}</p>
                <ul className="list-disc pl-5 space-y-1">
                  {s.exercises.map((e) => (
                    <li key={e.name} className="text-sm text-muted-foreground">
                      {e.name} — {e.sets} sets × {e.reps} (rest {e.rest})
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      <TwoStepClear
        question="Clear the current plan and reset equipment settings?"
        onErase={() => { setPlan(null); set(DEFAULTS) }}
        confirmLabel="Clear"
        keepLabel="Keep"
      />
    </div>
  )
}