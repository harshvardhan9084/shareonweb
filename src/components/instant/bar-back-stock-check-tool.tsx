'use client'

// Bar Back Stock Check — builds a quick bar inventory count sheet with
// par levels, low-stock highlights, estimated days remaining, duplicate
// detection, and CSV export. All data stays in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Minus, Trash2, Download } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { duplicateCheck: true }

interface Row {
  id: number
  name: string
  par: number
  daily: number
  count: number
}

let nextId = 1

export function BarBackStockCheckTool() {
  const [rows, setRows] = useState<Row[]>([])
  const [name, setName] = useState('')
  const [par, setPar] = useState('1')
  const [daily, setDaily] = useState('0')
  const [settings, set] = useToolSettings('bar-back-stock-check', DEFAULTS)

  const addRow = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a bottle name first.')
      return
    }
    const parNum = parseInt(par, 10) || 0
    const dailyNum = parseInt(daily, 10) || 0
    if (settings.duplicateCheck && rows.some((r) => r.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.error('That bottle is already on the list — check for duplicates.')
      return
    }
    setRows((prev) => [...prev, { id: nextId++, name: trimmed, par: parNum, daily: dailyNum, count: 0 }])
    setName('')
    setPar('1')
    setDaily('0')
  }, [name, par, daily, rows, settings.duplicateCheck])

  const adjust = useCallback((id: number, delta: number) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, count: Math.max(0, r.count + delta) } : r)))
  }, [])

  const removeRow = useCallback((id: number) => {
    setRows((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const exportCsv = useCallback(() => {
    if (!rows.length) {
      toast.error('Add at least one bottle to export.')
      return
    }
    const header = 'Name,Par,Daily Usage,Count,Days Remaining,Status\n'
    const lines = rows.map((r) => {
      const days = r.daily > 0 ? Math.max(0, Math.floor((r.count - r.par) / r.daily)) : '—'
      const status = r.count <= r.par ? 'Low' : 'OK'
      const safeName = r.name.replace(/,/g, ' ').replace(/"/g, '\"')
      return `${safeName},${r.par},${r.daily},${r.count},${days},${status}\n`
    }).join('')
    const blob = new Blob([header + lines], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'bar-back-stock.csv'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV downloaded.')
  }, [rows])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your inventory stays on this device — nothing is uploaded." />
      <div className="rounded-lg border p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="bottle-name">Bottle name</Label>
            <Input id="bottle-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Absolut Vodka" className="min-h-11" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="par">Par level</Label>
              <Input id="par" type="number" min="0" value={par} onChange={(e) => setPar(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="daily">Daily usage</Label>
              <Input id="daily" type="number" min="0" value={daily} onChange={(e) => setDaily(e.target.value)} className="min-h-11" />
            </div>
          </div>
        </div>
        <Button onClick={addRow} className="min-h-11 w-full sm:w-auto">Add bottle</Button>
      </div>
      {rows.length > 0 && (
        <div className="space-y-3">
          {rows.map((r) => {
            const low = r.count <= r.par
            const days = r.daily > 0 ? Math.max(0, Math.floor((r.count - r.par) / r.daily)) : null
            return (
              <div key={r.id} className={`rounded-lg border p-3 flex flex-wrap items-center gap-3 ${low ? 'border-red-300 bg-red-50' : 'border-border bg-background'}`}>
                <div className="flex-1 min-w-[140px]">
                  <p className="font-medium text-sm">{r.name}</p>
                  <p className="text-xs text-muted-foreground">Par {r.par} · Daily {r.daily} · {low ? 'Low stock' : 'OK'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => adjust(r.id, -1)} aria-label={`Decrease ${r.name} count`}>
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="text-lg font-semibold w-10 text-center">{r.count}</span>
                  <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => adjust(r.id, 1)} aria-label={`Increase ${r.name} count`}>
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeRow(r.id)} aria-label={`Remove ${r.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="w-full sm:w-auto text-xs text-muted-foreground">
                  {days !== null ? `${days} days remaining` : 'No usage rate'}
                </div>
              </div>
            )
          })}
          <div className="flex flex-wrap gap-3 pt-2">
            <Button onClick={exportCsv} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
