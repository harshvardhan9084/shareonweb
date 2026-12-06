'use client'

// Appointment Scheduler — services with durations, a slot grid for any date,
// bookings that turn into .ics files and Google Calendar links. Freelancers
// send slots to clients; the client's calendar app does the reminding. Every
// service, booking and working hour lives in localStorage on this device.

import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { Plus, Trash2, Download, Copy, Check, CalendarPlus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'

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

interface Stored { services: Service[]; bookings: Booking[]; start: string; end: string; buffer: number }

const DEFAULTS: Stored = {
  services: [
    { id: 's-1', name: 'Consultation call', minutes: 30 },
    { id: 's-2', name: 'Client meeting', minutes: 60 },
  ],
  bookings: [],
  start: '10:00',
  end: '18:00',
  buffer: 0,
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
        // Older payloads predate `buffer` — normalize rather than trust them.
        return { ...p, buffer: clampBuffer(p.buffer) }
      }
    }
  } catch {
    /* ignore */
  }
  return null
}

// Same house store shape as the checklist: server snapshot is the default
// setup (SSR and a fresh client agree), the client snapshot reads real
// storage after hydration, mutations write through and notify.
let apptCache: Stored | null = null
const apptListeners = new Set<() => void>()

function readAppt(): Stored {
  if (apptCache) return apptCache
  apptCache = loadAppt() ?? DEFAULTS
  return apptCache
}

function writeAppt(next: Stored) {
  apptCache = next
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  for (const l of apptListeners) l()
}

function subscribeAppt(listener: () => void) {
  apptListeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    apptListeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

const today = () => new Date().toISOString().slice(0, 10)

function hmToMin(hm: string): number {
  const [h, m] = hm.split(':').map(Number)
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0)
}

function minToHm(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** .ics timestamp, floating local time (no Z): every calendar app imports it
 *  into the device's own timezone, which is what the freelancer means. */
function icsStamp(date: string, hm: string): string {
  return `${date.replace(/-/g, '')}T${hm.replace(':', '')}00`
}

function gcalStamp(date: string, hm: string): string {
  return `${date.replace(/-/g, '')}T${hm.replace(':', '')}00`
}

function prettyDate(date: string): string {
  const d = new Date(`${date}T12:00:00`)
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

function icsFor(b: Booking): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ShareOnWeb//Appointment Scheduler//EN',
    'BEGIN:VEVENT',
    `UID:${b.id}@shareonweb.vercel.app`,
    `DTSTAMP:${icsStamp(b.date, b.start)}`,
    `DTSTART:${icsStamp(b.date, b.start)}`,
    `DTEND:${icsStamp(b.date, minToHm(hmToMin(b.start) + b.minutes))}`,
    `SUMMARY:${b.title.replace(/\n/g, ' ')}`,
    `DESCRIPTION:Booked with ${b.client || 'client'} via ShareOnWeb`,
    `LOCATION:${b.place.replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  return lines
}

function gcalUrl(b: Booking): string {
  const start = hmToMin(b.start)
  const end = start + b.minutes
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: b.title,
    dates: `${gcalStamp(b.date, b.start)}/${gcalStamp(b.date, minToHm(end))}`,
    details: `Booked with ${b.client || 'client'} via ShareOnWeb`,
    location: b.place,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

function inviteText(b: Booking): string {
  const end = minToHm(hmToMin(b.start) + b.minutes)
  return [
    `Hi ${b.client || 'there'},`,
    '',
    `Confirming our ${b.title.toLowerCase()} on ${prettyDate(b.date)}, ${b.start}–${end}.`,
    b.place ? `Where: ${b.place}` : '',
    '',
    'A calendar invite is attached — accept it and your calendar will do the reminding.',
  ].filter(Boolean).join('\n')
}

export function AppointmentTool() {
  const state = useSyncExternalStore(subscribeAppt, readAppt, () => DEFAULTS)
  const [svcName, setSvcName] = useState('')
  const [svcMin, setSvcMin] = useState('30')
  const [date, setDate] = useState(today())
  const [serviceId, setServiceId] = useState<string>('')
  const [client, setClient] = useState('')
  const [place, setPlace] = useState('')
  const [bookStart, setBookStart] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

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
      date,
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
    writeAppt({ ...state, bookings: state.bookings.filter((b) => b.id !== id) })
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
    const services = state.services.filter((s) => s.id !== id)
    writeAppt({ ...state, services })
    if (serviceId === id) setServiceId(services[0]?.id ?? '')
  }, [state, serviceId])

  const downloadAllIcs = useCallback(() => {
    const events = state.bookings.map(icsFor).join('\r\n')
    const body = events
      .replace(/^BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:[^\r\n]+\r\n/, '')
      .replace(/END:VCALENDAR\r\n?$/, '')
    downloadBlob(
      new Blob([
        ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ShareOnWeb//Appointment Scheduler//EN', body, 'END:VCALENDAR'].join('\r\n'),
      ], { type: 'text/calendar' }),
      `appointments-${date}.ics`,
    )
  }, [state, date])

  const copyInvite = useCallback((b: Booking) => {
    void navigator.clipboard.writeText(inviteText(b))
    setCopied(b.id)
    window.setTimeout(() => setCopied(null), 1500)
  }, [])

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
          </div>
        </div>
      </div>

      {/* -------------------------------------------------- slot picker */}
      <div className="mt-4 rounded-xl border bg-card p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="ap-date" className="text-xs font-medium text-muted-foreground">Date</Label>
            <Input id="ap-date" type="date" value={date} min={today()} onChange={(e) => { setDate(e.target.value); setBookStart(null) }} className="mt-1.5" />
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
            ? `Free ${service.name.toLowerCase()} slots on ${prettyDate(date)} — pick one, then press Book.`
            : 'Add a service first.'}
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
                  {t}
                </button>
              )
            })}
          </div>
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
            <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={downloadAllIcs}>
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
                  <span className="ml-1 text-xs text-muted-foreground">({b.minutes} min)</span>
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {b.title}{b.client ? ` · ${b.client}` : ''}{b.place ? ` · ${b.place}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={gcalUrl(b)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-accent"
                >
                  Google Cal
                </a>
                <Button size="sm" variant="outline" className="h-8 gap-1.5 px-2.5 text-xs" onClick={() => downloadBlob(new Blob([icsFor(b)], { type: 'text/calendar' }), `appointment-${b.date}-${b.start.replace(':', '')}.ics`)}>
                  .ics
                </Button>
                <Button size="sm" variant="ghost" className="h-8 gap-1.5 px-2 text-xs" onClick={() => copyInvite(b)}>
                  {copied === b.id ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                  {copied === b.id ? 'Copied' : 'Invite text'}
                </Button>
                <button
                  type="button"
                  onClick={() => removeBooking(b.id)}
                  aria-label={`Remove booking ${b.title} on ${b.date}`}
                  className="rounded p-1.5 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <PrivacyStrip detail="Services, working hours and bookings live in this browser's localStorage on this device. The calendar links and .ics files are generated locally — no booking server, no client data sent anywhere." />
    </div>
  )
}
