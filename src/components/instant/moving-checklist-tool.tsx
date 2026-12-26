'use client'

// Moving Checklist — Generates a week-by-week moving plan based on a target
// date and pace. All logic runs locally in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, House, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const TASKS: Record<string, string[]> = {
  week1: [
    'Create a master moving folder (physical or digital).',
    'Declutter: sort rooms into keep / donate / toss piles.',
    'Get quotes from 2–3 moving companies (if using movers).',
    'Begin using up pantry items and freezer food.',
    'Measure furniture and doorways in the new place.',
  ],
  week2: [
    'Start packing non-essentials: off-season clothes, books, decor.',
    'Label every box with room and contents.',
    'Collect boxes, tape, bubble wrap, and markers.',
    'Notify landlord / realtor of your move date.',
    'Book a moving van or confirm your movers.',
  ],
  week3: [
    'Pack kitchen items you won’t need before the move.',
    'Forward mail with the postal service.',
    'Schedule utility shut-off at old home and start at new home.',
    'Change address with bank, insurance, and subscriptions.',
    'Pack a first-night box: toiletries, meds, chargers, bedding.',
  ],
  week4: [
    'Pack the rest of the kitchen and bathroom.',
    'Defrost the refrigerator 24 hours before moving day.',
    'Clean the old place room by room.',
    'Confirm movers and parking arrangements for moving day.',
    'Pack valuables and important documents yourself.',
  ],
  final: [
    'Do a final walkthrough of the old home.',
    'Take photos of empty rooms for your deposit.',
    'Turn off lights, lock windows, and hand over keys.',
    'At the new place: check for damage and note it.',
    'Unpack essentials first, then take it room by room.',
  ],
}

export function MovingChecklistTool() {
  const [date, setDate] = useState('')
  const [pace, setPace] = useState('normal')
  const settings = useToolSettings('moving-checklist-settings-v1', { pace: 'normal' })

  const weekCount = useMemo(() => (pace === 'relaxed' ? 6 : pace === 'quick' ? 2 : 4), [pace])

  const plan = useMemo(() => {
    if (!date) return ''
    const moveDate = new Date(date + 'T00:00:00')
    if (isNaN(moveDate.getTime())) return ''

    const lines: string[] = [`Moving plan for ${moveDate.toLocaleDateString()}`, '']
    for (let i = weekCount; i >= 1; i--) {
      const weekStart = new Date(moveDate)
      weekStart.setDate(weekStart.getDate() - i * 7)
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 6)
      const label = i === 1 ? 'Final week' : `Week ${i}`
      lines.push(`${label} (${weekStart.toLocaleDateString()} – ${weekEnd.toLocaleDateString()})`)
      const tasks = i === 1 ? TASKS.final : TASKS[`week${Math.min(i, 4)}` as keyof typeof TASKS]
      tasks.forEach((t) => lines.push(`  ☐ ${t}`))
      lines.push('')
    }
    return lines.join('\n')
  }, [date, weekCount])

  const run = useCallback(() => {
    if (!date) {
      toast.error('Pick your moving date first.')
      return
    }
    const d = new Date(date + 'T00:00:00')
    if (isNaN(d.getTime())) {
      toast.error('That date looks invalid.')
      return
    }
    settings.pace = pace
    toast.success('Plan ready — copy or download it.')
  }, [date, pace, settings])

  const download = useCallback(() => {
    if (!plan) {
      toast.error('Build the plan first.')
      return
    }
    const filename = safeFilename(`moving-plan-${date}`) + '.txt'
    downloadBlob(new Blob([plan], { type: 'text/plain' }), filename)
  }, [plan, date])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="move-date">Moving date</Label>
          <Input
            id="move-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pace">Pace</Label>
          <Select value={pace} onValueChange={(v) => { setPace(v); settings.pace = v }}>
            <SelectTrigger id="pace" className="min-h-11">
              <SelectValue placeholder="Select pace" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="quick">Quick (2 weeks)</SelectItem>
              <SelectItem value="normal">Normal (4 weeks)</SelectItem>
              <SelectItem value="relaxed">Relaxed (6 weeks)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          <House className="mr-2 h-4 w-4" /> Build plan
        </Button>
        <Button variant="outline" onClick={() => { setDate(''); setPace('normal'); settings.pace = 'normal' }} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Reset
        </Button>
      </div>
      {plan && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4">
            <pre className="whitespace-pre-wrap text-sm leading-relaxed">{plan}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => copyWithFeedback(plan)} className="min-h-11">
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" onClick={download} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
