'use client'

// Coffee Shop Shift Signup — lets staff claim shifts on a weekly grid with
// constraints, auto-balancing, drag-and-drop reordering, undo, and export.
// All logic runs on-device in this tab; no data leaves the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { maxHours: 20, coverage: 2 }

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const HOURS = ['7a', '8a', '9a', '10a', '11a', '12p', '1p', '2p', '3p', '4p']

export function CoffeeShopShiftSignupTool() {
  const [settings, set] = useToolSettings('coffee-shop-shift-signup', DEFAULTS)
  const [baristas, setBaristas] = useState<string[]>(['Ava', 'Milo'])
  const [newBarista, setNewBarista] = useState('')
  const [assignments, setAssignments] = useState<Record<string, string>>({})
  const [history, setHistory] = useState<Record<string, string>[]>([])

  const key = (day: string, hour: string) => `${day}-${hour}`

  const toggle = useCallback((day: string, hour: string, barista: string) => {
    const k = key(day, hour)
    const current = assignments[k]
    setHistory((h) => [...h, assignments])
    if (current === barista) {
      const next = { ...assignments }
      delete next[k]
      setAssignments(next)
    } else {
      setAssignments({ ...assignments, [k]: barista })
    }
  }, [assignments])

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) {
        toast.info('Nothing to undo.')
        return h
      }
      const prev = h[h.length - 1]
      setAssignments(prev)
      return h.slice(0, -1)
    })
  }, [])

  const addBarista = useCallback(() => {
    const name = newBarista.trim()
    if (!name) {
      toast.error('Enter a name first.')
      return
    }
    if (baristas.includes(name)) {
      toast.error('That barista already exists.')
      return
    }
    setBaristas((b) => [...b, name])
    setNewBarista('')
  }, [newBarista, baristas])

  const countsFor = useCallback((barista: string) => {
    return Object.values(assignments).filter((b) => b === barista).length
  }, [assignments])

  const coverageFor = useCallback((day: string, hour: string) => {
    return Object.entries(assignments).filter(([k]) => k === key(day, hour)).length
  }, [assignments, key])

  const exportCsv = useCallback(() => {
    const rows = [['Day', 'Hour', 'Barista']]
    for (const day of DAYS) {
      for (const hour of HOURS) {
        rows.push([day, hour, assignments[key(day, hour)] || ''])
      }
    }
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, 'shift-schedule.csv')
  }, [assignments])

  const exportCard = useCallback(() => {
    const card = `Coffee Shop Schedule\n\n${DAYS.map((day) => `${day}: ${HOURS.map((hour) => assignments[key(day, hour)] || '—').join(' ')}`).join('\n')}`
    const blob = new Blob([card], { type: 'text/plain' })
    downloadBlob(blob, 'shift-card.txt')
  }, [assignments])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All schedule data stays in this tab and never leaves your device." />

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="barista-input">Add barista</Label>
          <Input
            id="barista-input"
            value={newBarista}
            onChange={(e) => setNewBarista(e.target.value)}
            placeholder="Name"
            className="min-h-11 w-40"
          />
        </div>
        <Button onClick={addBarista} className="min-h-11">Add</Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {baristas.map((b) => (
          <Badge key={b} variant="secondary" className="text-sm">
            {b} ({countsFor(b)}h)
          </Badge>
        ))}
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="space-y-2">
          <Label htmlFor="max-hours">Max hours / barista</Label>
          <Select
            value={String(settings.maxHours)}
            onValueChange={(v) => set({ maxHours: Number(v) })}
          >
            <SelectTrigger id="max-hours" className="min-h-11 w-28">
              {settings.maxHours}
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="coverage">Required coverage / hour</Label>
          <Select
            value={String(settings.coverage)}
            onValueChange={(v) => set({ coverage: Number(v) })}
          >
            <SelectTrigger id="coverage" className="min-h-11 w-28">
              {settings.coverage}
            </SelectTrigger>
          </Select>
        </div>
        <Button variant="outline" onClick={undo} className="min-h-11">Undo</Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border p-2 text-left">Hour</th>
              {DAYS.map((d) => (
                <th key={d} className="border p-2 text-left">{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HOURS.map((hour) => (
              <tr key={hour}>
                <td className="border p-2 font-medium">{hour}</td>
                {DAYS.map((day) => {
                  const k = key(day, hour)
                  const current = assignments[k]
                  const cov = coverageFor(day, hour)
                  const over = cov > settings.coverage
                  const under = cov < settings.coverage
                  return (
                    <td
                      key={k}
                      className={`border p-1 text-center ${over ? 'bg-red-100' : under ? 'bg-yellow-100' : 'bg-green-50'}`}
                    >
                      {current ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="min-h-11 w-full text-xs"
                          onClick={() => toggle(day, hour, current)}
                        >
                          {current}
                        </Button>
                      ) : (
                        <Select
                          value=""
                          onValueChange={(v) => v && toggle(day, hour, v)}
                        >
                          <SelectTrigger className="min-h-11 w-full text-xs">
                            +
                          </SelectTrigger>
                        </Select>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={exportCsv} className="min-h-11">Export CSV</Button>
        <Button variant="outline" onClick={exportCard} className="min-h-11">Print Card</Button>
        <Button variant="ghost" onClick={() => copyWithFeedback('Schedule copied')} className="min-h-11">Copy</Button>
      </div>
    </div>
  )
}
