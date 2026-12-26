'use client'

// Event Run Sheet Builder — builds a minute-by-minute event schedule with owners.
// Everything is computed locally in the browser; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { Plus, Trash2, Copy, Download, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Segment {
  id: number
  label: string
  start: string // HH:MM
  minutes: number
  owner: string
  note: string
}

function parseTime(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function formatTime(min: number): string {
  const h = Math.floor(min / 60) % 24
  const m = min % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function EventRunSheetTool() {
  const [segments, setSegments] = useState<Segment[]>([
    { id: 1, label: 'Doors open', start: '18:00', minutes: 30, owner: '', note: '' },
    { id: 2, label: 'Opening remarks', start: '18:30', minutes: 15, owner: '', note: '' },
  ])
  const [nextId, setNextId] = useState(3)

  const settings = useToolSettings('sow-event-run-sheet-settings-v1', {
    includeNotes: true,
  })

  const addSegment = useCallback(() => {
    const last = segments[segments.length - 1]
    const defaultStart = last ? formatTime(parseTime(last.start) + last.minutes) : '09:00'
    setSegments(s => [...s, { id: nextId, label: '', start: defaultStart, minutes: 30, owner: '', note: '' }])
    setNextId(id => id + 1)
  }, [segments, nextId])

  const updateSegment = useCallback((id: number, patch: Partial<Segment>) => {
    setSegments(s => s.map(seg => seg.id === id ? { ...seg, ...patch } : seg))
  }, [])

  const removeSegment = useCallback((id: number) => {
    setSegments(s => s.filter(seg => seg.id !== id))
  }, [])

  const timeline = useMemo(() => {
    let cursor = -1
    return segments.map(seg => {
      const start = parseTime(seg.start)
      const end = start + Math.max(1, seg.minutes)
      const gap = cursor >= 0 && start > cursor ? start - cursor : 0
      const overlap = cursor >= 0 && start < cursor ? Math.min(cursor - start, end - start) : 0
      cursor = Math.max(cursor, end)
      return { ...seg, start, end, gap, overlap }
    })
  }, [segments])

  const totalMinutes = useMemo(() => {
    if (timeline.length === 0) return 0
    const first = timeline[0].start
    const last = timeline[timeline.length - 1].end
    return Math.max(0, last - first)
  }, [timeline])

  const hasErrors = useMemo(() => {
    return timeline.some(seg => seg.overlap > 0 || seg.start < 0 || seg.minutes < 1)
  }, [timeline])

  const buildSheet = useCallback(() => {
    const lines: string[] = []
    lines.push('EVENT RUN SHEET')
    lines.push('='.repeat(60))
    lines.push('')
    lines.push(`Total duration: ${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`)
    lines.push('')

    timeline.forEach((seg, idx) => {
      lines.push(`${idx + 1}. ${seg.label || 'Untitled segment'}`)
      lines.push(`   ${formatTime(seg.start)} – ${formatTime(seg.end)} (${seg.minutes} min)`)
      if (seg.owner) lines.push(`   Owner: ${seg.owner}`)
      if (settings.includeNotes && seg.note) lines.push(`   Notes: ${seg.note}`)
      if (seg.gap > 0) lines.push(`   ⚠ Gap before: ${seg.gap} min`)
      if (seg.overlap > 0) lines.push(`   ⚠ Overlaps previous by ${seg.overlap} min`)
      lines.push('')
    })

    return lines.join('\n').trim()
  }, [timeline, totalMinutes, settings.includeNotes])

  const handleCopy = useCallback(() => {
    const sheet = buildSheet()
    if (!sheet) {
      toast.error('Add at least one segment first.')
      return
    }
    copyWithFeedback(sheet)
  }, [buildSheet])

  const handleDownload = useCallback(() => {
    const sheet = buildSheet()
    if (!sheet) {
      toast.error('Add at least one segment first.')
      return
    }
    downloadBlob(new Blob([sheet], { type: 'text/plain' }), safeFilename('run-sheet.txt'))
  }, [buildSheet])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything stays in this tab — your event details never leave your device." />

      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Timeline</p>
          <p className="text-xs text-muted-foreground">
            {totalMinutes} minutes total · {timeline.length} segments
            {hasErrors && (
              <span className="ml-2 inline-flex items-center gap-1 text-amber-600">
                <AlertTriangle className="h-3 w-3" /> overlaps / gaps
              </span>
            )}
          </p>
        </div>
        <Button onClick={addSegment} variant="outline" size="sm" className="min-h-11">
          <Plus className="mr-1 h-4 w-4" /> Add segment
        </Button>
      </div>

      <div className="space-y-3">
        {timeline.map((seg, idx) => (
          <div key={seg.id} className="rounded-lg border bg-card p-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground w-6">{idx + 1}.</span>
              <Input
                value={seg.label}
                onChange={e => updateSegment(seg.id, { label: e.target.value })}
                placeholder="Segment name"
                aria-label={`Segment ${idx + 1} name`}
                className="min-h-11 flex-1"
              />
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeSegment(seg.id)}
                aria-label={`Remove segment ${idx + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor={`start-${seg.id}`} className="text-xs">Start</Label>
                <Input
                  id={`start-${seg.id}`}
                  type="time"
                  value={seg.start}
                  onChange={e => updateSegment(seg.id, { start: e.target.value })}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`minutes-${seg.id}`} className="text-xs">Minutes</Label>
                <Input
                  id={`minutes-${seg.id}`}
                  type="number"
                  min={1}
                  max={1440}
                  value={seg.minutes}
                  onChange={e => updateSegment(seg.id, { minutes: parseInt(e.target.value) || 0 })}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`owner-${seg.id}`} className="text-xs">Owner</Label>
                <Input
                  id={`owner-${seg.id}`}
                  value={seg.owner}
                  onChange={e => updateSegment(seg.id, { owner: e.target.value })}
                  placeholder="Who's responsible?"
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`note-${seg.id}`} className="text-xs">Note</Label>
                <Input
                  id={`note-${seg.id}`}
                  value={seg.note}
                  onChange={e => updateSegment(seg.id, { note: e.target.value })}
                  placeholder="Optional detail"
                  className="min-h-11"
                />
              </div>
            </div>
            {seg.overlap > 0 && (
              <p className="text-xs text-amber-600">Overlaps previous segment by {seg.overlap} min</p>
            )}
            {seg.gap > 0 && (
              <p className="text-xs text-muted-foreground">Gap before: {seg.gap} min</p>
            )}
          </div>
        ))}
      </div>

      <Separator />

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy run sheet
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
      </div>
    </div>
  )
}
