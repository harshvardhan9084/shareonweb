'use client'

// Task Prioritizer — pastes a nursing task list, assigns priority tiers by
// keyword and time, and outputs a color-coded plan. All logic runs locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { currentTime: '08:00' }

type Task = { text: string; time?: string; priority: string; start: number; end: number }

const KEYWORDS: Record<string, string[]> = {
  Urgent: ['stat', 'now', 'emergency', 'crash'],
  High: ['pain', 'due', 'soon', 'within 30'],
  Medium: ['routine', 'check', 'med', 'rounds'],
  Low: ['later', 'pm', 'tomorrow', 'when time']
}

function getPriority(line: string): string {
  const lower = line.toLowerCase()
  for (const [priority, words] of Object.entries(KEYWORDS)) {
    if (words.some(w => lower.includes(w))) return priority
  }
  return 'Medium'
}

function parseTime(line: string): string | undefined {
  const match = line.match(/([01]?\d|2[0-3]):[0-5]\d/)
  return match ? match[1] : undefined
}

function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function formatMinutes(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function NurseTaskPrioritizerTool() {
  const [input, setInput] = useState('')
  const [tasks, setTasks] = useState<Task[]>([])
  const [settings, set] = useToolSettings('nurse-task-prioritizer', DEFAULTS)

  const run = useCallback(() => {
    const lines = input.split('\n').map(l => l.trim()).filter(Boolean)
    if (lines.length === 0) {
      toast.error('Paste at least one task first.')
      return
    }

    const seen = new Set<string>()
    const parsed: Task[] = []
    lines.forEach((line, idx) => {
      const clean = line.replace(/\s+/g, ' ')
      if (seen.has(clean)) return
      seen.add(clean)
      const time = parseTime(clean)
      parsed.push({ text: clean, time, priority: getPriority(clean), start: 0, end: 0 })
    })

    const current = toMinutes(settings.currentTime)
    const priorityOrder: Record<string, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 }

    parsed.sort((a, b) => {
      const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
      if (pDiff !== 0) return pDiff
      if (a.time && b.time) {
        const aMin = toMinutes(a.time)
        const bMin = toMinutes(b.time)
        const aLate = aMin >= current ? aMin : aMin + 1440
        const bLate = bMin >= current ? bMin : bMin + 1440
        if (aLate !== bLate) return aLate - bLate
      } else if (a.time) {
        return -1
      } else if (b.time) {
        return 1
      }
      return a.text.localeCompare(b.text)
    })

    let slot = current
    const withSlots = parsed.map(t => {
      const start = slot
      const duration = t.priority === 'Urgent' ? 15 : t.priority === 'High' ? 20 : t.priority === 'Medium' ? 30 : 45
      slot = (slot + duration) % 1440
      return { ...t, start, end: slot }
    })

    setTasks(withSlots)
  }, [input, settings.currentTime])

  const copyResult = useCallback(() => {
    const text = tasks.map((t, i) => `${i + 1}. [${t.priority}] ${t.text}${t.time ? ` (at ${t.time})` : ''} — ${formatMinutes(t.start)}–${formatMinutes(t.end)}`).join('\n')
    copyWithFeedback(text)
  }, [tasks])

  const priorityColor: Record<string, string> = {
    Urgent: 'bg-red-100 text-red-800 border-red-300',
    High: 'bg-orange-100 text-orange-800 border-orange-300',
    Medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    Low: 'bg-green-100 text-green-800 border-green-300'
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your task list never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="task-input">Paste nursing tasks (one per line)</Label>
        <textarea
          id="task-input"
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 text-sm"
          placeholder={'09:00 Administer morning meds\nStat check on patient in room 4\nRoutine vitals for all patients\nPain assessment for post-op patient'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="current-time">Current time</Label>
        <Input
          id="current-time"
          type="time"
          value={settings.currentTime}
          onChange={(e) => set({ currentTime: e.target.value })}
          className="min-h-11 w-full sm:w-40"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Prioritize Tasks</Button>
      {tasks.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Prioritized Plan</h2>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>Copy</Button>
          </div>
          <ol className="space-y-2">
            {tasks.map((t, i) => (
              <li key={i} className={`flex items-start gap-2 rounded-md border p-3 ${priorityColor[t.priority]}`}>
                <span className="font-mono text-sm font-semibold">{i + 1}.</span>
                <div className="flex-1">
                  <p className="text-sm font-medium">{t.text}</p>
                  <p className="mt-1 text-xs opacity-80">
                    {t.priority} · {formatMinutes(t.start)}–{formatMinutes(t.end)}
                    {t.time ? ` · listed at ${t.time}` : ''}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
