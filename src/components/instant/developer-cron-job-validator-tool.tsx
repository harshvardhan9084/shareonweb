'use client'

// Cron Expression Visualizer — parses five- and six-field cron expressions
// and shows a human-readable schedule plus the next 10 fire times.
// All parsing happens on-device with plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { expression: '0 12 * * 1' }

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

function parseField(field: string, min: number, max: number, name: string): number[] | null {
  if (field === '*' || field === '?') {
    const out: number[] = []
    for (let i = min; i <= max; i++) out.push(i)
    return out
  }
  if (field.includes('L') || field.includes('W') || field.includes('#')) return null
  const parts = field.split(',')
  const values = new Set<number>()
  for (const part of parts) {
    if (part.includes('-')) {
      const [a, b] = part.split('-').map(Number)
      if (isNaN(a) || isNaN(b) || a < min || b > max || a > b) return null
      for (let i = a; i <= b; i++) values.add(i)
    } else if (part.includes('/')) {
      const [base, stepStr] = part.split('/')
      const step = Number(stepStr)
      if (isNaN(step) || step < 1) return null
      const start = base === '*' ? min : Number(base)
      if (isNaN(start) || start < min || start > max) return null
      for (let i = start; i <= max; i += step) values.add(i)
    } else {
      const v = Number(part)
      if (isNaN(v) || v < min || v > max) return null
      values.add(v)
    }
  }
  return Array.from(values).sort((a, b) => a - b)
}

function describeValues(values: number[], names: string[], min: number, max: number): string {
  if (values.length === max - min + 1) return 'every'
  if (values.length === 1) return names[values[0] - min]
  if (values.length === 2 && values[0] === min && values[1] === max) return 'first and last'
  return names.filter((_, i) => values.includes(i + min)).join(', ')
}

function parseCron(expr: string): { minutes: number[]; hours: number[]; dom: number[]; months: number[]; dow: number[]; seconds?: number[] } | string {
  const fields = expr.trim().split(/\s+/)
  if (fields.length !== 5 && fields.length !== 6) {
    return 'A cron expression needs 5 fields (or 6 with seconds).'
  }
  let seconds: number[] | undefined
  let minutes: number[]
  let hours: number[]
  let dom: number[]
  let months: number[]
  let dow: number[]
  if (fields.length === 6) {
    const s = parseField(fields[0], 0, 59, 'seconds')
    if (s === null) return 'Seconds field has unsupported syntax (L, W, # are not allowed).'
    seconds = s
    fields.shift()
  }
  const m = parseField(fields[0], 0, 59, 'minutes')
  const h = parseField(fields[1], 0, 23, 'hours')
  const d = parseField(fields[2], 1, 31, 'day of month')
  const mo = parseField(fields[3], 1, 12, 'month')
  const dw = parseField(fields[4], 0, 6, 'day of week')
  if (m === null || h === null || d === null || mo === null || dw === null) {
    return 'One of the fields has invalid syntax or unsupported features (L, W, #).'
  }
  return { minutes: m, hours: h, dom: d, months: mo, dow: dw, seconds }
}

function nextFireTimes(parsed: { minutes: number[]; hours: number[]; dom: number[]; months: number[]; dow: number[]; seconds?: number[] }, count: number): Date[] {
  const now = new Date()
  now.setSeconds(0, 0)
  const out: Date[] = []
  const candidate = new Date(now)
  if (parsed.seconds) candidate.setSeconds(parsed.seconds[0], 0)
  for (let i = 0; i < 10000 && out.length < count; i++) {
    const monthMatch = parsed.months.includes(candidate.getMonth() + 1)
    const domMatch = parsed.dom.includes(candidate.getDate())
    const dowMatch = parsed.dow.includes(candidate.getDay())
    const isDomStar = parsed.dom.length === 31
    const isDowStar = parsed.dow.length === 7
    const dayMatch = (isDomStar && isDowStar) || (isDomStar && dowMatch) || (isDowStar && domMatch) || (domMatch && dowMatch)
    if (monthMatch && dayMatch && parsed.hours.includes(candidate.getHours()) && parsed.minutes.includes(candidate.getMinutes())) {
      if (candidate.getTime() > now.getTime()) {
        out.push(new Date(candidate))
        if (out.length >= count) break
      }
    }
    candidate.setMinutes(candidate.getMinutes() + 1)
    if (parsed.seconds) candidate.setSeconds(parsed.seconds[0], 0)
  }
  return out
}

function describeSchedule(parsed: { minutes: number[]; hours: number[]; dom: number[]; months: number[]; dow: number[]; seconds?: number[] }): string {
  const parts: string[] = []
  if (parsed.seconds) parts.push(`every ${parsed.seconds[0]} seconds`)
  const mins = describeValues(parsed.minutes, Array.from({ length: 60 }, (_, i) => String(i)), 0, 59)
  const hrs = describeValues(parsed.hours, Array.from({ length: 24 }, (_, i) => String(i)), 0, 23)
  parts.push(`at ${hrs}:${String(parsed.minutes[0]).padStart(2, '0')} ${mins === 'every' ? '' : `(minute ${mins})`}`)
  const domStar = parsed.dom.length === 31
  const dowStar = parsed.dow.length === 7
  if (!domStar && !dowStar) {
    parts.push(`on day ${parsed.dom.join(', ')} of month and ${parsed.dow.map(d => DAYS[d]).join(', ')}`)
  } else if (!domStar) {
    parts.push(`on day ${parsed.dom.join(', ')} of month`)
  } else if (!dowStar) {
    const dowDesc = describeValues(parsed.dow, DAYS, 0, 6)
    parts.push(`on ${dowDesc}`)
  }
  if (parsed.months.length !== 12) {
    parts.push(`in ${parsed.months.map(m => MONTHS[m - 1]).join(', ')}`)
  }
  return 'Runs ' + parts.join(' ')
}

export function DeveloperCronJobValidatorTool() {
  const [settings, set] = useToolSettings('developer-cron-job-validator', DEFAULTS)
  const [parsed, setParsed] = useState<ReturnType<typeof parseCron> | null>(null)
  const [nextTimes, setNextTimes] = useState<Date[]>([])

  const run = useCallback(() => {
    const expr = settings.expression.trim()
    if (!expr) {
      toast.error('Enter a cron expression first.')
      setParsed(null)
      setNextTimes([])
      return
    }
    const result = parseCron(expr)
    if (typeof result === 'string') {
      toast.error(result)
      setParsed(null)
      setNextTimes([])
      return
    }
    setParsed(result)
    setNextTimes(nextFireTimes(result, 10))
  }, [settings.expression])

  const summary = typeof parsed === 'object' && parsed !== null ? describeSchedule(parsed) : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All parsing happens in this tab. Your cron expression never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="cron-input">Cron expression (5 or 6 fields)</Label>
        <Input
          id="cron-input"
          value={settings.expression}
          onChange={(e) => set({ expression: e.target.value })}
          placeholder="0 12 * * 1"
          className="min-h-11 font-mono"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Visualize</Button>
      {summary && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium">Schedule</h3>
              <Badge variant="secondary">Local timezone</Badge>
            </div>
            <p className="text-sm">{summary}</p>
            <Separator />
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium">Next 10 fire times</h4>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summary + '\n' + nextTimes.map(d => d.toLocaleString()).join('\n'))}>
                Copy
              </Button>
            </div>
            <ul className="space-y-1 text-sm">
              {nextTimes.map((d, i) => (
                <li key={i} className="font-mono">{d.toLocaleString()}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
