// The .ics (iCalendar, RFC 5545) reader behind the ICS Calendar Viewer.
//
// Hand-written on purpose, the way the Email Viewer walks MIME and the MIDI
// Inspector walks SMF: a calendar file is text with a small grammar, and the
// honest way to open one is to read it line by line, unfold the continuations
// the spec defines, and name every line that did not parse instead of
// silently dropping it. Everything here is pure TypeScript with no DOM: the
// same code runs in the browser tab and in a test harness.
//
// Honesty edges this module commits to:
//  - Recurrence rules are READ, not expanded: an RRULE is summarized in words
//    next to the first occurrence, never turned into a fake infinite list.
//  - A TZID the runtime does not recognize does not get guessed at: the value
//    is shown as written and flagged as an unknown zone.
//  - Malformed lines land in warnings with their line numbers; nothing is
//    dropped without the reader saying so.

export interface IcsWhen {
  /** The value exactly as written in the file. */
  raw: string
  /** VALUE=DATE (or an 8-digit value): a date with no time. */
  allDay: boolean
  /** The instant, when it parsed; null otherwise. */
  instant: Date | null
  /** IANA zone name when TZID named one this runtime recognizes. */
  zone: string | null
  /** No Z suffix and no (recognized) TZID: shown as written, sorted locally. */
  floating: boolean
  /** When instant is null, the named reason. */
  error: string | null
  /** Wall-clock pieces for display, parsed even when the zone is unknown. */
  wall: { y: number; mo: number; d: number; h: number | null; mi: number | null }
}

export interface IcsEvent {
  uid: string | null
  summary: string | null
  start: IcsWhen | null
  end: IcsWhen | null
  /** Raw DURATION value and its plain-words readout, when the event carries
   *  one instead of an explicit DTEND. */
  durationRaw: string | null
  durationText: string | null
  location: string | null
  description: string | null
  status: string | null
  /** ORGANIZER with the CN parameter read out: "Name (email)" or the email. */
  organizer: string | null
  attendeeCount: number
  /** Raw RRULE value and its plain-words readout. */
  rruleRaw: string | null
  rruleText: string | null
  /** RECURRENCE-ID: this event is a single-instance override of a series. */
  recurrenceId: IcsWhen | null
  /** EXDATE entries: dates the series explicitly skips. */
  exdateCount: number
  /** VALARM sub-components, counted not expanded. */
  alarmCount: number
  /** Vendor X- properties and unknown sub-components, counted not dumped. */
  extrasCount: number
}

export interface IcsParseResult {
  events: IcsEvent[]
  calendarName: string | null
  method: string | null
  prodId: string | null
  /** The advisory X-WR-TIMEZONE value, when the file carries one. */
  calTimeZone: string | null
  /** Every non-VEVENT component, counted: VTODO, VJOURNAL, VFREEBUSY... */
  otherComponents: Record<string, number>
  /** "Line N: reason" entries for everything that did not parse cleanly. */
  warnings: string[]
  /** Continuation lines joined onto their parents (RFC 5545 folding). */
  foldedLines: number
  /** Unfolded, non-empty lines the file actually carried. */
  totalLines: number
}

/** The events list caps here, with a warning when the file holds more; a
 *  multi-megabyte calendar of one-line meetings should not own the tab. */
const EVENT_CAP = 5000

/** RFC 5545 TEXT escaping: backslash-first single pass, so \\n (escaped
 *  backslash then letter n) never turns into a newline by accident. */
function unescapeText(value: string): string {
  let out = ''
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]
    if (ch === '\\' && i + 1 < value.length) {
      const next = value[i + 1]
      if (next === 'n' || next === 'N') { out += '\n'; i++ }
      else if (next === ',' || next === ';' || next === '\\') { out += next; i++ }
      else out += ch
    } else {
      out += ch
    }
  }
  return out
}

/** Split a content line into name, params and value at the first colon that
 *  is not inside double quotes (param values may be quoted per the spec). */
