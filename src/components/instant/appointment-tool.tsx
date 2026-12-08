'use client'

// Appointment Scheduler — services with durations, a slot grid for any date,
// bookings that turn into .ics files and Google Calendar links. Working hours
// and bookings are wall-clock times read in ONE timezone — auto-detected from
// the device by default, or an explicitly picked zone (persisted). Freelancers
// send slots to clients; the client's calendar app does the reminding. Every
// service, booking and working hour lives in localStorage on this device.

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Plus, Trash2, Download, Copy, Check, CalendarPlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, localYMD, PrivacyStrip } from '@/components/instant/instant-kit'

interface Service { id: string; name: string; minutes: number }

interface Booking {
  id: string
  date: string // YYYY-MM-DD
  start: string // HH:MM
  minutes: number
  title: string
  client: string
  place: string
  createdAt: number
}

const LS_KEY = 'sow-appt-v1'

interface Stored { services: Service[]; bookings: Booking[]; start: string; end: string; buffer: number; tz: string }

const DEFAULTS: Stored = {
  services: [
    { id: 's-1', name: 'Consultation call', minutes: 30 },
    { id: 's-2', name: 'Client meeting', minutes: 60 },
  ],
  bookings: [],
  start: '10:00',
  end: '18:00',
  buffer: 0,
  tz: '', // '' = Auto — the device's own zone interprets every wall time
}

/** Common zones offered in the explicit selector; any IANA zone also works by
 *  being the device default. Order roughly west→east for a sane dropdown. */
const COMMON_ZONES = [
  'UTC',
  'America/Los_Angeles',
  'America/New_York',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
]

function zoneIsValid(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

/** The device zone, or '' when Intl withholds it. Only called client-side. */
function deviceZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  } catch {
    return ''
  }
}

/** Buffer is stored in minutes (0–120); anything else falls back to 0. */
function clampBuffer(v: unknown): number {
  const n = typeof v === 'number' ? Math.round(v) : Number.NaN
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 120) : 0
}

function loadAppt(): Stored | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Stored
      if (Array.isArray(p.services) && Array.isArray(p.bookings)) {
        // Older payloads predate `buffer`/`tz` — normalize rather than trust.
        const tz = typeof p.tz === 'string' && zoneIsValid(p.tz) ? p.tz : ''
        return { ...p, buffer: clampBuffer(p.buffer), tz }
      }
    }
  } catch {
    /* ignore */
  }
  return null
}

// Same house store shape as the checklist: server snapshot is the default
// setup (SSR and a fresh client agree), the client snapshot reads real
// storage after hydration, mutations write through and notify. Cross-tab
// 'storage' events drop the cache before notifying (see subscribeAppt) so
// the next read re-parses the other tab's write, and the booking log is
// capped on write — newest-first, so the 300 most recent survive.
let apptCache: Stored | null = null
const apptListeners = new Set<() => void>()

function readAppt(): Stored {
  if (apptCache) return apptCache
  apptCache = loadAppt() ?? DEFAULTS
  return apptCache
}

/** Newest-first booking log cap — the same bound-per-key guard
 *  quotation-tool applies to its saved quotes. */
const MAX_BOOKINGS = 300

function writeAppt(next: Stored) {
  apptCache = { ...next, bookings: next.bookings.slice(0, MAX_BOOKINGS) }
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(apptCache))
  } catch {
    /* ignore */
  }
  for (const l of apptListeners) l()
}

function subscribeAppt(listener: () => void) {
  apptListeners.add(listener)
  // A 'storage' event reaches this tab only when ANOTHER tab wrote the key:
  // invalidate the cache so getSnapshot does a fresh read, then notify.
  const onStorage = () => {
    apptCache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    apptListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function hmToMin(hm: string): number {
  const [h, m] = hm.split(':').map(Number)
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0)
}

function minToHm(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** .ics timestamp, floating local time (no Z): with the default Auto zone,
 *  every calendar app imports it into the device's own timezone, which is
 *  what the freelancer means. With an explicit zone the stamps become UTC
 *  (icsStampUtc) instead — see utcForWall. */
function icsStamp(date: string, hm: string): string {
  return `${date.replace(/-/g, '')}T${hm.replace(':', '')}00`
}

function gcalStamp(date: string, hm: string): string {
  return `${date.replace(/-/g, '')}T${hm.replace(':', '')}00`
}

/** The UTC instant equal to wall time `hm` on `date` inside zone `tz`.
 *  Trick: parse the wall time as if it were UTC, ask the zone what it would
 *  print for that instant, and subtract the resulting offset — one pass is
 *  exact for every date except an exact DST-jump second. Doing this PER EVENT
 *  DATE (not once per zone) is what keeps daylight-saving honest. */
function utcForWall(date: string, hm: string, tz: string): number {
  const asIfUtc = Date.parse(`${date}T${hm}:00Z`)
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const part = (type: string) => Number(dtf.formatToParts(new Date(asIfUtc)).find((p) => p.type === type)?.value)
  const wallAsUtc = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'), part('second'))
  return asIfUtc - (wallAsUtc - asIfUtc)
}

/** .ics timestamp pinned to UTC (…Z) — unambiguous everywhere, used when an
 *  explicit zone is selected. */
function icsStampUtc(date: string, hm: string, tz: string): string {
  return new Date(utcForWall(date, hm, tz)).toISOString().replace(/[-:]/g, '').replace('\.000', '')
}

/** Zone's short name (IST, GMT+4…) for labels; falls back to the zone id. */
function zoneShort(tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date())
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? tz
  } catch {
    return tz
  }
}

