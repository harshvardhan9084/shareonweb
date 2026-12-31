'use client'

// Stretching Routine Builder — builds a balanced stretching routine from
// selected muscle groups and a target duration, with stick-figure diagrams,
// cues, randomization, and checklist export. Runs entirely on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Shuffle, Download, ListChecks } from 'lucide-react'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

type Stretch = {
  id: string
  name: string
  muscle: string
  hold: number
  reps: number
  cue: string
  diagram: string
}

const STRETCHES: Stretch[] = [
  { id: 'ham-1', name: 'Standing Hamstring Stretch', muscle: 'hamstrings', hold: 30, reps: 2, cue: 'Bend forward from hips, keep back straight, reach toward toes.', diagram: '   o\n  /|\\\n  / \\n /   \\n' },
  { id: 'ham-2', name: 'Seated Hamstring Stretch', muscle: 'hamstrings', hold: 30, reps: 2, cue: 'Sit with one leg extended, lean forward from hips.', diagram: '   o\n  /|\\\n  / \\n_/___\\_\n' },
  { id: 'ham-3', name: 'Lying Hamstring Stretch', muscle: 'hamstrings', hold: 30, reps: 2, cue: 'Lie on back, pull one leg toward chest, keep other flat.', diagram: '  o\n /|\\\n/ | \\n  |\n  |\n' },
  { id: 'hip-1', name: 'Pigeon Pose', muscle: 'hips', hold: 45, reps: 1, cue: 'One leg forward, back leg extended, hips square.', diagram: '   o\n  /|\\\n /  |  \\n/___|___\\\n' },
  { id: 'hip-2', name: 'Butterfly Stretch', muscle: 'hips', hold: 30, reps: 2, cue: 'Sit with soles together, gently press knees down.', diagram: '   o\n  /|\\\n  / \\n /   \\n/_____\\\n' },
  { id: 'hip-3', name: 'Hip Flexor Stretch', muscle: 'hips', hold: 30, reps: 2, cue: 'Kneeling lunge, push hips forward gently.', diagram: '   o\n  /|\\\n /  |  \\n/___|___\\\n' },
  { id: 'back-1', name: 'Cat-Cow Stretch', muscle: 'back', hold: 15, reps: 3, cue: 'On all fours, alternate arching and rounding your back.', diagram: '   o\n  /|\\\n  / \\n /   \\n/_____\\\n' },
  { id: 'back-2', name: 'Child Pose', muscle: 'back', hold: 45, reps: 1, cue: 'Sit back on heels, reach arms forward, rest forehead.', diagram: '   o\n  /|\\\n  / \\n /   \\n/_____\\\n' },
  { id: 'back-3', name: 'Seated Twist', muscle: 'back', hold: 30, reps: 2, cue: 'Sit tall, twist torso, use opposite arm for leverage.', diagram: '   o\n  /|\\\n  / \\n /   \\n/_____\\\n' },
  { id: 'sho-1', name: 'Cross-Body Shoulder Stretch', muscle: 'shoulders', hold: 30, reps: 2, cue: 'Pull one arm across chest with opposite hand.', diagram: '   o\n  /|\\\n  / \\n /   \\n/_____\\\n' },
  { id: 'sho-2', name: 'Doorway Chest Stretch', muscle: 'shoulders', hold: 30, reps: 2, cue: 'Place forearm on doorframe, gently turn away.', diagram: '   o\n  /|\\\n  / \\n /   \\n/_____\\\n' },
  { id: 'sho-3', name: 'Shoulder Rolls', muscle: 'shoulders', hold: 10, reps: 5, cue: 'Roll shoulders backward in slow circles.', diagram: '   o\n  /|\\\n  / \\n /   \\n/_____\\\n' },
]

const DEFAULTS = { duration: '5', randomize: false }

const DURATIONS = [
  { value: '3', label: '3 minutes' },
  { value: '5', label: '5 minutes' },
  { value: '10', label: '10 minutes' },
  { value: '15', label: '15 minutes' },
]

