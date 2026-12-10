'use client'

// Payment Reminder Generator — the awkward email, written for you. A list of
// unpaid invoices; each generates a ready-to-send reminder in three tones
// (gentle / firm / final), as email (subject + body) or WhatsApp text, with
// copy buttons and prefilled mailto / wa.me links. Nothing is sent through a
// server — your mail or WhatsApp app does the sending.

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Copy, Check, Mail, MessageCircle, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { localYMD, PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

interface Invoice {
  id: string
  client: string
  email: string
  phone: string
  number: string
  amount: string
  dueDate: string
  sent: 'gentle' | 'firm' | 'final' | null // last tone sent (progress hint)
}

type Tone = 'gentle' | 'firm' | 'final'

const TONES: Array<{ id: Tone; label: string; hint: string }> = [
  { id: 'gentle', label: 'Gentle', hint: 'first nudge — assumes an oversight' },
  { id: 'firm', label: 'Firm', hint: 'second follow-up — names the delay' },
  { id: 'final', label: 'Final', hint: 'last notice — states next steps' },
]

const LS_KEY = 'sow-payment-reminder-v1'

const daysAgo = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return localYMD(d)
}

function load(): Invoice[] | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as { invoices?: unknown }
      if (Array.isArray(p.invoices)) {
        // Defensive loader (todo-tool pattern): keep only rows whose shape is
        // intact — a malformed row would poison the rendered cards and the
        // mailto / wa.me links. `sent` is coerced instead of dropped.
        const invoices: Invoice[] = []
        for (const e of p.invoices) {
          const inv = e as Invoice
          if (
            typeof e === 'object' && e !== null &&
            typeof inv.id === 'string' &&
            typeof inv.client === 'string' &&
            typeof inv.email === 'string' &&
            typeof inv.phone === 'string' &&
            typeof inv.number === 'string' &&
            typeof inv.amount === 'string' &&
            typeof inv.dueDate === 'string'
          ) {
            invoices.push({
              ...inv,
              sent: inv.sent === 'gentle' || inv.sent === 'firm' || inv.sent === 'final' ? inv.sent : null,
            })
          }
        }
        return invoices
      }
    }
  } catch {
    /* storage unavailable — start with the samples */
  }
  return null
}

// Sample rows for a first visit. The due dates stay '' on purpose: module
// scope runs at build time during prerender, so a daysAgo() call here would
// bake the build-day date into the static HTML. The device clock stamps the
// real dates after mount (see the effect in PaymentReminderTool); daysOverdue
// treats an empty date as "due today", which keeps the badge honest meanwhile.
const SAMPLE: Invoice[] = [
  { id: 's1', client: 'Sharma Textiles', email: 'accounts@sharmatextiles.in', phone: '919000000001', number: 'INV-014', amount: '45000', dueDate: '', sent: null },
  { id: 's2', client: 'Cafe Araku', email: 'owner@cafearaku.in', phone: '919000000002', number: 'INV-011', amount: '8000', dueDate: '', sent: 'gentle' },
  { id: 's3', client: 'FitFirst Gym', email: 'billing@fitfirst.in', phone: '919000000003', number: 'INV-008', amount: '18000', dueDate: '', sent: 'firm' },
]

// Day offsets (days overdue) for the sample rows — applied to the device
// clock in the mount effect inside the component, never at module scope.
const SAMPLE_DUE_DAYS_AGO = [6, 24, 45]

// Server snapshot: the empty register. SSR and the first client render agree
// on a clock-free empty list (todo-tool's EMPTY pattern); the sample rows
// arrive with the client snapshot after hydration.
const EMPTY: Invoice[] = []

let cache: Invoice[] | null = null
const listeners = new Set<() => void>()

function read(): Invoice[] {
  if (cache) return cache
  cache = load() ?? SAMPLE
  return cache
}

