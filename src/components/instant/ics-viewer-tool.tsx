'use client'

// ICS Calendar Viewer — parses .ics calendar files into an event table.
// All parsing happens in the browser with plain text processing; the file
// never leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropZone, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface EventEntry {
  summary: string
  start: string
  end: string
  location: string
  description: string
}

const DEFAULTS = { showDescription: true }

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

function unescapeText(value: string): string {
  return value
    .replace(/\\\\n/g, '\n')
    .replace(/\\\\,/g, ',')
    .replace(/\\\\;/g, ';')
    .replace(/\\\\\\/g, '\\')
}

function formatIcsDate(value: string): string {
  const match = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?/)
  if (!match) return value
  const [, year, month, day, hour, minute, second = '00'] = match
  const iso = `${year}-${month}-${day}T${hour}:${minute}:${second}`
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function parseIcs(text: string): EventEntry[] {
  const events: EventEntry[] = []
  const blocks = text.split(/\r?\n(?=BEGIN:VEVENT)/g)

  for (const block of blocks) {
    if (!block.includes('BEGIN:VEVENT')) continue

    const lines = block.split(/\r?\n/)
    const props: Record<string, string> = {}
    let currentKey = ''
    let currentValue = ''

    for (const line of lines) {
      if (line.startsWith(' ')) {
        currentValue += line.slice(1)
        continue
      }
      if (currentKey) {
        props[currentKey] = currentValue
      }
      const colonIndex = line.indexOf(':')
      if (colonIndex === -1) continue
      currentKey = line.slice(0, colonIndex).toUpperCase()
      currentValue = line.slice(colonIndex + 1)
    }
    if (currentKey) {
      props[currentKey] = currentValue
    }

    const summary = unescapeText(props.SUMMARY || 'Untitled event')
    const start = formatIcsDate(props.DTSTART || '')
    const end = formatIcsDate(props.DTEND || props.DTSTART || '')
    const location = unescapeText(props.LOCATION || '')
    const description = unescapeText(props.DESCRIPTION || '')

    events.push({ summary, start, end, location, description })
  }

  return events
}

export function IcsViewerTool() {
  const [events, setEvents] = useState<EventEntry[]>([])
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [settings, set] = useToolSettings('ics-viewer', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      if (!text.trim()) {
        toast.error('The file is empty.')
        return
      }
      const parsed = parseIcs(text)
      if (parsed.length === 0) {
        toast.error('No calendar events found in this file.')
        return
      }
      setEvents(parsed)
      setFileName(file.name)
      setFileSize(file.size)
      toast.success(`Found ${parsed.length} event${parsed.length === 1 ? '' : 's'}.`)
    }
    reader.onerror = () => {
      toast.error('Could not read the file.')
    }
    reader.readAsText(file)
  }, [])

  const handleClear = useCallback(() => {
    setEvents([])
    setFileName('')
    setFileSize(0)
  }, [])

  const copyEvents = useCallback(() => {
    const lines = events.map((e) => {
      const parts = [e.summary, e.start, e.end]
      if (e.location) parts.push(e.location)
      if (settings.showDescription && e.description) parts.push(e.description)
      return parts.join(' | ')
    })
    copyWithFeedback(lines.join('\n'))
  }, [events, settings.showDescription])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The .ics file is read in this tab and never leaves your device." />

      <DropZone
        onFiles={handleFiles}
        title="Drop your .ics file here"
        hint="or click to pick a calendar file"
        accept=".ics,text/calendar"
        multiple={false}
      />

      {fileName && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <Label className="text-sm font-medium">{fileName}</Label>
                <p className="text-xs text-muted-foreground">{formatBytes(fileSize)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={copyEvents}
                >
                  Copy list
                </Button>
                <TwoStepClear
                  question="Clear all events?"
                  onErase={handleClear}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {events.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Event</TableHead>
                    <TableHead>Start</TableHead>
                    <TableHead>End</TableHead>
                    <TableHead>Location</TableHead>
                    {settings.showDescription && <TableHead>Description</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((event, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{event.summary}</TableCell>
                      <TableCell>{event.start}</TableCell>
                      <TableCell>{event.end}</TableCell>
                      <TableCell>{event.location || '—'}</TableCell>
                      {settings.showDescription && (
                        <TableCell className="max-w-xs truncate">
                          {event.description || '—'}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}