export function StretchingRoutineBuilderTool() {
  const [muscles, setMuscles] = useState<string[]>(['hamstrings', 'back'])
  const [routine, setRoutine] = useState<Stretch[]>([])
  const [settings, set] = useToolSettings('stretching-routine-builder', DEFAULTS)

  const toggleMuscle = useCallback((m: string) => {
    setMuscles((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    )
  }, [])

  const buildRoutine = useCallback(() => {
    if (muscles.length === 0) {
      toast.error('Select at least one muscle group.')
      return
    }
    let pool = STRETCHES.filter((s) => muscles.includes(s.muscle))
    if (settings.randomize) {
      pool = [...pool].sort(() => Math.random() - 0.5)
    }
    const target = Number(settings.duration)
    const selected: Stretch[] = []
    let total = 0
    for (const s of pool) {
      if (total + s.hold * s.reps > target * 60 && selected.length > 0) break
      selected.push(s)
      total += s.hold * s.reps
    }
    if (selected.length === 0) {
      toast.error('Duration too short for the selected muscles.')
      return
    }
    setRoutine(selected)
    toast.success(`Routine built with ${selected.length} stretches.`)
  }, [muscles, settings.duration, settings.randomize])

  const exportChecklist = useCallback(() => {
    if (routine.length === 0) {
      toast.error('Build a routine first.')
      return
    }
    const lines = routine.map(
      (s, i) =>
        `${i + 1}. ${s.name} — ${s.hold}s × ${s.reps} reps`
    )
    const text = `Stretching Routine\n${lines.join('\n')}`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('stretching-routine.txt'))
  }, [routine])

  const totalTime = useMemo(
    () => routine.reduce((acc, s) => acc + s.hold * s.reps, 0),
    [routine]
  )

  const muscleOptions = [
    { value: 'hamstrings', label: 'Hamstrings' },
    { value: 'hips', label: 'Hips' },
    { value: 'back', label: 'Back' },
    { value: 'shoulders', label: 'Shoulders' },
  ]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label>Muscle Groups</Label>
        <div className="flex flex-wrap gap-2">
          {muscleOptions.map((m) => (
            <Button
              key={m.value}
              type="button"
              variant={muscles.includes(m.value) ? 'default' : 'outline'}
              className="min-h-11"
              onClick={() => toggleMuscle(m.value)}
            >
              {m.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="duration-select">Duration</Label>
        <Select
          value={settings.duration}
          onValueChange={(v) => set({ duration: v })}
        >
          <SelectTrigger id="duration-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Duration" />
          </SelectTrigger>
          <SelectContent>
            {DURATIONS.map((d) => (
              <SelectItem key={d.value} value={d.value}>
                {d.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between rounded-md border p-3">
        <div className="space-y-1">
          <Label htmlFor="randomize-switch">Randomize</Label>
          <p className="text-sm text-muted-foreground">
            Shuffle the order and selection for variety.
          </p>
        </div>
        <Switch
          id="randomize-switch"
          checked={settings.randomize}
          onCheckedChange={(v) => set({ randomize: v })}
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={buildRoutine} className="min-h-11 flex-1">
          <ListChecks className="mr-2 h-4 w-4" />
          Build Routine
        </Button>
        <TwoStepClear
          question="Clear the current routine?"
          onErase={() => {
            setRoutine([])
            setMuscles(['hamstrings', 'back'])
          }}
        />
      </div>

      {routine.length > 0 && (
        <div className="space-y-4">
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Your Routine</h3>
              <p className="text-sm text-muted-foreground">
                {routine.length} stretches · {Math.ceil(totalTime / 60)} minutes
              </p>
            </div>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={exportChecklist}
            >
              <Download className="mr-2 h-4 w-4" />
              Export Checklist
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {routine.map((s) => (
              <Card key={s.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <h4 className="font-medium">{s.name}</h4>
                      <Badge variant="secondary" className="mr-1">
                        {s.muscle}
                      </Badge>
                      <Badge variant="outline">
                        {s.hold}s × {s.reps} reps
                      </Badge>
                    </div>
                    <div className="font-mono text-xs text-muted-foreground whitespace-pre">
                      {s.diagram}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{s.cue}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <Button variant="ghost" className="min-h-11 w-full" onClick={buildRoutine}>
            <Shuffle className="mr-2 h-4 w-4" />
            Randomize Again
          </Button>
        </div>
      )}
    </div>
  )
}