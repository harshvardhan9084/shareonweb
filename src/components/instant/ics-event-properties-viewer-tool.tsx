'use client'

// ICS Event Inspector — parses .ics calendar files in the browser and shows
// each VEVENT on a timeline with timezone info, attendees, recurrence, and
// status colors. All parsing happens on-device with plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { DropZone, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { showDescription: true }

interface IcsEvent {
  uid: string
  summary: string
  start: Date | null
  end: Date | null
  startTz: string
  endTz: string
  organizer: string
  attendees: string[]
  description: string
  rrule: string
  status: string
}

function parseIcs(text: string): IcsEvent[] {
  const lines = text.split(/\r?\n/)
  const events: IcsEvent[] = []
  let current: Partial<IcsEvent> | null = null
  let inEvent = false

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]
    // unfold continuation lines
    while (i + 1 < lines.length && (lines[i + 1].startsWith(' ') || lines[i + 1].startsWith('\t'))) {
      line += lines[i + 1].trim()
      i++
    }

    const colon = line.indexOf(':')
    if (colon === -1) continue
    const key = line.slice(0, colon).toUpperCase()
    const value = line.slice(colon + 1)

    if (key === 'BEGIN' && value === 'VEVENT') {
      inEvent = true
      current = { attendees: [] }
      continue
    }
    if (key === 'END' && value === 'VEVENT') {
      if (current) {
        events.push({
          uid: current.uid || `event-${events.length}`,
          summary: current.summary || '(no title)',
          start: current.start || null,
          end: current.end || null,
          startTz: current.startTz || 'UTC',
          endTz: current.endTz || 'UTC',
          organizer: current.organizer || '',
          attendees: current.attendees || [],
          description: current.description || '',
          rrule: current.rrule || '',
          status: current.status || 'CONFIRMED',
        })
      }
      inEvent = false
      current = null
      continue
    }
    if (!inEvent || !current) continue

    if (key.startsWith('DTSTART')) {
      const tzMatch = key.match(/TZID=(.+)/)
      current.startTz = tzMatch ? tzMatch[1] : 'UTC'
      current.start = parseDateValue(value)
    } else if (key.startsWith('DTEND')) {
      const tzMatch = key.match(/TZID=(.+)/)
      current.endTz = tzMatch ? tzMatch[1] : 'UTC'
      current.end = parseDateValue(value)
    } else if (key === 'SUMMARY') {
      current.summary = decodeEscapes(value)
    } else if (key === 'UID') {
      current.uid = value
    } else if (key === 'ORGANIZER') {
      const mailto = value.match(/mailto:(.+)/i)
      current.organizer = mailto ? mailto[1] : value
    } else if (key.startsWith('ATTENDEE')) {
      const mailto = value.match(/mailto:(.+)/i)
      current.attendees!.push(mailto ? mailto[1] : value)
    } else if (key === 'DESCRIPTION') {
      current.description = decodeEscapes(value)
    } else if (key === 'RRULE') {
      current.rrule = value
    } else if (key === 'STATUS') {
      current.status = value
    }
  }

  return events.sort((a, b) => (a.start?.getTime() || 0) - (b.start?.getTime() || 0))
}

function parseDateValue(value: string): Date | null {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?/)
  if (!m) return null
  const [, y, mo, d, h = '0', mi = '0', s = '0'] = m
  return new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)))
}

function decodeEscapes(s: string): string {
  return s.replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\')
}

function formatDate(d: Date | null): string {
  if (!d) return '—'
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function formatEventDetails(ev: IcsEvent): string {
  const lines = [
    `Event: ${ev.summary}`,
    `Start: ${formatDate(ev.start)} (${ev.startTz})`,
    `End: ${formatDate(ev.end)} (${ev.endTz})`,
    `Status: ${ev.status}`,
  ]
  if (ev.organizer) lines.push(`Organizer: ${ev.organizer}`)
  if (ev.attendees.length) lines.push(`Attendees: ${ev.attendees.join(', ')}`)
  if (ev.rrule) lines.push(`Recurrence: ${ev.rrule}`)
  if (ev.description) lines.push(`\nDescription:\n${ev.description}`)
  return lines.join('\n')
}

function statusColor(status: string): string {
  switch (status.toUpperCase()) {
    case 'CONFIRMED': return 'bg-green-100 text-green-800'
    case 'TENTATIVE': return 'bg-yellow-100 text-yellow-800'
    case 'CANCELLED': return 'bg-red-100 text-red-800'
    default: return 'bg-gray-100 text-gray-800'
  }
}

export function IcsEventPropertiesViewerTool() {
  const [events, setEvents] = useState<IcsEvent[]>([])
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('ics-event-properties-viewer', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.ics')) {
      toast.error('Please choose an .ics file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      if (!text.trim()) {
        toast.error('The file is empty.')
        return
      }
      const parsed = parseIcs(text)
      if (parsed.length === 0) {
        toast.error('No VEVENT entries found in this file.')
        return
      }
      setEvents(parsed)
      setFileName(file.name)
      toast.success(`Found ${parsed.length} event${parsed.length === 1 ? '' : 's'}.`)
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsText(file)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your .ics file is parsed in this tab and never leaves your device." />
      <DropZone
        onFiles={handleFiles}
        title="Drop an .ics calendar file"
        hint="or click to browse — parsed entirely on-device"
        accept=".ics"
        multiple={false}
      />
      {fileName && events.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{fileName}</p>
            <Badge className={statusColor('CONFIRMED')}>{events.length} event{events.length === 1 ? '' : 's'}</Badge>
          </div>
          {events.map((ev, idx) => (
            <Card key={ev.uid || idx}>
              <CardContent className="space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{ev.summary}</h3>
                  <Badge className={statusColor(ev.status)}>{ev.status}</Badge>
                </div>
                <div className="grid gap-1 text-sm">
                  <p><span className="font-medium">Start:</span> {formatDate(ev.start)} <span className="text-muted-foreground">({ev.startTz})</span></p>
                  <p><span className="font-medium">End:</span> {formatDate(ev.end)} <span className="text-muted-foreground">({ev.endTz})</span></p>
                  {ev.organizer && <p><span className="font-medium">Organizer:</span> {ev.organizer}</p>}
                  {ev.attendees.length > 0 && (
                    <p><span className="font-medium">Attendees:</span> {ev.attendees.join(', ')}</p>
                  )}
                  {ev.rrule && <p><span className="font-medium">Recurrence:</span> <code className="break-all">{ev.rrule}</code></p>}
                  {settings.showDescription && ev.description && (
                    <p className="whitespace-pre-wrap text-muted-foreground">{ev.description}</p>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(formatEventDetails(ev))}
                >
                  Copy details
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
