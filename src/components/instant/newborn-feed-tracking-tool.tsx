'use client'

// Newborn Feed Tracker — logs feeding sessions with type, time, duration, amount or side,
// and notes. Keeps a 24-hour rolling timeline with daily averages and a 4-hour gap warning.
// All data is stored locally in this browser tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { Trash2 } from 'lucide-react'

const DEFAULTS = { feeds: [] as Feed[] }

interface Feed {
  id: string
  type: 'bottle' | 'breast'
  timestamp: number
  durationMin: number
  amount?: number
  side?: 'left' | 'right' | 'both'
  notes?: string
}

function todayYMD(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function safeFilename(name: string, fallback = 'file'): string {
  const clean = name.replace(/[^a-z0-9-_]/gi, '_').replace(/_+/g, '_').replace(/^_|_$/g, '')
  return clean || fallback
}

export function NewbornFeedTrackingTool() {
  const [settings, set] = useToolSettings('newborn-feed-tracking', DEFAULTS)
  const [type, setType] = useState<'bottle' | 'breast'>('bottle')
  const [time, setTime] = useState(() => new Date().toISOString().slice(0, 16))
  const [duration, setDuration] = useState('20')
  const [amount, setAmount] = useState('')
  const [side, setSide] = useState<'left' | 'right' | 'both'>('left')
  const [notes, setNotes] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'bottle' | 'breast'>('all')

  const addFeed = useCallback(() => {
    const ts = new Date(time).getTime()
    if (Number.isNaN(ts)) {
      toast.error('Pick a valid start time.')
      return
    }
    const dur = Number(duration)
    if (!Number.isFinite(dur) || dur < 0) {
      toast.error('Duration must be a positive number.')
      return
    }
    if (type === 'bottle') {
      const amt = Number(amount)
      if (!Number.isFinite(amt) || amt <= 0) {
        toast.error('Enter a bottle amount greater than 0.')
        return
      }
      const feed: Feed = { id: crypto.randomUUID(), type, timestamp: ts, durationMin: dur, amount: amt, notes: notes.trim() || undefined }
      set({ feeds: [...settings.feeds, feed] })
    } else {
      const feed: Feed = { id: crypto.randomUUID(), type, timestamp: ts, durationMin: dur, side, notes: notes.trim() || undefined }
      set({ feeds: [...settings.feeds, feed] })
    }
    setNotes('')
    setDuration('20')
    setAmount('')
    toast.success('Feed logged.')
  }, [time, duration, amount, type, side, notes, settings.feeds, set])

  const deleteFeed = useCallback((id: string) => {
    set({ feeds: settings.feeds.filter((f) => f.id !== id) })
  }, [settings.feeds, set])

  const timeline = useMemo(() => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000
    return settings.feeds
      .filter((f) => f.timestamp >= cutoff)
      .sort((a, b) => b.timestamp - a.timestamp)
  }, [settings.feeds])

  const lastFeed = useMemo(() => {
    if (settings.feeds.length === 0) return null
    return [...settings.feeds].sort((a, b) => b.timestamp - a.timestamp)[0]
  }, [settings.feeds])

  const gapWarning = useMemo(() => {
    if (!lastFeed) return false
    const hours = (Date.now() - lastFeed.timestamp) / (1000 * 60 * 60)
    return hours > 4
  }, [lastFeed])

  const dailyAverages = useMemo(() => {
    const byDay: Record<string, { count: number; totalMin: number; totalAmount: number }> = {}
    for (const f of settings.feeds) {
      const day = todayYMD(new Date(f.timestamp))
      if (!byDay[day]) byDay[day] = { count: 0, totalMin: 0, totalAmount: 0 }
      byDay[day].count++
      byDay[day].totalMin += f.durationMin
      if (f.amount) byDay[day].totalAmount += f.amount
    }
    return Object.entries(byDay).map(([day, d]) => ({
      day,
      avgMin: Math.round(d.totalMin / d.count),
      avgAmount: d.count > 0 && d.totalAmount > 0 ? Math.round(d.totalAmount / d.count) : null,
      count: d.count,
    })).sort((a, b) => b.day.localeCompare(a.day))
  }, [settings.feeds])

  const exportCsv = useCallback(() => {
    if (settings.feeds.length === 0) {
      toast.error('No feeds to export yet.')
      return
    }
    const rows = ['timestamp,type,amount,notes']
    for (const f of [...settings.feeds].sort((a, b) => a.timestamp - b.timestamp)) {
      const ts = new Date(f.timestamp).toISOString()
      const amt = f.amount !== undefined ? String(f.amount) : f.side || ''
      const note = (f.notes || '').replace(/,/g, ';')
      rows.push(`${ts},${f.type},${amt},${note}`)
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('newborn-feeds', 'newborn-feeds') + '.csv')
  }, [settings.feeds])

  const filteredTimeline = useMemo(() => {
    if (filterType === 'all') return timeline
    return timeline.filter((f) => f.type === filterType)
  }, [timeline, filterType])

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything stays on this device — no server, no account." />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Log a feed</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="feed-type">Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as 'bottle' | 'breast')}>
                <SelectTrigger id="feed-type" className="min-h-11">
                  <span>{type === 'bottle' ? 'Bottle' : 'Breast'}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bottle">Bottle</SelectItem>
                  <SelectItem value="breast">Breast</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="feed-time">Start time</Label>
              <Input id="feed-time" type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} className="min-h-11" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="feed-duration">Duration (minutes)</Label>
              <Input id="feed-duration" type="number" min="0" value={duration} onChange={(e) => setDuration(e.target.value)} className="min-h-11" />
            </div>
            {type === 'bottle' ? (
              <div className="space-y-2">
                <Label htmlFor="feed-amount">Amount (ml)</Label>
                <Input id="feed-amount" type="number" min="0" step="5" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 90" className="min-h-11" />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="feed-side">Side</Label>
                <Select value={side} onValueChange={(v) => setSide(v as 'left' | 'right' | 'both')}>
                  <SelectTrigger id="feed-side" className="min-h-11">
                    <span>{side === 'left' ? 'Left' : side === 'right' ? 'Right' : 'Both'}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left">Left</SelectItem>
                    <SelectItem value="right">Right</SelectItem>
                    <SelectItem value="both">Both</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="feed-notes">Notes (optional)</Label>
            <Textarea id="feed-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. fussy, sleepy, etc." className="min-h-11" />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={addFeed} className="min-h-11 flex-1">Add feed</Button>
            <Button variant="outline" onClick={exportCsv} className="min-h-11">Export CSV</Button>
            <TwoStepClear
              question="Clear all feeds?"
              onErase={() => set({ feeds: [] })}
              trigger={<Button variant="outline">Clear all</Button>}
            />
          </div>
        </CardContent>
      </Card>

      {gapWarning && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
          It has been over 4 hours since the last feed — consider feeding if your baby shows hunger cues.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Last 24 hours</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select value={filterType} onValueChange={(v) => setFilterType(v as 'all' | 'bottle' | 'breast')}>
            <SelectTrigger className="min-h-11 w-full sm:w-48">
              <span>{filterType === 'all' ? 'All feeds' : filterType === 'bottle' ? 'Bottle only' : 'Breast only'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All feeds</SelectItem>
              <SelectItem value="bottle">Bottle only</SelectItem>
              <SelectItem value="breast">Breast only</SelectItem>
            </SelectContent>
          </Select>

          {filteredTimeline.length === 0 ? (
            <p className="text-sm text-muted-foreground">No feeds in the last 24 hours.</p>
          ) : (
            <div className="space-y-2">
              {filteredTimeline.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium">{formatTime(f.timestamp)}</div>
                    <div className="text-muted-foreground">
                      {f.type === 'bottle' ? `${f.amount} ml` : `Breast — ${f.side}`} · {f.durationMin} min
                    </div>
                    {f.notes && <div className="truncate text-muted-foreground">{f.notes}</div>}
                  </div>
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => deleteFeed(f.id)} aria-label="Delete feed">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Daily averages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {dailyAverages.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet.</p>
          ) : (
            dailyAverages.slice(0, 7).map((d) => (
              <div key={d.day} className="flex items-center justify-between text-sm">
                <span className="font-medium">{d.day}</span>
                <span className="text-muted-foreground">
                  {d.count} feed{d.count === 1 ? '' : 's'} · avg {d.avgMin} min
                  {d.avgAmount !== null ? ` · avg ${d.avgAmount} ml` : ''}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}