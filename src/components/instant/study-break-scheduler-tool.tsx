'use client'

// Study Break Scheduler — builds a Pomodoro-style schedule with short and
// long breaks, an exact clock timeline, and a Start Now countdown. All
// calculations use the browser's local time; nothing leaves this device.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { total: 120, session: 25 }

type Block = { type: 'study' | 'short' | 'long'; minutes: number; start: Date; end: Date }

function fmtTime(d: Date) {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function addMin(d: Date, m: number) {
  return new Date(d.getTime() + m * 60000)
}

export function StudyBreakSchedulerTool() {
  const [settings, set] = useToolSettings('study-break-scheduler', DEFAULTS)
  const [blocks, setBlocks] = useState<Block[]>([])
  const [countdown, setCountdown] = useState<number | null>(null)

  const buildSchedule = useCallback(() => {
    const total = settings.total
    const session = settings.session
    if (!total || !session || total < 15 || session < 10) {
      toast.error('Pick a total between 15 and 240 minutes and a session of 10–60 minutes.')
      return
    }
    const now = new Date()
    let cursor = now
    const out: Block[] = []
    let remaining = total
    let count = 0
    while (remaining > 0) {
      const studyMin = Math.min(session, remaining)
      out.push({ type: 'study', minutes: studyMin, start: cursor, end: addMin(cursor, studyMin) })
      cursor = addMin(cursor, studyMin)
      remaining -= studyMin
      if (remaining <= 0) break
      count += 1
      const isLong = count % 4 === 0
      const breakMin = isLong ? 15 : 5
      const breakEnd = addMin(cursor, breakMin)
      if (breakEnd.getTime() > now.getTime() + total * 60000) {
        const shrunk = Math.max(1, Math.floor((now.getTime() + total * 60000 - cursor.getTime()) / 60000))
        out.push({ type: 'short', minutes: shrunk, start: cursor, end: addMin(cursor, shrunk) })
        cursor = addMin(cursor, shrunk)
        break
      }
      out.push({ type: isLong ? 'long' : 'short', minutes: breakMin, start: cursor, end: breakEnd })
      cursor = breakEnd
    }
    setBlocks(out)
    setCountdown(null)
    toast.success(`Schedule built with ${out.length} blocks.`)
  }, [settings.total, settings.session])

  const startNow = useCallback(() => {
    if (blocks.length === 0) {
      buildSchedule()
      return
    }
    const first = blocks[0]
    setCountdown(Math.max(1, Math.round((first.start.getTime() - Date.now()) / 1000)))
  }, [blocks, buildSchedule])

  useEffect(() => {
    if (countdown === null) return
    const id = setInterval(() => {
      setCountdown((c) => {
        if (c === null || c <= 1) {
          clearInterval(id)
          setCountdown(null)
          toast.success('Study time starts now — go!')
          return null
        }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [countdown])

  const totalBlockMinutes = useMemo(() => blocks.reduce((s, b) => s + b.minutes, 0), [blocks])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All schedule math and timing happens in this tab — nothing leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="total-min">Total study time (minutes)</Label>
          <Select value={String(settings.total)} onValueChange={(v) => set({ total: Number(v) })}>
            <SelectTrigger id="total-min" className="min-h-11 w-full">
              <SelectValue placeholder="Select total" />
            </SelectTrigger>
            <SelectContent>
              {[15, 30, 45, 60, 90, 120, 150, 180, 210, 240].map((m) => (
                <SelectItem key={m} value={String(m)}>{m} min</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="session-min">Session length (minutes)</Label>
          <Select value={String(settings.session)} onValueChange={(v) => set({ session: Number(v) })}>
            <SelectTrigger id="session-min" className="min-h-11 w-full">
              <SelectValue placeholder="Select session" />
            </SelectTrigger>
            <SelectContent>
              {[10, 15, 20, 25, 30, 40, 45, 50, 60].map((m) => (
                <SelectItem key={m} value={String(m)}>{m} min</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={buildSchedule} className="min-h-11">Build Schedule</Button>
        <Button variant="outline" onClick={startNow} className="min-h-11">Start Now</Button>
      </div>
      {countdown !== null && (
        <div className="rounded-lg border border-border bg-background p-4 text-center">
          <p className="text-sm text-muted-foreground">First block begins in</p>
          <p className="text-3xl font-bold tabular-nums">{countdown}s</p>
        </div>
      )}
      {blocks.length > 0 && (
        <Card>
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold">Schedule</h3>
              <span className="text-xs text-muted-foreground">{totalBlockMinutes} min total</span>
            </div>
            <ol className="space-y-2">
              {blocks.map((b, i) => (
                <li key={i} className={cn('flex items-center justify-between gap-3 rounded-md border px-3 py-2', b.type === 'study' ? 'bg-background' : 'bg-muted/50')}>
                  <div className="flex items-center gap-2">
                    <Badge variant={b.type === 'study' ? 'default' : 'secondary'} className="w-14 justify-center">
                      {b.type === 'study' ? 'Study' : b.type === 'long' ? 'Long' : 'Short'}
                    </Badge>
                    <span className="text-sm">{b.minutes} min</span>
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {fmtTime(b.start)} – {fmtTime(b.end)}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
