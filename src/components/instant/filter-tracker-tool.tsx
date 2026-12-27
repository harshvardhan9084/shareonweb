'use client'

// Filter Change Tracker — log AC, water and purifier filter changes and see
// when each one is due. Everything stays in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Trash2, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { filters: [] as Filter[] }

interface Filter {
  id: string
  type: 'ac' | 'water' | 'purifier'
  name: string
  intervalMonths: number
  lastChanged: string // YYYY-MM-DD
}

type FilterType = Filter['type']

const TYPE_LABELS: Record<FilterType, string> = {
  ac: 'AC',
  water: 'Water',
  purifier: 'Purifier',
}

function todayYMD(): string {
  const d = new Date()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

function addMonths(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, m - 1 + months, d)
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  const dd = String(dt.getDate()).padStart(2, '0')
  return `${dt.getFullYear()}-${mm}-${dd}`
}

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + 'T00:00:00')
  const today = new Date(todayYMD() + 'T00:00:00')
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

export function FilterTrackerTool() {
  const [settings, set] = useToolSettings('filter-tracker', DEFAULTS)
  const [type, setType] = useState<FilterType>('ac')
  const [name, setName] = useState('')
  const [intervalMonths, setIntervalMonths] = useState('3')

  const addFilter = useCallback(() => {
    const trimmedName = name.trim()
    if (!trimmedName) {
      toast.error('Give the filter a name.')
      return
    }
    const interval = parseInt(intervalMonths, 10)
    if (!interval || interval < 1 || interval > 60) {
      toast.error('Interval must be between 1 and 60 months.')
      return
    }
    const newFilter: Filter = {
      id: crypto.randomUUID(),
      type,
      name: trimmedName,
      intervalMonths: interval,
      lastChanged: todayYMD(),
    }
    set({ filters: [...settings.filters, newFilter] })
    setName('')
    toast.success('Filter change logged.')
  }, [name, intervalMonths, type, settings.filters, set])

  const deleteFilter = useCallback(
    (id: string) => {
      set({ filters: settings.filters.filter((f) => f.id !== id) })
      toast.success('Filter removed.')
    },
    [settings.filters, set]
  )

  const downloadLog = useCallback(() => {
    if (settings.filters.length === 0) {
      toast.error('No filters to download yet.')
      return
    }
    const lines = settings.filters.map((f) => {
      const due = addMonths(f.lastChanged, f.intervalMonths)
      const days = daysUntil(due)
      const status = days < 0 ? 'overdue' : days <= 30 ? 'due soon' : 'ok'
      return `${TYPE_LABELS[f.type]} | ${f.name} | last changed ${f.lastChanged} | due ${due} | ${status}`
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'filter-log.txt')
  }, [settings.filters])

  const statusBadge = (f: Filter) => {
    const due = addMonths(f.lastChanged, f.intervalMonths)
    const days = daysUntil(due)
    if (days < 0) return <Badge variant="destructive">{Math.abs(days)}d overdue</Badge>
    if (days <= 30) return <Badge variant="secondary">due in {days}d</Badge>
    return <Badge variant="outline">due in {days}d</Badge>
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your filter log is stored only in your browser." />

      <div className="space-y-2">
        <Label htmlFor="filter-type">Filter type</Label>
        <Select value={type} onValueChange={(v) => setType(v as FilterType)}>
          <SelectTrigger id="filter-type" className="min-h-11">
            <span>{TYPE_LABELS[type]}</span>
          </SelectTrigger>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="filter-name">Filter name</Label>
        <Input
          id="filter-name"
          placeholder="e.g. Living room AC"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="filter-interval">Replacement interval (months)</Label>
        <Input
          id="filter-interval"
          type="number"
          min={1}
          max={60}
          value={intervalMonths}
          onChange={(e) => setIntervalMonths(e.target.value)}
          className="min-h-11"
        />
      </div>

      <Button onClick={addFilter} className="min-h-11 w-full sm:w-auto">
        Log change
      </Button>

      {settings.filters.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Your filters</h3>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={downloadLog}
            >
              <Download className="mr-2 h-4 w-4" />
              Download log
            </Button>
          </div>
          <ul className="space-y-2">
            {settings.filters.map((f) => {
              const due = addMonths(f.lastChanged, f.intervalMonths)
              const days = daysUntil(due)
              return (
                <li
                  key={f.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-background p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{f.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {TYPE_LABELS[f.type]} · changed {f.lastChanged} · due {due}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {statusBadge(f)}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="min-h-11 min-w-11"
                      aria-label={`Delete ${f.name}`}
                      onClick={() => deleteFilter(f.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}