'use client'

// Skincare Dose Scheduler — build a weekly active-ingredient routine and catch
// incompatible pairings instantly. All logic stays on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { X } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const ACTIVES = ['Retinol', 'BHA', 'AHA', 'Niacinamide']
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const DEFAULT_CONFLICTS = ['Retinol + AHA', 'Retinol + BHA', 'BHA + AHA']

const DEFAULTS = {
  conflicts: DEFAULT_CONFLICTS.join('\n'),
}

function normalizePair(a: string, b: string) {
  return [a.trim(), b.trim()].sort().join(' + ')
}

function getConflicts(dayActives: string[], rules: string[]) {
  const normalizedRules = rules.map((r) => r.trim()).filter(Boolean)
  const found: string[] = []
  for (let i = 0; i < dayActives.length; i++) {
    for (let j = i + 1; j < dayActives.length; j++) {
      const pair = normalizePair(dayActives[i], dayActives[j])
      if (normalizedRules.includes(pair)) found.push(pair)
    }
  }
  return found
}

export function SkincareDosageSchedulerTool() {
  const [settings, set] = useToolSettings('skincare-dosage-scheduler', DEFAULTS)
  const [routine, setRoutine] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {}
    DAYS.forEach((d) => (init[d] = []))
    return init
  })
  const [selectedDay, setSelectedDay] = useState(DAYS[0])
  const [selectedActive, setSelectedActive] = useState(ACTIVES[0])
  const [conflictsText, setConflictsText] = useState(settings.conflicts)

  const rules = useMemo(() => conflictsText.split('\n').map((s) => s.trim()).filter(Boolean), [conflictsText])

  const addActive = useCallback(() => {
    if (!selectedDay || !selectedActive) {
      toast.error('Pick a day and an active first.')
      return
    }
    if (routine[selectedDay].includes(selectedActive)) {
      toast.error(`${selectedActive} is already on ${selectedDay}.`)
      return
    }
    setRoutine((prev) => ({ ...prev, [selectedDay]: [...prev[selectedDay], selectedActive] }))
  }, [selectedDay, selectedActive, routine])

  const removeActive = useCallback((day: string, active: string) => {
    setRoutine((prev) => ({ ...prev, [day]: prev[day].filter((a) => a !== active) }))
  }, [])

  const saveConflicts = useCallback(() => {
    set({ conflicts: conflictsText })
    toast.success('Conflict rules saved.')
  }, [conflictsText, set])

  const buildPlanText = useCallback(() => {
    let text = 'Weekly Skincare Routine\n'
    text += '=====================\n'
    DAYS.forEach((day) => {
      text += `${day}: ${routine[day].length ? routine[day].join(', ') : '—'}\n`
      const conflicts = getConflicts(routine[day], rules)
      if (conflicts.length) text += `  ⚠ Conflict: ${conflicts.join(', ')}\n`
    })
    return text
  }, [routine, rules])

  const downloadPlan = useCallback(() => {
    const text = buildPlanText()
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('skincare-routine.txt'))
  }, [buildPlanText])

  const copyPlan = useCallback(() => {
    copyWithFeedback(buildPlanText())
  }, [buildPlanText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your routine and conflict rules never leave this device." />

      <div className="space-y-2">
        <Label htmlFor="day-select">Day</Label>
        <Select value={selectedDay} onValueChange={setSelectedDay}>
          <SelectTrigger id="day-select" className="min-h-11 w-full sm:w-48">
            {selectedDay}
          </SelectTrigger>
        </Select>
        <Label htmlFor="active-select">Active ingredient</Label>
        <Select value={selectedActive} onValueChange={setSelectedActive}>
          <SelectTrigger id="active-select" className="min-h-11 w-full sm:w-48">
            {selectedActive}
          </SelectTrigger>
        </Select>
        <Button onClick={addActive} className="min-h-11 w-full sm:w-auto">Add to {selectedDay}</Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DAYS.map((day) => {
          const conflicts = getConflicts(routine[day], rules)
          return (
            <div key={day} className={`rounded-lg border p-3 ${conflicts.length ? 'border-destructive' : 'border-border'}`}>
              <p className="text-sm font-medium">{day}</p>
              {routine[day].length === 0 ? (
                <p className="mt-1 text-sm text-muted-foreground">Nothing scheduled</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {routine[day].map((active) => (
                    <Badge key={active} variant="secondary" className="gap-1 pr-1">
                      {active}
                      <button
                        type="button"
                        className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-destructive hover:text-white"
                        onClick={() => removeActive(day, active)}
                        aria-label={`Remove ${active} from ${day}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              {conflicts.length > 0 && (
                <p className="mt-2 text-xs font-medium text-destructive">
                  ⚠ {conflicts.join(', ')}
                </p>
              )}
            </div>
          )
        })}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="conflicts">Conflict rules (one pair per line)</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={saveConflicts}>
            Save rules
          </Button>
        </div>
        <Input
          id="conflicts"
          value={conflictsText}
          onChange={(e) => setConflictsText(e.target.value)}
          className="min-h-11"
          placeholder="Retinol + AHA"
        />
        <p className="text-xs text-muted-foreground">Pairs are matched regardless of order. One pair per line.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={copyPlan} className="min-h-11">Copy plan</Button>
        <Button variant="outline" onClick={downloadPlan} className="min-h-11">Download plan</Button>
      </div>
    </div>
  )
}