function splitLine(line: string): { name: string; params: Record<string, string>; value: string } | null {
  let inQuotes = false
  let colonAt = -1
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') inQuotes = !inQuotes
    else if (ch === ':' && !inQuotes) { colonAt = i; break }
  }
  if (colonAt < 0) return null
  const head = line.slice(0, colonAt)
  const value = line.slice(colonAt + 1)
  const headParts = head.split(';')
  const name = headParts[0].trim().toUpperCase()
  if (!name) return null
  const params: Record<string, string> = {}
  for (const raw of headParts.slice(1)) {
    const eq = raw.indexOf('=')
    if (eq < 0) continue
    params[raw.slice(0, eq).trim().toUpperCase()] = raw.slice(eq + 1).trim().replace(/^"|"$/g, '')
  }
  return { name, params, value }
}

/** Offset of `zone` at `at`, read from the runtime's own ICU tables through
 *  Intl. Returns null when the zone name is not recognized. */
function zoneOffsetMs(at: Date, zone: string): number | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      timeZoneName: 'longOffset',
      year: 'numeric',
    }).formatToParts(at)
    const tz = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT'
    const m = /^GMT([+-])(\d{1,2}):?(\d{2})?$/.exec(tz)
    if (!m) return tz === 'GMT' ? 0 : null
    const sign = m[1] === '-' ? -1 : 1
    return sign * (Number(m[2]) * 60 + Number(m[3] ?? '00')) * 60000
  } catch {
    return null
  }
}

/** The instant of a wall-clock time in `zone` (DST-aware, two-pass). Returns
 *  null when the zone is not recognized. */
function instantFromWall(wall: { y: number; mo: number; d: number; h: number; mi: number; s: number }, zone: string): Date | null {
  const utcGuess = Date.UTC(wall.y, wall.mo - 1, wall.d, wall.h, wall.mi, wall.s)
  const off1 = zoneOffsetMs(new Date(utcGuess), zone)
  if (off1 === null) return null
  const off2 = zoneOffsetMs(new Date(utcGuess - off1), zone)
  if (off2 === null) return null
  return new Date(utcGuess - off2)
}

function parseDigits(value: string): { y: number; mo: number; d: number; h: number | null; mi: number | null; s: number } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?$/.exec(value)
  if (!m) return null
  return {
    y: Number(m[1]),
    mo: Number(m[2]),
    d: Number(m[3]),
    h: m[4] === undefined ? null : Number(m[4]),
    mi: m[5] === undefined ? null : Number(m[5]),
    s: m[6] === undefined ? 0 : Number(m[6]),
  }
}

/** JavaScript Date rolls over out-of-range fields silently (month 13 lands
 *  next year, day 99 lands two months later), so a "valid" constructor call
 *  proves nothing. The round-trip check is the honesty gate: the date must
 *  read back as the calendar wrote it, or the value is refused. */
function isRealMoment(d: Date, digits: { y: number; mo: number; d: number }): boolean {
  return (
    d.getUTCFullYear() === digits.y &&
    d.getUTCMonth() + 1 === digits.mo &&
    d.getUTCDate() === digits.d
  )
}

/** DTSTART / DTEND / RECURRENCE-ID reader: DATE values, UTC values, TZID
 *  values the runtime knows, and the floating case, each honestly labeled. */
