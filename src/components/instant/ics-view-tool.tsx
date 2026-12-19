'use client'

// ICS Calendar Viewer — open a .ics (iCalendar) file and read what is inside
// it: every event as a row with its real time in its own zone, the calendar's
// name, the counts of the parts that are not events, and every line that did
// not parse named in the warnings block instead of dropped silently.
//
// Hand-written parser (src/lib/ics.ts), the way the Email Viewer walks MIME:
// RFC 5545 unfolding, TEXT unescaping, DATE vs UTC vs TZID vs floating
// values, DURATION in words, and recurrence rules READ, never expanded.
// A TZID the browser does not know is shown as written with the reason named;
// nothing is guessed.
//
// Hydration doctrine: the SSR render is the idle drop panel; nothing reads
// until a file arrives. No localStorage key: the file lives in this state
// alone.

import { useMemo, useState } from 'react'
import { CalendarDays, ChevronDown, Download, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { parseIcs, type IcsEvent, type IcsParseResult, type IcsWhen } from '@/lib/ics'
import { cn } from '@/lib/utils'

const ICS_CAP_BYTES = 5 * 1024 ** 2

const SAMPLE = [
  'BEGIN:VCALENDAR',
  'PRODID:-//Sample//Course Planner 2.1//EN',
  'VERSION:2.0',
  'METHOD:PUBLISH',
  'X-WR-CALNAME:Sample: Course Schedule',
  'X-WR-TIMEZONE:Asia/Kolkata',
  'BEGIN:VEVENT',
  'UID:lecture-01@sample',
  'SUMMARY:Lecture 1: Introduction',
  'DTSTART;TZID=Asia/Kolkata:20270111T093000',
  'DTEND;TZID=Asia/Kolkata:20270111T104500',
  'LOCATION:Hall A',
  'DESCRIPTION:First session.\\nBring the printed syllabus.',
  'ORGANIZER;CN=Prof. Mehta:mailto:mehta@sample.edu',
  'BEGIN:VALARM',
  'TRIGGER:-PT15M',
  'ACTION:DISPLAY',
  'DESCRIPTION:Class in 15 minutes',
  'END:VALARM',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:lab-01@sample',
  'SUMMARY:Lab session',
  'DTSTART:20270113T140000Z',
  'DTEND:20270113T160000Z',
  'LOCATION:Lab 2',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:field-trip@sample',
  'SUMMARY:Field trip (whole day)',
  'DTSTART;VALUE=DATE:20270123',
  'DTEND;VALUE=DATE:20270124',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:tutorial@sample',
  'SUMMARY:Weekly tutorial',
  'DTSTART;TZID=Asia/Kolkata:20270115T153000',
  'DURATION:PT45M',
  'RRULE:FREQ=WEEKLY;BYDAY=FR;COUNT=8',
  'EXDATE;TZID=Asia/Kolkata:20270129T153000',
  'END:VEVENT',
  'BEGIN:VTODO',
  'UID:grade-set@sample',
  'SUMMARY:Publish the first problem set',
  'END:VTODO',
  'END:VCALENDAR',
].join('\r\n')

const fmtMonth = new Intl.DateTimeFormat('en-US', { month: 'short' })
const fmtDate = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
const fmtTime = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

/** One honest line per time value: the wall clock in the zone the file
 *  named, UTC when the value carried Z, as written when nothing applied,
 *  and the raw text with the reason when nothing parsed. */
function whenLine(w: IcsWhen | null, end: boolean): string {
  if (!w) return ''
  const suffix =
    w.zone && w.zone !== 'UTC'
      ? ` (${w.zone})`
      : w.zone === 'UTC'
        ? ' (UTC)'
        : w.floating
          ? ' (no zone named in the file)'
          : ''
  if (w.allDay) {
    if (end) return ''
    return `All day, ${fmtDate.format(new Date(w.instant?.getTime() ?? Date.UTC(w.wall.y, w.wall.mo - 1, w.wall.d)))}`
  }
  if (w.instant) {
    const shown = new Intl.DateTimeFormat('en-US', {
      timeZone: w.zone ?? undefined,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(w.instant)
    return `${shown}${suffix}`
  }
  return `${w.raw}${w.error ? ` (could not be read: ${w.error})` : ''}`
}

function eventTime(e: IcsEvent): string {
  const startLine = whenLine(e.start, false)
  if (!startLine) return 'No DTSTART in the file'
  const endLine = whenLine(e.end, true)
  if (endLine) {
    // Same day and same zone: show the start once, then just the clock time.
    const sameDay =
      e.start?.allDay === false &&
      e.end?.allDay === false &&
      !!e.start?.instant &&
      !!e.end?.instant &&
      e.start.zone === e.end.zone &&
      fmtDate.format(e.start.instant) === fmtDate.format(e.end.instant)
    if (sameDay && e.end?.instant) {
      const tail = e.start?.zone && e.start.zone !== 'UTC' ? ` (${e.start.zone})` : e.start?.zone === 'UTC' ? ' (UTC)' : ''
      return `${fmtDate.format(e.start!.instant!)}, ${fmtTime.format(e.start!.instant!)} to ${fmtTime.format(e.end.instant)}${tail}`
    }
    return `${startLine} to ${endLine}`
  }
  if (e.durationText) return `${startLine} · runs ${e.durationText}`
  return startLine
}

/** RFC 4180 quoting for the CSV export. */
function csvField(v: string | null | undefined): string {
  if (v === null || v === undefined) return ''
  if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`
  return v
}

function exportCsv(result: IcsParseResult): Blob {
  const head = ['summary', 'start', 'end', 'location', 'organizer', 'status', 'uid']
  const rows = result.events.map((e) =>
    [
      csvField(e.summary),
      csvField(e.start?.instant?.toISOString() ?? e.start?.raw ?? ''),
      csvField(e.end?.instant?.toISOString() ?? e.end?.raw ?? ''),
      csvField(e.location),
      csvField(e.organizer),
      csvField(e.status),
      csvField(e.uid),
    ].join(','),
  )
  return new Blob([[head.join(','), ...rows].join('\r\n')], { type: 'text/csv' })
}

export function IcsViewTool() {
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileSize, setFileSize] = useState(0)
  const [result, setResult] = useState<IcsParseResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState('')
  const [copied, setCopied] = useState(false)

  const runOn = (file: File) => {
    setError('')
    setBusy(true)
    const work = async () => {
      try {
        const text = await file.text()
        const parsed = parseIcs(text)
        setFileName(file.name)
        setFileSize(file.size)
        setResult(parsed)
        setFilter('')
      } catch {
        setError('The file could not be read as text. It may be binary or the browser refused the read.')
        setResult(null)
      } finally {
        setBusy(false)
      }
    }
    void work()
  }

  const onFiles = (files: File[]) => {
    const f = files[0]
    if (!f) return
    const looksIcs = f.name.toLowerCase().endsWith('.ics') || f.type === 'text/calendar'
    if (!looksIcs) {
      setError('That does not look like a calendar file. Drop an .ics (text/calendar) file.')
      return
    }
    if (f.size > ICS_CAP_BYTES) {
      setError(`That file is ${formatBytes(f.size)}; this page caps at 5 MB of calendar text, which is thousands of events. Split the file first.`)
      return
    }
    runOn(f)
  }

  const loadSample = () => {
    const file = new File([SAMPLE], 'sample-course-schedule.ics', { type: 'text/calendar' })
    runOn(file)
  }

  const reset = () => {
    setFileName(null)
    setFileSize(0)
    setResult(null)
    setError('')
    setBusy(false)
    setFilter('')
  }

  const filtered = useMemo(() => {
    if (!result) return []
    const q = filter.trim().toLowerCase()
    if (!q) return result.events
    return result.events.filter((e) =>
      `${e.summary ?? ''} ${e.location ?? ''} ${e.description ?? ''} ${e.organizer ?? ''}`.toLowerCase().includes(q),
    )
  }, [result, filter])

  const alarmTotal = result?.events.reduce((n, e) => n + e.alarmCount, 0) ?? 0
  const attendeeTotal = result?.events.reduce((n, e) => n + e.attendeeCount, 0) ?? 0
  const recurringCount = result?.events.filter((e) => e.rruleRaw).length ?? 0
  const overrideCount = result?.events.filter((e) => e.recurrenceId).length ?? 0

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        {!result && (
          <>
            <div data-testid="ics-view-dropzone">
              <DropZone
                onFiles={onFiles}
                accept=".ics,text/calendar"
                multiple={false}
                title="Drop a .ics calendar file"
                hint="Invitations, exported schedules, course calendars: read right here, nothing uploaded"
                promise="I'll unfold the file line by line, read every event in its own zone, and name anything that did not parse."
                chooseLabel="Choose an .ics file"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" className="h-11 sm:h-9" onClick={loadSample}>
                Try a sample calendar
              </Button>
            </div>
            {busy && (
              <p className="mt-3 flex items-center gap-2 text-[13px] text-muted-foreground" aria-live="polite">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> Reading…
              </p>
            )}
            {error && (
              <p role="alert" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {error}
              </p>
            )}
          </>
        )}

        {result && fileName && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate rounded-md border bg-muted/40 px-2.5 py-1 text-xs font-medium">{fileName}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{formatBytes(fileSize)}</span>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={reset}>
                <X className="size-4" aria-hidden="true" /> Open another file
              </Button>
            </div>

            {/* The calendar's own header, read from the file. */}
            <div className="mt-3 rounded-xl border p-4" data-testid="ics-view-summary">
              <p className="text-base font-semibold">{result.calendarName ?? 'Untitled calendar'}</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {result.prodId ? `${result.prodId.replace(/^-\//, '').replace(/\/\/$/, '')} · ` : ''}
                {result.method ? `METHOD ${result.method} · ` : ''}
                {result.calTimeZone ? `written for ${result.calTimeZone}` : 'no calendar-wide timezone declared'}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
                <span className="tabular-nums">
                  <span className="font-semibold">{result.events.length}</span> event{result.events.length === 1 ? '' : 's'}
                </span>
                {recurringCount > 0 && (
                  <span className="tabular-nums">
                    <span className="font-semibold">{recurringCount}</span> recurring series
                  </span>
                )}
                {overrideCount > 0 && (
                  <span className="tabular-nums">
                    <span className="font-semibold">{overrideCount}</span> single-date override{overrideCount === 1 ? '' : 's'}
                  </span>
                )}
                {alarmTotal > 0 && (
                  <span className="tabular-nums">
                    <span className="font-semibold">{alarmTotal}</span> reminder{alarmTotal === 1 ? '' : 's'} attached
                  </span>
                )}
                {attendeeTotal > 0 && (
                  <span className="tabular-nums">
                    <span className="font-semibold">{attendeeTotal}</span> invited guest{attendeeTotal === 1 ? '' : 's'} named
                  </span>
                )}
                {Object.entries(result.otherComponents).map(([comp, n]) => (
                  <span key={comp} className="tabular-nums">
                    <span className="font-semibold">{n}</span> {comp.toLowerCase().replace(/^v/, '')} item{n === 1 ? '' : 's'}
                  </span>
                ))}
              </div>
            </div>

            {/* The event list: filter box, then rows. */}
            <div className="mt-4 space-y-3" data-testid="ics-view-list">
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  type="search"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filter events by any word on the row…"
                  aria-label="Filter events"
                  className="h-10 w-full max-w-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 gap-1.5 bg-transparent sm:ml-auto"
                  onClick={() => {
                    if (!result) return
                    downloadBlob(exportCsv(result), `${(result.calendarName ?? 'calendar').replace(/[^\w-]+/g, '-').toLowerCase()}.csv`)
                  }}
                >
                  <Download className="size-4" aria-hidden="true" /> Export as CSV
                </Button>
              </div>

              {filtered.length === 0 ? (
                <p className="rounded-lg border border-dashed bg-muted/30 p-4 text-sm text-muted-foreground">
                  {result.events.length === 0
                    ? 'The file holds no VEVENT entries. Anything else it held is counted in the summary above.'
                    : `No event matches “${filter.trim()}”.`}
                </p>
              ) : (
                <ul className="max-h-[26rem] divide-y overflow-y-auto rounded-xl border" aria-label="Events, soonest first">
                  {filtered.map((e, i) => {
                    const start = e.start
                    const dayKey = start
                      ? start.instant
                        ? `${start.instant.getUTCFullYear()}-${start.instant.getUTCMonth() + 1}-${start.instant.getUTCDate()}`
                        : `${start.wall.y}-${start.wall.mo}-${start.wall.d}`
                      : 'none'
                    return (
                      <li key={(e.uid ?? `event-${i}`) + i} className="flex gap-3 p-3.5">
                        <div className="flex w-11 shrink-0 flex-col items-center justify-center rounded-lg border bg-muted/40 py-1.5" aria-hidden="true">
                          {start && start.allDay ? (
                            <span className="text-[10px] font-medium text-muted-foreground">all day</span>
                          ) : start && start.wall.d ? (
                            <>
                              <span className="text-base font-semibold leading-none tabular-nums">{start.wall.d}</span>
                              <span className="text-[10px] font-medium text-muted-foreground">
                                {start.wall.mo
                                  ? fmtMonth.format(new Date(Date.UTC(start.wall.y, start.wall.mo - 1, start.wall.d)))
                                  : ''}
                              </span>
                            </>
                          ) : (
                            <span className="text-[10px] font-medium text-muted-foreground">no date</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{e.summary ?? '(no SUMMARY in the file)'}</p>
                          <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{eventTime(e)}</p>
                          {e.recurrenceId && (
                            <p className="mt-1 text-[13px] text-amber-600 dark:text-amber-400">
                              Single-instance override of the {whenLine(e.recurrenceId, false)} occurrence: this row replaces that one date in its series.
                            </p>
                          )}
                          {e.rruleText && (
                            <p className="mt-1 text-[13px] text-muted-foreground">
                              {e.rruleText}
                              {e.exdateCount > 0 && ` ${e.exdateCount} date${e.exdateCount === 1 ? '' : 's'} explicitly skipped (EXDATE).`}
                              {' '}Rules are read here, not expanded: this is what the file claims, not a promise of every future date.
                            </p>
                          )}
                          {e.location && <p className="mt-1 text-[13px] text-muted-foreground">Where: {e.location}</p>}
                          {e.organizer && <p className="mt-1 text-[13px] text-muted-foreground">Organizer: {e.organizer}</p>}
                          {e.status && <p className="mt-1 text-[13px] text-muted-foreground">Status: {e.status}</p>}
                          {e.description && (
                            <details className="mt-1.5">
                              <summary className="flex cursor-pointer items-center gap-1 text-[13px] font-medium text-foreground/80 hover:text-foreground">
                                <ChevronDown className="size-3.5" aria-hidden="true" /> Notes
                              </summary>
                              <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-muted-foreground">{e.description}</p>
                            </details>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            {/* Warnings: everything that did not parse, named. */}
            {result.warnings.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
                <p className="text-sm font-semibold">{result.warnings.length} thing{result.warnings.length === 1 ? '' : 's'} this reader could not fully read:</p>
                <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-muted-foreground">
                  {result.warnings.map((w, i) => (
                    <li key={i} className={cn('flex gap-2')}>
                      <span aria-hidden="true">·</span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
              The file carried {result.totalLines} content lines
              {result.foldedLines > 0 ? `, of which ${result.foldedLines} were continuations folded onto their parents` : ''}
              . Times show in the zone each event names; the browser's own zone is never assumed.
            </p>

            <div className="mt-3 flex flex-wrap gap-3">
              <Button
                type="button"
                variant="outline"
                className="h-11 bg-transparent"
                onClick={() => {
                  if (!result) return
                  const text = [
                    `Calendar: ${result.calendarName ?? 'untitled'}`,
                    `Method: ${result.method ?? 'none'} | Producer: ${result.prodId ?? 'unknown'}`,
                    `Events: ${result.events.length}${recurringCount ? ` (${recurringCount} recurring series)` : ''}`,
                    '',
                    ...result.events.slice(0, 200).map((e) => `${whenLine(e.start, false)} | ${e.summary ?? '(untitled)'}${e.location ? ` | ${e.location}` : ''}`),
                  ].join('\n')
                  navigator.clipboard
                    .writeText(text)
                    .then(() => {
                      setCopied(true)
                      window.setTimeout(() => setCopied(false), 1600)
                    })
                    .catch(() => {})
                }}
              >
                {copied ? 'Copied' : 'Copy the event list'}
              </Button>
            </div>
          </>
        )}

        <PrivacyStrip detail="The file is read as text and parsed entirely in this tab; nothing uploads, nothing is stored, and there is no localStorage key. The sample is built into the page, never fetched." />
      </div>
    </div>
  )
}