function write(next: Invoice[]) {
  // Keep the register bounded: the slice keeps the most recent 300 (new rows
  // are prepended), the same write-side cap the quotation tool applies.
  cache = next.slice(0, 300)
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify({ invoices: cache }))
  } catch {
    /* storage full or blocked — the tab still works, it just won't persist */
  }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Cross-tab 'storage' events are not free: notifying while the cache still
  // holds the old object makes getSnapshot return the same reference, so
  // useSyncExternalStore bails out and the other tab's write never renders
  // (the next local write would then silently overwrite it). Drop the cache
  // first — the next getSnapshot re-reads storage and returns a fresh object.
  const onStorage = () => {
    cache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function daysOverdue(due: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return 0
  const d = new Date(due + 'T00:00:00') // local midnight — never a UTC parse
  const now = new Date(todayYMD() + 'T00:00:00') // today from the local formatter
  return Math.max(0, Math.round((now.getTime() - d.getTime()) / 86400000))
}

function money(a: string): string {
  const n = Number(a)
  return Number.isFinite(n) && n > 0 ? n.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : a
}

function fmtDate(d: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return d
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** The message factory — three real tones, each with a different job. */
function message(inv: Invoice, tone: Tone): { subject: string; body: string } {
  const due = fmtDate(inv.dueDate)
  const days = daysOverdue(inv.dueDate)
  const n = inv.number || '(invoice)'
  const amt = money(inv.amount)
  const when = days > 0 ? `, due on ${due} — ${days} day${days === 1 ? '' : 's'} ago` : `, due on ${due}`
  if (tone === 'gentle') {
    return {
      subject: `Friendly reminder: invoice ${n}`,
      body: `Hi ${inv.client || 'there'},

Hope things are going well on your side. This is a small friendly reminder about invoice ${n} for ${amt}${when}.

If it is already processed, please ignore this note. If you need the invoice again, or anything to process it, just reply here and I will send it right over.

Thank you!`,
    }
  }
  if (tone === 'firm') {
    return {
      subject: `Follow-up: payment pending on invoice ${n}`,
      body: `Hi ${inv.client || 'there'},

Following up on invoice ${n} for ${amt}${when}. A gentle reminder went out earlier; the payment is still showing as pending on our side.

Could you let me know the expected payment date, or tell me if anything is blocking it? If the invoice needs to be re-raised or corrected, say the word and I will fix it the same day.

I would appreciate a confirmation by reply.

Thank you for the work so far.`,
    }
  }
  return {
    subject: `Final notice: invoice ${n} — payment overdue`,
    body: `Hi ${inv.client || 'there'},

This is a final reminder that invoice ${n} for ${amt}${when} remains unpaid despite earlier reminders.

Please arrange the payment within the next 7 days. If there is a dispute or a problem with the invoice, reply and let us resolve it now — otherwise, if the amount does not arrive by then, I will have to pause further work and consider the next steps available for recovering dues.

I have always valued working with you and would rather sort this out directly than let it escalate.

Regards`,
  }
}

/** mailto link — subject and body URL-encoded; commas are safe here. */
function mailto(inv: Invoice, tone: Tone): string {
  const m = message(inv, tone)
  return `mailto:${encodeURIComponent(inv.email)}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`
}

/** wa.me link — digits only; WhatsApp needs the country code form. */
function waLink(inv: Invoice, tone: Tone): string | null {
  const digits = inv.phone.replace(/\D/g, '')
  if (!digits) return null
  const m = message(inv, tone)
  return `https://wa.me/${digits}?text=${encodeURIComponent(m.body)}`
}

export function PaymentReminderTool() {
  // Server snapshot: the empty register (clock-free static HTML); the stored
  // or sample rows arrive with the client snapshot after hydration.
  const invoices = useSyncExternalStore(subscribe, read, () => EMPTY)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Invoice | null>(null)
  const [client, setClient] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [number, setNumber] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState(todayYMD())
  const [openTone, setOpenTone] = useState<string | null>(null) // `${invoiceId}:${tone}`
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  // One deferred mount probe: stamp the sample due dates from the device
  // clock, but only while the store still holds the untouched sample. Every
  // clock read lives here — after mount — so the prerendered HTML never
  // depends on the build day.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (read() === SAMPLE) {
        write(SAMPLE.map((inv, i) => ({ ...inv, dueDate: daysAgo(SAMPLE_DUE_DAYS_AGO[i] ?? 6) })))
      }
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const openForm = useCallback((inv?: Invoice) => {
    setEditing(inv ?? null)
    setClient(inv?.client ?? '')
    setEmail(inv?.email ?? '')
    setPhone(inv?.phone ?? '')
    setNumber(inv?.number ?? '')
    setAmount(inv?.amount ?? '')
    setDueDate(inv?.dueDate ?? todayYMD())
    setFormOpen(true)
  }, [])

  const submit = useCallback(() => {
    if (!client.trim()) return
    if (editing) {
      write(
        invoices.map((it) =>
          it.id === editing.id
            ? { ...it, client: client.trim(), email: email.trim(), phone: phone.trim(), number: number.trim(), amount: amount.trim(), dueDate }
            : it,
        ),
      )
    } else {
      write([
        { id: `p${Date.now().toString(36)}`, client: client.trim(), email: email.trim(), phone: phone.trim(), number: number.trim(), amount: amount.trim(), dueDate, sent: null },
        ...invoices,
      ])
    }
    setFormOpen(false)
  }, [client, email, phone, number, amount, dueDate, editing, invoices])

  const remove = useCallback(
    (id: string) => write(invoices.filter((it) => it.id !== id)),
    [invoices],
  )

  const markSent = useCallback(
    (id: string, tone: Tone) => write(invoices.map((it) => (it.id === id ? { ...it, sent: tone } : it))),
    [invoices],
  )

  const copy = useCallback(async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // clipboard denied (permissions, focus, non-secure context) — say so
      // instead of dying as an unhandled rejection with a dead click
      toast.error('Copy failed — select and copy manually')
      return
    }
    setCopiedKey(key)
    window.setTimeout(() => setCopiedKey(null), 1500)
  }, [])

  const sorted = useMemo(
    () => [...invoices].sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0)),
    [invoices],
  )

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" className="h-9 gap-1.5" onClick={() => openForm()}>
          <Plus className="size-4" aria-hidden="true" /> Add invoice
        </Button>
        <p className="text-xs text-muted-foreground">
          {invoices.length} invoice{invoices.length === 1 ? '' : 's'} · sorted by due date · the list stays in this browser
        </p>
      </div>

      {formOpen && (
        <div className="mt-4 rounded-xl border bg-card p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Label htmlFor="pr-client" className="text-xs font-medium text-muted-foreground">Client</Label>
              <Input id="pr-client" value={client} onChange={(e) => setClient(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit() }} placeholder="Sharma Textiles" className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="pr-number" className="text-xs font-medium text-muted-foreground">Invoice number</Label>
              <Input id="pr-number" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="INV-014" className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="pr-amount" className="text-xs font-medium text-muted-foreground">Amount</Label>
              <Input id="pr-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="45000" className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="pr-due" className="text-xs font-medium text-muted-foreground">Due date</Label>
              <Input id="pr-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="pr-email" className="text-xs font-medium text-muted-foreground">Email (for the mailto link)</Label>
              <Input id="pr-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="accounts@client.in" className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="pr-phone" className="text-xs font-medium text-muted-foreground">WhatsApp (with country code)</Label>
              <Input id="pr-phone" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="919000000000" className="mt-1.5" />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" className="h-9" onClick={submit} disabled={!client.trim()}>
              {editing ? 'Save invoice' : 'Add invoice'}
            </Button>
            <Button size="sm" variant="ghost" className="h-9" onClick={() => setFormOpen(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {/* --------------------------------------------------- the invoices */}
      <div className="mt-4 space-y-4">
        {sorted.length === 0 && (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No invoices tracked yet. Add one above and the reminders write themselves.
          </p>
        )}
        {sorted.map((inv) => {
          const days = daysOverdue(inv.dueDate)
          return (
            <div key={inv.id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <p className="text-sm font-semibold">{inv.client || 'Unnamed client'}</p>
                {inv.number && <span className="font-mono text-xs text-muted-foreground">{inv.number}</span>}
                <span className="text-sm font-semibold">{money(inv.amount)}</span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                    days === 0
                      ? 'bg-muted text-muted-foreground'
                      : days <= 7
                        ? 'bg-amber-500/15 text-amber-800'
                        : 'bg-destructive/10 text-destructive',
                  )}
                >
                  due {fmtDate(inv.dueDate)} · {days === 0 ? 'due today' : `${days} day${days === 1 ? '' : 's'} overdue`}
                </span>
                {inv.sent && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                    last sent: {inv.sent}
                  </span>
                )}
                <Button size="sm" variant="ghost" className="ml-auto size-9 p-0 text-muted-foreground hover:text-destructive" onClick={() => remove(inv.id)} aria-label={`Remove invoice ${inv.number || inv.client}`}>
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {TONES.map((t) => (
                  <Button
                    key={t.id}
                    size="sm"
                    variant={openTone === `${inv.id}:${t.id}` ? 'default' : 'outline'}
                    className="h-8"
                    onClick={() => setOpenTone(openTone === `${inv.id}:${t.id}` ? null : `${inv.id}:${t.id}`)}
                    aria-expanded={openTone === `${inv.id}:${t.id}`}
                  >
                    {t.label}
                  </Button>
                ))}
                <Button size="sm" variant="ghost" className="h-8" onClick={() => openForm(inv)}>
                  Edit details
                </Button>
              </div>

              {TONES.map((t) => {
                if (openTone !== `${inv.id}:${t.id}`) return null
                const m = message(inv, t.id)
                const key = `${inv.id}:${t.id}`
                const wa = waLink(inv, t.id)
                return (
                  <div key={t.id} className="mt-3 rounded-lg border bg-background p-3">
                    <p className="text-xs text-muted-foreground">{t.hint}</p>
                    <p className="mt-1.5 text-xs font-medium">Subject: {m.subject}</p>
                    <pre className="mt-1.5 whitespace-pre-wrap font-sans text-sm leading-relaxed">{m.body}</pre>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => void copy(key, `${m.subject}\n\n${m.body}`)}>
                        {copiedKey === key ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                        {copiedKey === key ? 'Copied' : 'Copy message'}
                      </Button>
                      {inv.email && (
                        <Button size="sm" variant="outline" className="h-9 gap-1.5" asChild>
                          <a href={mailto(inv, t.id)} onClick={() => markSent(inv.id, t.id)}>
                            <Mail className="size-4" aria-hidden="true" /> Open in mail
                          </a>
                        </Button>
                      )}
                      {wa && (
                        <Button size="sm" variant="outline" className="h-9 gap-1.5" asChild>
                          <a href={wa} target="_blank" rel="noreferrer" onClick={() => markSent(inv.id, t.id)}>
                            <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp
                          </a>
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-9" onClick={() => markSent(inv.id, t.id)}>
                        Mark {t.label} as sent
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      {invoices.length > 0 && (
        <div className="mt-3 flex justify-end">
          <TwoStepClear
            question="Erase every invoice from this list?"
            onErase={() => write([])}
            testId="pr-clear-all"
          />
        </div>
      )}

      <PrivacyStrip detail="The invoice list lives in this browser's localStorage and the messages are composed right here — nothing is sent through a server. The mail and WhatsApp links open your own apps with the text prefilled." />
    </div>
  )
}
