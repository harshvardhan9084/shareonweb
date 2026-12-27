'use client'

// Run Sheet Builder — builds a minute-by-minute event run sheet with owners.
// Everything stays in this tab; the output is copied or downloaded locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface Segment {
  id: number
  time: string
  title: string
  owner: string
}

const sampleSegments: Segment[] = [
  { id: 1, time: '09:00', title: 'Doors open', owner: 'Front desk' },
  { id: 2, time: '09:30', title: 'Welcome speech', owner: 'Host' },
  { id: 3, time: '09:45', title: 'Keynote', owner: 'Speaker' },
  { id: 4, time: '10:30', title: 'Break', owner: 'Catering' },
]

export function EventRunSheetTool() {
  const [settings, set] = useToolSettings('event-run-sheet', DEFAULTS)
  const [segments, setSegments] = useState<Segment[]>(sampleSegments)
  const [time, setTime] = useState('09:00')
  const [title, setTitle] = useState('')
  const [owner, setOwner] = useState('')

  const addSegment = useCallback(() => {
    if (!title.trim()) {
      toast.error('Give the segment a name.')
      return
    }
    if (!time.trim()) {
      toast.error('Pick a start time.')
      return
    }
    setSegments((prev) => [
      ...prev,
      { id: Date.now(), time: time.trim(), title: title.trim(), owner: owner.trim() || '—' },
    ])
    setTitle('')
    setOwner('')
  }, [time, title, owner])

  const removeSegment = useCallback((id: number) => {
    setSegments((prev) => prev.filter((s) => s.id !== id))
  }, [])

  const buildText = useCallback(() => {
    if (segments.length === 0) return ''
    const lines = ['EVENT RUN SHEET', '================', '']
    segments.forEach((s, i) => {
      lines.push(`${i + 1}. ${s.time} — ${s.title} (Owner: ${s.owner})`)
    })
    return lines.join('\n')
  }, [segments])

  const copyAll = useCallback(() => {
    const text = buildText()
    if (!text) {
      toast.error('Add at least one segment first.')
      return
    }
    copyWithFeedback(text)
  }, [buildText])

  const downloadAll = useCallback(() => {
    const text = buildText()
    if (!text) {
      toast.error('Add at least one segment first.')
      return
    }
    const blob = new Blob([text], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'run-sheet.txt'
    a.click()
    URL.revokeObjectURL(a.href)
  }, [buildText])

  const clearAll = useCallback(() => {
    setSegments([])
    toast.success('Run sheet cleared.')
  }, [])

  const files = segments.length > 0
    ? [{ name: 'run-sheet.txt', blob: new Blob([buildText()], { type: 'text/plain' }) }]
    : []

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="time">Start time</Label>
        <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="min-h-11" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Segment name</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Keynote" className="min-h-11" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="owner">Owner</Label>
        <Input id="owner" value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="e.g. Speaker" className="min-h-11" />
      </div>

      <Button onClick={addSegment} className="min-h-11 w-full sm:w-auto">
        <Plus className="mr-2 h-4 w-4" /> Add segment
      </Button>

      {segments.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">Timeline</h2>
          {segments.map((s) => (
            <div key={s.id} className="flex items-center gap-2 rounded-md border border-border bg-background p-3">
              <span className="w-12 shrink-0 text-sm font-medium">{s.time}</span>
              <span className="flex-1 text-sm">{s.title}</span>
              <span className="text-xs text-muted-foreground">{s.owner}</span>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeSegment(s.id)} aria-label="Remove segment">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={copyAll} className="min-h-11">
          Copy run sheet
        </Button>
        <Button variant="outline" onClick={downloadAll} className="min-h-11">
          Download
        </Button>
        <TwoStepClear question="Clear the entire run sheet?" onErase={clearAll} />
      </div>
    </div>
  )
}
