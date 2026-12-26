'use client'

// ICS Calendar Viewer — parses iCalendar (.ics) files entirely in the browser
// and renders their events in a clean table. No server, no network.

import { useCallback, useMemo, useState } from 'react'
import { CalendarDays, Copy, Download, FileUp, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
  DropZone,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface IcsEvent {
  uid: string
  summary: string
  location: string
  description: string
  start: string
  end: string
  allDay: boolean
}

function unescapeIcs(value: string): string {
  return value
    .replace(/\\n/g, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
}

function parseDate(raw: string): { iso: string; allDay: boolean } {
  const trimmed = raw.trim()
  if (/^\d{8}$/.test(trimmed)) {
    const y = trimmed.slice(0, 4)
    const m = trimmed.slice(4, 6)
    const d = trimmed.slice(6, 8)
    return { iso: `${y}-${m}-${d}`, allDay: true }
  }
  const match = trimmed.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/)
  if (match) {
    const [, y, m, d, h, min, s] = match
    return { iso: `${y}-${m}-${d}T${h}:${min}:${s}`, allDay: false }
  }
  return { iso: trimmed, allDay: false }
}

function formatDisplay(iso: string, allDay: boolean): string {
  if (allDay) {
    const [y, m, d] = iso.split('-')
    return new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }
  const date = new Date(iso)
  if (isNaN(date.getTime())) return iso
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function parseIcs(text: string): IcsEvent[] {
  const unfolded = text.replace(/\r\n[ \t]/g, '').replace(/\r\n/g, '\n')
  const lines = unfolded.split('\n')
  const events: IcsEvent[] = []
  let current: Partial<IcsEvent> | null = null
  let inEvent = false

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    if (trimmed === 'BEGIN:VEVENT') {
      inEvent = true
      current = {}
      continue
    }
    if (trimmed === 'END:VEVENT') {
      if (inEvent && current) {
        const startRaw = current.start || ''
        const endRaw = current.end || current.start || ''
        const startParsed = parseDate(startRaw)
        const endParsed = parseDate(endRaw)
        events.push({
          uid: current.uid || String(events.length + 1),
          summary: current.summary || 'Untitled event',
          location: current.location || '',
          description: current.description || '',
          start: startParsed.iso,
          end: endParsed.iso,
          allDay: startParsed.allDay && endParsed.allDay,
        })
      }
      inEvent = false
      current = null
      continue
    }
    if (!inEvent || !current) continue
    const colonIndex = trimmed.indexOf(':')
    if (colonIndex === -1) continue
    const key = trimmed.slice(0, colonIndex).split(';')[0].toUpperCase()
    const value = unescapeIcs(trimmed.slice(colonIndex + 1))
    if (key === 'UID') current.uid = value
    else if (key === 'SUMMARY') current.summary = value
    else if (key === 'LOCATION') current.location = value
    else if (key === 'DESCRIPTION') current.description = value
    else if (key === 'DTSTART') current.start = value
    else if (key === 'DTEND') current.end = value
  }

  return events
}

function eventsToText(events: IcsEvent[]): string {
  return events
    .map((e) => {
      const lines = [
        e.summary,
        `Start: ${formatDisplay(e.start, e.allDay)}`,
        `End: ${formatDisplay(e.end, e.allDay)}`,
      ]
      if (e.location) lines.push(`Location: ${e.location}`)
      if (e.description) lines.push(`Description: ${e.description}`)
      return lines.join('\n')
    })
    .join('\n\n')
}

export function IcsViewerTool() {
  const [input, setInput] = useState('')
  const [events, setEvents] = useState<IcsEvent[]>([])
  const [parsed, setParsed] = useState(false)
  const settings = useToolSettings('sow-ics-viewer-settings-v1', { showDescription: true })

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste or drop an .ics file first.')
      setEvents([])
      setParsed(false)
      return
    }
    if (!trimmed.includes('BEGIN:VCALENDAR')) {
      toast.error('That does not look like a valid .ics file.')
      setEvents([])
      setParsed(false)
      return
    }
    const parsedEvents = parseIcs(trimmed)
    if (parsedEvents.length === 0) {
      toast.error('No VEVENT entries found in this file.')
      setEvents([])
      setParsed(false)
      return
    }
    setEvents(parsedEvents)
    setParsed(true)
    toast.success(`Found ${parsedEvents.length} event${parsedEvents.length === 1 ? '' : 's'}.`)
  }, [input])

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      setInput(text)
      const parsedEvents = parseIcs(text)
      if (parsedEvents.length > 0) {
        setEvents(parsedEvents)
        setParsed(true)
        toast.success(`Loaded ${parsedEvents.length} event${parsedEvents.length === 1 ? '' : 's'}.`)
      } else {
        toast.error('No events found in that file.')
      }
    }
    reader.readAsText(file)
  }, [])

  const handleDownload = useCallback(() => {
    if (events.length === 0) return
    const text = eventsToText(events)
    downloadBlob(text, safeFilename('ics-events.txt'), 'text/plain')
  }, [events])

  const clearAll = useCallback(() => {
    setInput('')
    setEvents([])
    setParsed(false)
  }, [])

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => a.start.localeCompare(b.start))
  }, [events])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your calendar data is never sent anywhere." />
      <Card>
        <CardContent className="space-y-4 pt-6">
          <DropZone
            onFile={handleFile}
            accept=".ics,text/calendar,text/plain"
            label="Drop an .ics file here or click to browse"
          />
          <div className="space-y-2">
            <Label htmlFor="ics-input">Or paste ICS content</Label>
            <Textarea
              id="ics-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="BEGIN:VCALENDAR..."
              className="min-h-32 font-mono text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={run} className="min-h-11">
              <FileUp className="mr-2 h-4 w-4" />
              Parse Calendar
            </Button>
            {parsed && events.length > 0 && (
              <>
                <Button variant="outline" className="min-h-11" onClick={handleDownload}>
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
                <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(eventsToText(events))}>
                  <Copy className="mr-2 h-4 w-4" />
                  Copy All
                </Button>
                <Button variant="ghost" className="min-h-11" onClick={clearAll}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Clear
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {parsed && (
        <Card>
          <CardContent className="pt-6">
            <div className="mb-4 flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">
                {events.length} event{events.length === 1 ? '' : 's'}
              </h2>
              <Badge variant="secondary" className="ml-auto">
                {events.length} total
              </Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">Title</th>
                    <th className="pb-2 pr-4 font-medium">Start</th>
                    <th className="pb-2 pr-4 font-medium">End</th>
                    <th className="pb-2 pr-4 font-medium">Location</th>
                    {settings.showDescription && <th className="pb-2 font-medium">Description</th>}
                  </tr>
                </thead>
                <tbody>
                  {sortedEvents.map((event) => (
                    <tr key={event.uid} className="border-b last:border-0">
                      <td className="py-3 pr-4 font-medium">{event.summary}</td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {formatDisplay(event.start, event.allDay)}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {formatDisplay(event.end, event.allDay)}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {event.location || '—'}
                      </td>
                      {settings.showDescription && (
                        <td className="py-3 text-muted-foreground">
                          {event.description || '—'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