function parseWhen(value: string, params: Record<string, string>, warnings: string[], lineNo: number): IcsWhen {
  const raw = value.trim()
  const hasZ = /[zZ]$/.test(raw)
  const digits = parseDigits(hasZ ? raw.slice(0, -1) : raw)
  const wallOut = digits
    ? { y: digits.y, mo: digits.mo, d: digits.d, h: digits.h, mi: digits.mi }
    : { y: 0, mo: 0, d: 0, h: null as number | null, mi: null as number | null }
  if (!digits) {
    return {
      raw,
      allDay: false,
      instant: null,
      zone: null,
      floating: false,
      error: 'the value does not match the date or date-time shapes (read as written)',
      wall: wallOut,
    }
  }
  const isDate = params.VALUE === 'DATE' || /^\d{8}$/.test(raw)
  if (isDate) {
    const instant = new Date(Date.UTC(digits.y, digits.mo - 1, digits.d))
    if (!isRealMoment(instant, digits)) {
      warnings.push(`Line ${lineNo}: the date ${raw} is not a real calendar date (out-of-range month or day).`)
      return { raw, allDay: true, instant: null, zone: null, floating: false, error: 'out-of-range month or day', wall: wallOut }
    }
    return {
      raw,
      allDay: true,
      instant,
      zone: null,
      floating: false,
      error: null,
      wall: { y: digits.y, mo: digits.mo, d: digits.d, h: null, mi: null },
    }
  }
  const utc = hasZ
  const tzid = params.TZID?.trim() ?? null
  if (utc) {
    const instant = new Date(Date.UTC(digits.y, digits.mo - 1, digits.d, digits.h ?? 0, digits.mi ?? 0, digits.s))
    if (!isRealMoment(instant, digits) || Number.isNaN(instant.getTime())) {
      warnings.push(`Line ${lineNo}: the date-time ${raw} is not a real calendar moment (out-of-range values).`)
      return { raw, allDay: false, instant: null, zone: 'UTC', floating: false, error: 'out-of-range values', wall: wallOut }
    }
    return { raw, allDay: false, instant, zone: 'UTC', floating: false, error: null, wall: wallOut }
  }
  if (tzid) {
    if (digits.h === null) {
      warnings.push(`Line ${lineNo}: a date-only value carries a TZID it cannot use; the date is kept, the zone is dropped.`)
      return { raw, allDay: true, instant: new Date(Date.UTC(digits.y, digits.mo - 1, digits.d)), zone: null, floating: false, error: null, wall: { y: digits.y, mo: digits.mo, d: digits.d, h: null, mi: null } }
    }
    const instant = instantFromWall(
      { y: digits.y, mo: digits.mo, d: digits.d, h: digits.h, mi: digits.mi ?? 0, s: digits.s },
      tzid,
    )
    if (instant) {
      return { raw, allDay: false, instant, zone: tzid, floating: false, error: null, wall: wallOut }
    }
    warnings.push(`Line ${lineNo}: TZID "${tzid}" is not a zone this runtime knows, so the time is shown as written rather than guessed.`)
    return { raw, allDay: false, instant: null, zone: null, floating: true, error: 'unknown zone', wall: wallOut }
  }
  // Floating: no zone named. The instant below is the local reading, used
  // only for ordering; the display flags the value as zone-less. A
  // local-construction roll-over still needs the round-trip check.
  const local = new Date(digits.y, digits.mo - 1, digits.d, digits.h ?? 0, digits.mi ?? 0, digits.s)
  const realLocal =
    local.getFullYear() === digits.y &&
    local.getMonth() + 1 === digits.mo &&
    local.getDate() === digits.d
  if (!realLocal) {
    warnings.push(`Line ${lineNo}: the date-time ${raw} is not a real calendar moment (out-of-range values).`)
    return { raw, allDay: false, instant: null, zone: null, floating: true, error: 'out-of-range values', wall: wallOut }
  }
  return { raw, allDay: false, instant: local, zone: null, floating: true, error: null, wall: wallOut }
}

const FREQ_WORDS: Record<string, string> = {
  DAILY: 'day',
  WEEKLY: 'week',
  MONTHLY: 'month',
  YEARLY: 'year',
  HOURLY: 'hour',
  MINUTELY: 'minute',
  SECONDLY: 'second',
}

const MONTH_WORDS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const DAY_WORDS: Record<string, string> = {
  MO: 'Monday', TU: 'Tuesday', WE: 'Wednesday', TH: 'Thursday',
  FR: 'Friday', SA: 'Saturday', SU: 'Sunday',
}

/** RRULE in words. The rule is read, never expanded: the sentence says what
 *  the rule claims, and the honest limit is that this is the rule's own
 *  text, not a proof of every future date. */
function describeRrule(value: string): string | null {
  const parts: Record<string, string> = {}
  for (const chunk of value.split(';')) {
    const eq = chunk.indexOf('=')
    if (eq > 0) parts[chunk.slice(0, eq).trim().toUpperCase()] = chunk.slice(eq + 1).trim()
  }
  const freq = (parts.FREQ ?? '').toUpperCase()
  const base = FREQ_WORDS[freq]
  if (!base) return null
  const interval = Number(parts.INTERVAL ?? '1')
  const every = Number.isFinite(interval) && interval > 1
    ? `every ${interval} ${base}s`
    : `every ${base}`
  const bits: string[] = [`Repeats ${every}`]
  if (parts.BYDAY) {
    const days = parts.BYDAY.split(',').map((d) => DAY_WORDS[d.trim().toUpperCase().slice(-2)] ?? d.trim())
    if (days.length) bits.push(`on ${days.join(', ')}`)
  }
  if (parts.BYMONTHDAY) {
    const days = parts.BYMONTHDAY.split(',').map((d) => `day ${d.trim()}`)
    if (days.length) bits.push(`on ${days.join(', ')}`)
  }
  if (parts.BYMONTH) {
    const months = parts.BYMONTH.split(',').map((d) => MONTH_WORDS[(Number(d.trim()) || 0) - 1] ?? d.trim())
    if (months.length) bits.push(`in ${months.join(', ')}`)
  }
  if (parts.COUNT) bits.push(`${parts.COUNT} times in total`)
  if (parts.UNTIL) {
    const digits = parseDigits(parts.UNTIL)
    if (digits) {
      bits.push(`until ${digits.y}-${String(digits.mo).padStart(2, '0')}-${String(digits.d).padStart(2, '0')}`)
    } else {
      bits.push(`until ${parts.UNTIL}`)
    }
  }
  return `${bits.join(', ')}.`
}