function prettyDate(date: string): string {
  const d = new Date(`${date}T12:00:00`)
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

function icsFor(b: Booking, tz: string): string {
  const explicit = tz !== ''
  const end = minToHm(hmToMin(b.start) + b.minutes)
  const dtStart = explicit ? icsStampUtc(b.date, b.start, tz) : icsStamp(b.date, b.start)
  const dtEnd = explicit ? icsStampUtc(b.date, end, tz) : icsStamp(b.date, end)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ShareOnWeb//Appointment Scheduler//EN',
    'BEGIN:VEVENT',
    `UID:${b.id}@shareonweb.vercel.app`,
    `DTSTAMP:${dtStart}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${b.title.replace(/\n/g, ' ')}`,
    `DESCRIPTION:Booked with ${b.client || 'client'} via ShareOnWeb${explicit ? `. Times are ${tz} wall time, exported as UTC.` : ''}`,
    `LOCATION:${b.place.replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  return lines
}

function gcalUrl(b: Booking, tz: string): string {
  const start = hmToMin(b.start)
  const end = start + b.minutes
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: b.title,
    dates: `${gcalStamp(b.date, b.start)}/${gcalStamp(b.date, minToHm(end))}`,
    details: `Booked with ${b.client || 'client'} via ShareOnWeb`,
    location: b.place,
  })
  // Explicit zone: the naive wall times stay the same, but &ctz tells Google
  // to interpret them in that zone instead of the viewer's calendar zone.
  // Auto: no ctz — behaviour unchanged from before the selector existed.
  if (tz) params.set('ctz', tz)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

function inviteText(b: Booking, tz: string): string {
  const end = minToHm(hmToMin(b.start) + b.minutes)
  const zoneBit = tz ? ` (${tz} time)` : ''
  return [
    `Hi ${b.client || 'there'},`,
    '',
    `Confirming our ${b.title.toLowerCase()} on ${prettyDate(b.date)}, ${b.start}–${end}${zoneBit}.`,
    b.place ? `Where: ${b.place}` : '',
    '',
    'A calendar invite is attached — accept it and your calendar will do the reminding.',
  ].filter(Boolean).join('\n')
}

export function AppointmentTool() {
  const state = useSyncExternalStore(subscribeAppt, readAppt, () => DEFAULTS)
  const [svcName, setSvcName] = useState('')
  const [svcMin, setSvcMin] = useState('30')
  // Today comes from the device clock — keep both the selected date and the
  // input's min neutral until mount. A render-time new Date() (the old
  // toISOString helper) baked the build clock into the prerendered HTML and
  // gave non-UTC visitors the wrong min/default date.
  const [date, setDate] = useState('')
  const [today, setToday] = useState('')
  const [serviceId, setServiceId] = useState<string>('')
  const [client, setClient] = useState('')
  const [place, setPlace] = useState('')
  const [bookStart, setBookStart] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  // Device zone is read after mount so SSR and first paint agree (the server
  // may sit in a different zone than the browser). The read runs in a task
  // callback, not synchronously in the effect body — same pattern as the
  // house draft-restore effects.
  const [deviceTz, setDeviceTz] = useState('')
  useEffect(() => {
    const t = window.setTimeout(() => {
      const now = new Date()
      setDeviceTz(deviceZone())
      setDate(localYMD(now))
      setToday(localYMD(now))
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const tz = state.tz
  const tzAbbr = useMemo(() => (tz ? zoneShort(tz) : ''), [tz])
  const tzOptions = useMemo(
    () => (tz && !COMMON_ZONES.includes(tz) ? [tz, ...COMMON_ZONES] : COMMON_ZONES),
    [tz],
  )

  const service = state.services.find((s) => s.id === serviceId) ?? state.services[0]
  const buffer = state.buffer

  const slots = useMemo(() => {
    if (!service) return []
    const start = hmToMin(state.start || '10:00')
    const end = hmToMin(state.end || '18:00')
    // The buffer is breathing room kept free BETWEEN bookings, so it spaces
    // the grid out — but the last event of the day may still end exactly at
    // closing time, so only the event itself must fit inside the window.
    const step = Math.max(5, service.minutes + buffer)
    const out: string[] = []
    for (let t = start; t + service.minutes <= end; t += step) {
      out.push(minToHm(t))
    }
    return out
  }, [state, service, buffer])

  // A booking blocks more than its own slot: the padded range
  // [start − buffer, start + duration + buffer) is untouchable, which also
  // keeps a longer event from silently double-booking shorter slots.
  const bookedOn = useMemo(() => {
    const blocked = new Set<string>()
    for (const b of state.bookings) {
      if (b.date !== date) continue
      const from = hmToMin(b.start) - buffer
      const to = hmToMin(b.start) + b.minutes + buffer
      for (const t of slots) {
        const m = hmToMin(t)
        if (m >= from && m < to) blocked.add(t)
      }
    }
    return blocked
  }, [state, date, buffer, slots])

  const book = useCallback(() => {
    if (!service || !bookStart) return
    const b: Booking = {
      id: `b-${Date.now()}`,
      date: date || localYMD(new Date()), // click handler — the clock is safe here
      start: bookStart,
      minutes: service.minutes,
      title: service.name,
      client: client.trim(),
      place: place.trim(),
      createdAt: Date.now(),
    }
    writeAppt({ ...state, bookings: [b, ...state.bookings] })
    setBookStart(null)
    setClient('')
  }, [state, service, bookStart, date, client, place])

  const removeBooking = useCallback((id: string) => {
    const idx = state.bookings.findIndex((b) => b.id === id)
    if (idx < 0) return
    const removed = state.bookings[idx]
    writeAppt({ ...state, bookings: state.bookings.filter((b) => b.id !== id) })
    toast('Booking removed', {
      action: {
        label: 'Undo',
        onClick: () => {
          // Re-insert at the original index; if later edits shifted the list
          // the entry lands as close to it as the shorter list allows. The
          // array is an unordered set for everything this tool does with it.
          const cur = readAppt()
          if (cur.bookings.some((b) => b.id === removed.id)) return
          const bookings = [...cur.bookings]
          bookings.splice(Math.min(idx, bookings.length), 0, removed)
          writeAppt({ ...cur, bookings })
        },
      },
      duration: 6000,
    })
  }, [state])

  const addService = useCallback(() => {
    if (!svcName.trim()) return
    const minutes = Math.min(Math.max(Number(svcMin) || 30, 5), 600)
    const svc: Service = { id: `s-${Date.now()}`, name: svcName.trim(), minutes }
    writeAppt({ ...state, services: [...state.services, svc] })
    setServiceId(svc.id)
    setSvcName('')
    setSvcMin('30')
  }, [state, svcName, svcMin])

  const removeService = useCallback((id: string) => {
    const idx = state.services.findIndex((s) => s.id === id)
    if (idx < 0) return
    const removed = state.services[idx]
    const services = state.services.filter((s) => s.id !== id)
    writeAppt({ ...state, services })
    if (serviceId === id) setServiceId(services[0]?.id ?? '')
    toast('Service removed', {
      action: {
        label: 'Undo',
        onClick: () => {
          // Same restore rule as bookings: original index while it still fits.
          const cur = readAppt()
          if (cur.services.some((s) => s.id === removed.id)) return
          const next = [...cur.services]
          next.splice(Math.min(idx, next.length), 0, removed)
          writeAppt({ ...cur, services: next })
        },
      },
      duration: 6000,
    })
  }, [state, serviceId])

  const downloadAllIcs = useCallback(() => {
    const events = state.bookings.map((b) => icsFor(b, tz)).join('\r\n')
    const body = events
      .replace(/^BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:[^\r\n]+\r\n/, '')
      .replace(/END:VCALENDAR\r\n?$/, '')
    downloadBlob(
      new Blob([
        ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ShareOnWeb//Appointment Scheduler//EN', body, 'END:VCALENDAR'].join('\r\n'),
      ], { type: 'text/calendar' }),
      `appointments-${date}.ics`,
    )
  }, [state, date, tz])

  const copyInvite = useCallback(
    (b: Booking) => {
      void navigator.clipboard?.writeText(inviteText(b, tz)).then(
        () => {
          setCopied(b.id)
          window.setTimeout(() => setCopied(null), 1500)
        },
        () => toast.error('Copy failed — select and copy manually'),
      )
    },
    [tz],
  )

  const upcoming = [...state.bookings].sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))

  return (
    <div>
      {/* -------------------------------------------------- services bar */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Your services</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {state.services.map((s) => (
            <span
              key={s.id}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${
                s.id === service?.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-accent/60 text-foreground/80'
              }`}
            >
              <button type="button" onClick={() => setServiceId(s.id)} className="font-medium">
                {s.name} · {s.minutes}m
              </button>
              <button
                type="button"
                onClick={() => removeService(s.id)}
                aria-label={`Remove service ${s.name}`}
                className={s.id === service?.id ? 'text-primary-foreground/70 hover:text-primary-foreground' : 'text-muted-foreground hover:text-destructive'}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
          {state.services.length === 0 && (
            <p className="text-xs text-muted-foreground">No services yet — add one below.</p>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div className="w-44">
            <Label htmlFor="ap-svcname" className="text-xs font-medium text-muted-foreground">New service</Label>
            <Input id="ap-svcname" value={svcName} onChange={(e) => setSvcName(e.target.value)} placeholder="Consultation call" className="mt-1.5" />
          </div>
          <div className="w-24">
            <Label htmlFor="ap-svcmin" className="text-xs font-medium text-muted-foreground">Minutes</Label>
            <Input id="ap-svcmin" value={svcMin} onChange={(e) => setSvcMin(e.target.value)} inputMode="numeric" className="mt-1.5 font-mono" />
          </div>
          <Button size="sm" className="h-9 gap-1.5" onClick={addService} disabled={!svcName.trim()}>
            <Plus className="size-4" aria-hidden="true" /> Add
          </Button>
          <div className="flex items-end gap-2 sm:ml-auto">
            <div className="w-24">
              <Label htmlFor="ap-start" className="text-xs font-medium text-muted-foreground">Work from</Label>
              <Input id="ap-start" type="time" value={state.start} onChange={(e) => writeAppt({ ...state, start: e.target.value })} className="mt-1.5" />
            </div>
            <div className="w-24">
              <Label htmlFor="ap-end" className="text-xs font-medium text-muted-foreground">Work until</Label>
              <Input id="ap-end" type="time" value={state.end} onChange={(e) => writeAppt({ ...state, end: e.target.value })} className="mt-1.5" />
            </div>
            <div className="w-24">
              <Label htmlFor="ap-buffer" className="text-xs font-medium text-muted-foreground">Buffer (min)</Label>
              <Input
                id="ap-buffer"
                data-testid="appt-buffer"
                value={String(buffer)}
                onChange={(e) => writeAppt({ ...state, buffer: clampBuffer(Number(e.target.value) || 0) })}
                inputMode="numeric"
                aria-describedby="ap-buffer-hint"
                className="mt-1.5 font-mono"
              />
            </div>
            <div className="w-56">
              <Label htmlFor="ap-tz" className="text-xs font-medium text-muted-foreground">Timezone</Label>
              <select
                id="ap-tz"
                data-testid="appt-tz-select"
                value={tz}
                onChange={(e) => writeAppt({ ...state, tz: e.target.value })}
                aria-label="Timezone your working hours and bookings are read in"
                className="mt-1.5 h-10 w-full rounded-md border bg-background px-2 text-sm"
              >
                <option value="">{deviceTz ? `Auto (your device: ${deviceTz})` : 'Auto (your device timezone)'}</option>
                {tzOptions.map((z) => (
                  <option key={z} value={z}>
                    {z}
                    {z === deviceTz ? ' — your device' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------- slot picker */}
      <div className="mt-4 rounded-xl border bg-card p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="ap-date" className="text-xs font-medium text-muted-foreground">Date</Label>
            <Input id="ap-date" type="date" value={date} min={today || undefined} onChange={(e) => { setDate(e.target.value); setBookStart(null) }} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="ap-client" className="text-xs font-medium text-muted-foreground">Client name (optional)</Label>
            <Input id="ap-client" value={client} onChange={(e) => setClient(e.target.value)} placeholder="Priya" className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="ap-place" className="text-xs font-medium text-muted-foreground">Place / link (optional)</Label>
            <Input id="ap-place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Studio, or a meet link" className="mt-1.5" />
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {service
            ? date
              ? `Free ${service.name.toLowerCase()} slots on ${prettyDate(date)} — pick one, then press Book.`
              : `Free ${service.name.toLowerCase()} slots below — pick one, then press Book.`
            : 'Add a service first.'}
          {tz && (
            <span className="mt-1 block">
              Working hours are read in <strong>{tz}</strong>{tzAbbr ? ` (${tzAbbr})` : ''} — the numbers on the
              slots are {tz} wall times, not your device's. Switching to Auto reads them in your device's zone
              and reinterprets every existing booking the same way.
            </span>
          )}
          {service && buffer > 0 && (
            <span id="ap-buffer-hint" className="mt-1 block">
              A {buffer}-minute buffer is kept free between bookings — back-to-back slots are spaced
              {' '}{service.minutes + buffer} minutes apart, and each event's padded range blocks the slots around it.
            </span>
          )}
        </p>
        {slots.length > 0 && (
          <div className="mt-3 grid max-h-56 grid-cols-3 gap-1.5 overflow-y-auto sm:grid-cols-5 lg:grid-cols-8" role="listbox" aria-label="Available time slots">
            {slots.map((t) => {
              const taken = bookedOn.has(t)
              const chosen = bookStart === t
              return (
                <button
                  key={t}
                  type="button"
                  role="option"
                  aria-selected={chosen}
                  disabled={taken}
                  onClick={() => setBookStart(chosen ? null : t)}
                  className={`rounded-md border px-1 py-1.5 text-center font-mono text-xs transition-colors ${
                    taken
                      ? 'cursor-not-allowed border-dashed bg-muted/30 text-muted-foreground/50 line-through'
                      : chosen
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'bg-background hover:bg-accent'
                  }`}
                >
                  {t}{tzAbbr ? <span className="ml-0.5 text-[9px] tracking-tight">{tzAbbr}</span> : null}
                </button>
              )
            })}
          </div>
        )}
        {service && slots.length === 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            No slots fit in those hours — check the open/close times and the service length.
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" className="h-9 gap-1.5" onClick={book} disabled={!service || !bookStart}>
            <CalendarPlus className="size-4" aria-hidden="true" /> Book {bookStart ?? 'slot'}
          </Button>
          {bookedOn.size > 0 && (
            <span className="text-xs text-muted-foreground">{bookedOn.size} already booked on this date.</span>
          )}
        </div>
      </div>

      {/* -------------------------------------------------- the agenda */}
      <div className="mt-4 rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Agenda ({upcoming.length})</h2>
          {upcoming.length > 0 && (
            <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={downloadAllIcs}>
              <Download className="size-3.5" aria-hidden="true" /> All as .ics
            </Button>
          )}
        </div>
        <div className="mt-3 space-y-2">
          {upcoming.length === 0 && (
            <p className="text-xs text-muted-foreground">No bookings yet. Pick a slot above — the client gets the invite, your calendar gets the event.</p>
          )}
          {upcoming.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {prettyDate(b.date)} · <span className="font-mono">{b.start}</span>
                  {tzAbbr && <span className="ml-0.5 text-xs text-muted-foreground">{tzAbbr}</span>}
                  <span className="ml-1 text-xs text-muted-foreground">({b.minutes} min)</span>
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {b.title}{b.client ? ` · ${b.client}` : ''}{b.place ? ` · ${b.place}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={gcalUrl(b, tz)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-accent"
                >
                  Google Cal
                </a>
                <Button size="sm" variant="outline" className="h-9 gap-1.5 px-2.5 text-xs" onClick={() => downloadBlob(new Blob([icsFor(b, tz)], { type: 'text/calendar' }), `appointment-${b.date}-${b.start.replace(':', '')}.ics`)}>
                  .ics
                </Button>
                <Button size="sm" variant="ghost" className="h-9 gap-1.5 px-2 text-xs" onClick={() => copyInvite(b)}>
                  {copied === b.id ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                  {copied === b.id ? 'Copied' : 'Invite text'}
                </Button>
                <button
                  type="button"
                  onClick={() => removeBooking(b.id)}
                  aria-label={`Remove booking ${b.title} on ${b.date}`}
                  className="flex size-9 items-center justify-center rounded text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        What the Timezone select actually changes: slot and agenda labels gain the zone's short name;
        the .ics exports convert each event from {tz || 'the device zone'} wall time to UTC — computed with
        that zone's offset on the event's own date, so daylight saving is handled per booking — while Auto
        keeps the old floating-time .ics (the importing device's zone decides); Google Calendar links add
        &amp;ctz={tz || '(none in Auto)'} so Google reads the times in that zone; invite text names the zone.
        Bookings store plain wall times, so changing the zone reinterprets every existing booking in it.
      </p>

      <PrivacyStrip detail="Services, working hours and bookings live in this browser's localStorage on this device. The calendar links and .ics files are generated locally — no booking server, no client data sent anywhere." />
    </div>
  )
}
