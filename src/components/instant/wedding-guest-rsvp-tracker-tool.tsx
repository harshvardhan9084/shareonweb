'use client'

// Guest RSVP Tracker — a fully client-side tool for managing a wedding guest
// list with RSVP statuses, table summaries, and CSV export. All data stays
// in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob, safeFilename } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Plus, Download, Trash2 } from 'lucide-react'

type RsvpStatus = 'invited' | 'yes' | 'no' | 'pending'
interface Guest { name: string; email: string; phone: string; table: string; status: RsvpStatus }

const DEFAULTS = { guests: [] as Guest[] }

const STATUS_ORDER: RsvpStatus[] = ['invited', 'yes', 'no', 'pending']
const STATUS_LABEL: Record<RsvpStatus, string> = { invited: 'Invited', yes: 'Yes', no: 'No', pending: 'Pending' }

export function WeddingGuestRsvpTrackerTool() {
  const [settings, set] = useToolSettings('wedding-guest-rsvp-tracker', DEFAULTS)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [table, setTable] = useState('')
  const [status, setStatus] = useState<RsvpStatus>('invited')
  const [filter, setFilter] = useState<RsvpStatus | 'all'>('all')

  const addGuest = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a guest name first.')
      return
    }
    const guest: Guest = { name: trimmed, email: email.trim(), phone: phone.trim(), table: table.trim(), status }
    set({ guests: [...settings.guests, guest] })
    setName(''); setEmail(''); setPhone(''); setTable(''); setStatus('invited')
  }, [name, email, phone, table, status, settings.guests, set])

  const toggleStatus = useCallback((idx: number) => {
    const g = settings.guests[idx]
    if (!g) return
    const next = STATUS_ORDER[(STATUS_ORDER.indexOf(g.status) + 1) % STATUS_ORDER.length]
    const updated = settings.guests.map((x, i) => i === idx ? { ...x, status: next } : x)
    set({ guests: updated })
  }, [settings.guests, set])

  const removeGuest = useCallback((idx: number) => {
    set({ guests: settings.guests.filter((_, i) => i !== idx) })
  }, [settings.guests, set])

  const exportCsv = useCallback(() => {
    if (settings.guests.length === 0) {
      toast.error('Add at least one guest first.')
      return
    }
    const header = 'Name,Email,Phone,Table,Status'
    const rows = settings.guests.map(g => [g.name, g.email, g.phone, g.table, STATUS_LABEL[g.status]].map(v => `"${v.replace(/"/g, '""')}"`).join(','))
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('wedding-guest-list.csv'))
  }, [settings.guests])

  const counts = {
    invited: settings.guests.filter(g => g.status === 'invited').length,
    yes: settings.guests.filter(g => g.status === 'yes').length,
    no: settings.guests.filter(g => g.status === 'no').length,
    pending: settings.guests.filter(g => g.status === 'pending').length,
    total: settings.guests.length
  }

  const tables = Array.from(new Set(settings.guests.map(g => g.table).filter(Boolean))).sort()
  const filteredGuests = filter === 'all' ? settings.guests : settings.guests.filter(g => g.status === filter)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your guest list never leaves your device." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Guest</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="guest-name">Name *</Label>
            <Input id="guest-name" value={name} onChange={e => setName(e.target.value)} placeholder="Jane Doe" className="min-h-11" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="guest-email">Email</Label>
              <Input id="guest-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="jane@example.com" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="guest-phone">Phone</Label>
              <Input id="guest-phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="555-0100" className="min-h-11" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="guest-table">Table</Label>
              <Input id="guest-table" value={table} onChange={e => setTable(e.target.value)} placeholder="Table 3" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="guest-status">Status</Label>
              <Select value={status} onValueChange={v => setStatus(v as RsvpStatus)}>
                <SelectTrigger id="guest-status" className="min-h-11 w-full">
                  <span>{STATUS_LABEL[status]}</span>
                </SelectTrigger>
              </Select>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={addGuest} className="min-h-11 flex-1">
              <Plus className="mr-2 h-4 w-4" /> Add Guest
            </Button>
            <Button variant="outline" onClick={exportCsv} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dashboard</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {(['total', 'invited', 'yes', 'no', 'pending'] as const).map(key => (
              <div key={key} className="rounded-md border bg-background p-3 text-center">
                <div className="text-2xl font-bold">{counts[key]}</div>
                <div className="text-xs text-muted-foreground capitalize">{key}</div>
              </div>
            ))}
          </div>
          <Separator />
          <div className="text-sm font-semibold">Per-Table Summary</div>
          {tables.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add guests with table assignments to see a summary.</p>
          ) : (
            <div className="space-y-1">
              {tables.map(t => {
                const tableGuests = settings.guests.filter(g => g.table === t)
                const yesCount = tableGuests.filter(g => g.status === 'yes').length
                return (
                  <div key={t} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                    <span className="font-medium">{t}</span>
                    <span className="text-muted-foreground">{yesCount} / {tableGuests.length} confirmed</span>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Guest Checklist</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant={filter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('all')} className="min-h-11">All ({counts.total})</Button>
            {STATUS_ORDER.map(s => (
              <Button key={s} variant={filter === s ? 'default' : 'outline'} size="sm" onClick={() => setFilter(s)} className="min-h-11">
                {STATUS_LABEL[s]} ({counts[s]})
              </Button>
            ))}
          </div>
          {filteredGuests.length === 0 ? (
            <p className="text-sm text-muted-foreground">No guests match this filter.</p>
          ) : (
            <div className="space-y-2">
              {filteredGuests.map((g, i) => {
                const originalIdx = settings.guests.indexOf(g)
                return (
                  <div key={i} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{g.name}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {[g.email, g.phone, g.table].filter(Boolean).join(' • ') || 'No contact info'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={g.status === 'yes' ? 'default' : g.status === 'no' ? 'destructive' : 'secondary'}>
                        {STATUS_LABEL[g.status]}
                      </Badge>
                      <Button variant="outline" size="sm" onClick={() => toggleStatus(originalIdx)} className="min-h-11">
                        Toggle
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => removeGuest(originalIdx)} className="min-h-11 text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
