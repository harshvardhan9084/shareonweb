'use client'

// Filter Change Tracker — a client-side tool to log filter changes for AC,
// water, and purifiers. Everything is stored in localStorage on this device.

import { useCallback, useState } from 'react'
import { Plus, Trash2, Download, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type FilterType = 'ac' | 'water' | 'purifier'
type FilterEntry = {
  id: number
  name: string
  type: FilterType
  lastChange: string
  intervalDays: number
}

export function FilterTrackerTool() {
  const [filters, setFilters] = useState<FilterEntry[]>([])
  const [name, setName] = useState('')
  const [type, setType] = useState<FilterType>('ac')
  const [lastChange, setLastChange] = useState(todayYMD())
  const [intervalDays, setIntervalDays] = useState('90')
  const [settings, setSettings] = useToolSettings('filter-tracker', {})

  const addFilter = useCallback(() => {
    const trimmed = name.trim().slice(0, 100)
    if (!trimmed) {
      toast.error('Give the filter a name.')
      return
    }
    const days = parseInt(intervalDays, 10)
    if (!days || days <= 0 || days > 3650) {
      toast.error('Interval must be between 1 and 3650 days.')
      return
    }
    if (!lastChange) {
      toast.error('Pick a last-change date.')
      return
    }
    const entry: FilterEntry = {
      id: Date.now(),
      name: trimmed,
      type,
      lastChange,
      intervalDays: days,
    }
    setFilters((prev) => [...prev, entry])
    setName('')
    setLastChange(todayYMD())
    setIntervalDays('90')
    toast.success('Filter added.')
  }, [name, type, lastChange, intervalDays])

  const removeFilter = useCallback((id: number) => {
    setFilters((prev) => prev.filter((f) => f.id !== id))
    toast.success('Filter removed.')
  }, [])

  const daysUntil = useCallback((entry: FilterEntry) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const due = new Date(entry.lastChange + 'T00:00:00')
    due.setDate(due.getDate() + entry.intervalDays)
    const diff = Math.floor((due.getTime() - today.getTime()) / 86400000)
    return diff
  }, [])

  const typeLabel = (t: FilterType) => (t === 'ac' ? 'AC' : t === 'water' ? 'Water' : 'Purifier')

  const exportText = useCallback(() => {
    const lines = filters.map((f) => {
      const d = daysUntil(f)
      const status = d < 0 ? `Overdue by ${Math.abs(d)} days` : d === 0 ? 'Due today' : `${d} days left`
      return `${f.name} (${typeLabel(f.type)}) — last changed ${f.lastChange}, every ${f.intervalDays} days — ${status}`
    })
    return lines.join('\n')
  }, [filters, daysUntil])

  const downloadList = useCallback(() => {
    if (!filters.length) {
      toast.error('Add a filter first.')
      return
    }
    const text = exportText()
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('filter-tracker-export.txt'))
  }, [filters, exportText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs on this device. Your filters stay in your browser." />
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="filter-name">Filter name</Label>
              <Input
                id="filter-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Living room AC"
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="filter-type">Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as FilterType)}>
                <option value="ac">AC</option>
                <option value="water">Water</option>
                <option value="purifier">Purifier</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="last-change">Last changed</Label>
              <Input
                id="last-change"
                type="date"
                value={lastChange}
                onChange={(e) => setLastChange(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="interval-days">Replacement interval (days)</Label>
              <Input
                id="interval-days"
                type="number"
                min="1"
                max="3650"
                value={intervalDays}
                onChange={(e) => setIntervalDays(e.target.value)}
                className="min-h-11"
              />
            </div>
          </div>
          <Button onClick={addFilter} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add filter
          </Button>
        </CardContent>
      </Card>

      {filters.length > 0 && (
        <div className="space-y-3">
          {filters.map((f) => {
            const days = daysUntil(f)
            const overdue = days < 0
            const dueToday = days === 0
            const status = overdue ? `Overdue by ${Math.abs(days)} days` : dueToday ? 'Due today' : `${days} days left`
            return (
              <Card key={f.id}>
                <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{f.name}</span>
                      <Badge variant="outline">{typeLabel(f.type)}</Badge>
                      {overdue && <Badge variant="destructive">Overdue</Badge>}
                      {dueToday && <Badge>Due today</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Last changed {f.lastChange} · every {f.intervalDays} days
                    </p>
                    <p className="text-sm">{status}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className="min-h-11 min-w-11"
                    onClick={() => removeFilter(f.id)}
                    aria-label={`Remove ${f.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {filters.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" className="min-h-11 flex-1" onClick={() => copyWithFeedback(exportText())}>
            <Check className="mr-2 h-4 w-4" /> Copy list
          </Button>
          <Button variant="outline" className="min-h-11 flex-1" onClick={downloadList}>
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
        </div>
      )}
    </div>
  )
}
