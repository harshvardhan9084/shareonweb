'use client'

// Menu Rotator — rotate your weekly dinner menus across weeks so you never
// eat the same thing twice in a row until you run out of meals. All logic
// runs in this tab; your meals never leave your device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { weeks: '4' }

export function MenuRotatorTool() {
  const [meals, setMeals] = useState('')
  const [plan, setPlan] = useState('')
  const [settings, set] = useToolSettings('menu-rotator', DEFAULTS)

  const run = useCallback(() => {
    const list = meals.split('\n').map((s) => s.trim()).filter(Boolean)
    if (list.length === 0) {
      toast.error('Add at least one meal first.')
      setPlan('')
      return
    }
    const weeks = Math.max(1, Math.min(52, parseInt(settings.weeks, 10) || 4))
    const lines: string[] = []
    for (let w = 0; w < weeks; w++) {
      lines.push(`Week ${w + 1}:`)
      const start = (w * 7) % list.length
      for (let d = 0; d < 7; d++) {
        const meal = list[(start + d) % list.length]
        lines.push(`  Day ${d + 1}: ${meal}`)
      }
    }
    const out = lines.join('\n')
    setPlan(out)
    toast.success('Menu plan generated.')
  }, [meals, settings.weeks])

  const download = useCallback(() => {
    if (!plan) return
    const blob = new Blob([plan], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'menu-rotation.txt')
  }, [plan])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your meals are processed right here in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="meals">Your meals (one per line)</Label>
        <Textarea
          id="meals"
          value={meals}
          onChange={(e) => setMeals(e.target.value)}
          placeholder="Spaghetti\nTacos\nStir-fry\n…"
          className="min-h-32"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="weeks">Weeks to plan</Label>
        <Select value={settings.weeks} onValueChange={(v) => set({ weeks: v })}>
          <SelectTrigger id="weeks" className="min-h-11 w-full sm:w-40">
            <span>{settings.weeks} weeks</span>
          </SelectTrigger>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate plan</Button>
      {plan && (
        <div className="space-y-3">
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-4 text-sm whitespace-pre-wrap">{plan}</pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(plan)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={download}>Download .txt</Button>
          </div>
        </div>
      )}
    </div>
  )
}