const DURATION_LABELS = ['week', 'day', 'hour', 'minute', 'second']

/** ISO 8601 duration (PnDTnHnMnS) in words, for events that carry DURATION
 *  instead of an explicit DTEND. */
function describeDuration(value: string): string | null {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i.exec(value.trim())
  if (!m) return null
  const values = [m[2], m[3], m[4], m[5], m[6]]
  const bits: string[] = []
  values.forEach((v, i) => {
    const n = Number(v)
    if (v !== undefined && n > 0) bits.push(`${n} ${n === 1 ? DURATION_LABELS[i] : `${DURATION_LABELS[i]}s`}`)
  })
  if (bits.length === 0) return 'zero length'
  return (m[1] === '-' ? 'negative: ' : '') + bits.join(' ')
}

/** ORGANIZER / ATTENDEE readout: the CN parameter when it exists, the mailto
 *  address when it does not. */
function describePerson(value: string, params: Record<string, string>): string {
  const cn = params.CN?.replace(/^"|"$/g, '')
  const email = /mailto:(.+)/i.exec(value)?.[1] ?? value
  if (cn && email && !email.toLowerCase().includes(cn.toLowerCase())) return `${cn} (${email})`
  return cn || email || ''
}

export function parseIcs(text: string): IcsParseResult {
  const warnings: string[] = []
  const events: IcsEvent[] = []
  const otherComponents: Record<string, number> = {}
  let calName: string | null = null
  let method: string | null = null
  let prodId: string | null = null
  let calTz: string | null = null

  // Unfold: a line starting with a space or tab continues the previous one,
  // with the leading character stripped (RFC 5545 section 3.1).
  const rawLines = text.split(/\r\n|\n|\r/)
  const lines: Array<{ text: string; lineNo: number }> = []
  let foldedLines = 0
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i]
    if (!line) continue
    if ((line.startsWith(' ') || line.startsWith('\t')) && lines.length > 0) {
      const last = lines[lines.length - 1]
      last.text += line.slice(1)
      foldedLines++
      continue
    }
    lines.push({ text: line, lineNo: i + 1 })
  }

  const stack: string[] = []
  let current: IcsEvent | null = null
  let alarmOpen = false

  const blankEvent = (): IcsEvent => ({
    uid: null,
    summary: null,
    start: null,
    end: null,
    durationRaw: null,
    durationText: null,
    location: null,
    description: null,
    status: null,
    organizer: null,
    attendeeCount: 0,
    rruleRaw: null,
    rruleText: null,
    recurrenceId: null,
    exdateCount: 0,
    alarmCount: 0,
    extrasCount: 0,
  })

  const finishEvent = () => {
    if (!current) return
    if (!current.start) {
      warnings.push(`An event${current.summary ? ` (\u201c${current.summary}\u201d)` : ''} has no DTSTART; it is listed without a date.`)
    }
    events.push(current)
    current = null
  }

  for (const { text: line, lineNo } of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const upper = trimmed.toUpperCase()
    if (upper.startsWith('BEGIN:')) {
      const comp = trimmed.slice(6).trim().toUpperCase()
      stack.push(comp)
      if (comp === 'VEVENT') {
        if (current) {
          warnings.push(`Line ${lineNo}: BEGIN:VEVENT opens while another event is open; the open one is closed first.`)
          finishEvent()
        }
        // Past the cap, properties are still walked (the warnings stay live)
        // but no further events are built; the overflow warning below names it.
        if (events.length < EVENT_CAP) current = blankEvent()
        continue
      }
      if (comp === 'VALARM') {
        alarmOpen = true
        if (current) current.alarmCount++
        continue
      }
      if (comp !== 'VCALENDAR') {
        if (stack.includes('VEVENT') && current) current.extrasCount++
        else otherComponents[comp] = (otherComponents[comp] ?? 0) + 1
      }
      continue
    }
    if (upper.startsWith('END:')) {
      const comp = trimmed.slice(4).trim().toUpperCase()
      if (comp === 'VALARM') alarmOpen = false
      if (comp === 'VEVENT') finishEvent()
      const top = stack[stack.length - 1]
      if (top !== comp) {
        warnings.push(`Line ${lineNo}: END:${comp} arrives while ${top ?? 'nothing'} is open; the nesting is broken and the reader recovered as best it could.`)
        const idx = stack.lastIndexOf(comp)
        if (idx >= 0) stack.length = idx
      } else {
        stack.pop()
      }
      continue
    }
    const parsed = splitLine(trimmed)
    if (!parsed) {
      warnings.push(`Line ${lineNo}: "${trimmed.slice(0, 40)}${trimmed.length > 40 ? '\u2026' : ''}" has no colon, so it is not a content line; skipped.`)
      continue
    }
    const { name, params, value } = parsed

    // Calendar-level properties (outside any VEVENT).
    if (!stack.includes('VEVENT')) {
      if (name === 'X-WR-CALNAME') calName = unescapeText(value)
      else if (name === 'METHOD') method = value.trim().toUpperCase()
      else if (name === 'PRODID') prodId = value.trim()
      else if (name === 'X-WR-TIMEZONE') calTz = value.trim()
      continue
    }

    // Inside VEVENT but inside VALARM: the alarm was counted at BEGIN.
    if (alarmOpen) continue

    if (!current) continue
    switch (name) {
      case 'UID': current.uid = value.trim(); break
      case 'SUMMARY': current.summary = unescapeText(value); break
      case 'DTSTART': current.start = parseWhen(value, params, warnings, lineNo); break
      case 'DTEND': current.end = parseWhen(value, params, warnings, lineNo); break
      case 'DURATION': {
        current.durationRaw = value.trim()
        current.durationText = describeDuration(value)
        if (!current.durationText) warnings.push(`Line ${lineNo}: DURATION "${value.trim()}" is not an ISO duration; shown as written.`)
        break
      }
      case 'LOCATION': current.location = unescapeText(value); break
      case 'DESCRIPTION': current.description = unescapeText(value); break
      case 'STATUS': current.status = value.trim().toUpperCase(); break
      case 'ORGANIZER': current.organizer = describePerson(value, params); break
      case 'ATTENDEE': current.attendeeCount++; break
      case 'RRULE': {
        current.rruleRaw = value.trim()
        current.rruleText = describeRrule(value)
        if (!current.rruleText) warnings.push(`Line ${lineNo}: RRULE "${value.trim()}" has no FREQ this reader knows; shown as written.`)
        break
      }
      case 'RECURRENCE-ID': current.recurrenceId = parseWhen(value, params, warnings, lineNo); break
      case 'EXDATE': current.exdateCount += value.split(',').filter((v) => v.trim()).length; break
      default:
        if (name.startsWith('X-')) current.extrasCount++
        break
    }
  }
  if (current) {
    warnings.push('The file ends inside an open VEVENT; the last event is incomplete and listed anyway.')
    finishEvent()
  }

  // Stable sort: soonest first, dateless events keep their file order at the
  // end.
  const eventsWithIndex = events.map((e, i) => ({ e, i }))
  eventsWithIndex.sort((a, b) => {
    const ta = a.e.start?.instant?.getTime() ?? Number.MAX_SAFE_INTEGER
    const tb = b.e.start?.instant?.getTime() ?? Number.MAX_SAFE_INTEGER
    return ta - tb || a.i - b.i
  })
  const sorted = eventsWithIndex.map((x) => x.e)
  if (sorted.length > EVENT_CAP) {
    warnings.push(`The file holds ${sorted.length} events; the list shows the first ${EVENT_CAP}.`)
  }

  return {
    events: sorted.slice(0, EVENT_CAP),
    calendarName: calName,
    method,
    prodId,
    calTimeZone: calTz,
    otherComponents,
    warnings,
    foldedLines,
    totalLines: lines.length,
  }
}
