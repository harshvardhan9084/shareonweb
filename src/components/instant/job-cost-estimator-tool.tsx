'use client'

// Job Cost Estimator — builds a customer quote by summing material and labor
// lines, then applies markup and overhead. All math happens in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2, Copy, Download, Calculator } from 'lucide-react'
import { downloadBlob } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { markup: 10, overhead: 0 }

interface MaterialLine { id: number; name: string; qty: number; price: number }
interface LaborLine { id: number; task: string; hours: number; rate: number }

let nextId = 1

function fmt(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

export function JobCostEstimatorTool() {
  const [settings, set] = useToolSettings('job-cost-estimator', DEFAULTS)
  const [materials, setMaterials] = useState<MaterialLine[]>([
    { id: nextId++, name: '', qty: 1, price: 0 },
  ])
  const [labor, setLabor] = useState<LaborLine[]>([
    { id: nextId++, task: '', hours: 1, rate: 0 },
  ])

  const materialTotal = materials.reduce((s, m) => s + m.qty * m.price, 0)
  const laborTotal = labor.reduce((s, l) => s + l.hours * l.rate, 0)
  const markupAmount = materialTotal * (settings.markup / 100)
  const total = materialTotal + laborTotal + markupAmount + settings.overhead

  const updateMaterial = useCallback((id: number, patch: Partial<MaterialLine>) => {
    setMaterials((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }, [])

  const updateLabor = useCallback((id: number, patch: Partial<LaborLine>) => {
    setLabor((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  }, [])

  const num = (v: string): number => {
    const n = parseFloat(v)
    return Number.isFinite(n) ? n : 0
  }

  const buildQuote = useCallback((): string => {
    const lines: string[] = []
    lines.push('JOB COST ESTIMATE')
    lines.push(new Date().toLocaleDateString())
    lines.push('')
    lines.push('MATERIALS')
    materials.forEach((m) => {
      if (m.name) lines.push(`${m.name}: ${m.qty} × ${fmt(m.price)} = ${fmt(m.qty * m.price)}`)
    })
    lines.push(`Materials subtotal: ${fmt(materialTotal)}`)
    lines.push('')
    lines.push('LABOR')
    labor.forEach((l) => {
      if (l.task) lines.push(`${l.task}: ${l.hours} h × ${fmt(l.rate)}/h = ${fmt(l.hours * l.rate)}`)
    })
    lines.push(`Labor subtotal: ${fmt(laborTotal)}`)
    lines.push('')
    lines.push(`Markup (${settings.markup}%): ${fmt(markupAmount)}`)
    lines.push(`Overhead fee: ${fmt(settings.overhead)}`)
    lines.push('')
    lines.push(`TOTAL: ${fmt(total)}`)
    return lines.join('\n')
  }, [materials, labor, materialTotal, laborTotal, markupAmount, settings, total])

  const copyQuote = useCallback(() => {
    const quote = buildQuote()
    if (!quote) {
      toast.error('Nothing to copy yet — add a material or labor line first.')
      return
    }
    copyWithFeedback(quote)
  }, [buildQuote])

  const downloadQuote = useCallback(() => {
    const quote = buildQuote()
    if (!quote) {
      toast.error('Nothing to download yet — add a material or labor line first.')
      return
    }
    const blob = new Blob([quote], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'job-cost-estimate.txt')
  }, [buildQuote])

  const addMaterial = useCallback(() => {
    setMaterials((prev) => [...prev, { id: nextId++, name: '', qty: 1, price: 0 }])
  }, [])

  const addLabor = useCallback(() => {
    setLabor((prev) => [...prev, { id: nextId++, task: '', hours: 1, rate: 0 }])
  }, [])

  const removeMaterial = useCallback((id: number) => {
    setMaterials((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const removeLabor = useCallback((id: number) => {
    setLabor((prev) => prev.filter((l) => l.id !== id))
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your cost data stays in this tab — nothing is uploaded." />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Materials</h2>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addMaterial}>
            <Plus className="mr-1 h-4 w-4" /> Add material
          </Button>
        </div>
        {materials.map((m) => (
          <div key={m.id} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_80px_100px_auto]">
            <div className="col-span-2 sm:col-span-1 space-y-1">
              <Label htmlFor={`mat-name-${m.id}`} className="sr-only">Material name</Label>
              <Input
                id={`mat-name-${m.id}`}
                placeholder="Material name"
                value={m.name}
                onChange={(e) => updateMaterial(m.id, { name: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`mat-qty-${m.id}`} className="sr-only">Quantity</Label>
              <Input
                id={`mat-qty-${m.id}`}
                type="number"
                min="0"
                step="0.01"
                placeholder="Qty"
                value={m.qty || ''}
                onChange={(e) => updateMaterial(m.id, { qty: num(e.target.value) })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`mat-price-${m.id}`} className="sr-only">Unit price</Label>
              <Input
                id={`mat-price-${m.id}`}
                type="number"
                min="0"
                step="0.01"
                placeholder="Price"
                value={m.price || ''}
                onChange={(e) => updateMaterial(m.id, { price: num(e.target.value) })}
                className="min-h-11"
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11 self-end"
              onClick={() => removeMaterial(m.id)}
              aria-label={`Remove material ${m.name || 'line'}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Labor</h2>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addLabor}>
            <Plus className="mr-1 h-4 w-4" /> Add task
          </Button>
        </div>
        {labor.map((l) => (
          <div key={l.id} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_80px_100px_auto]">
            <div className="col-span-2 sm:col-span-1 space-y-1">
              <Label htmlFor={`labor-task-${l.id}`} className="sr-only">Task name</Label>
              <Input
                id={`labor-task-${l.id}`}
                placeholder="Task name"
                value={l.task}
                onChange={(e) => updateLabor(l.id, { task: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`labor-hours-${l.id}`} className="sr-only">Hours</Label>
              <Input
                id={`labor-hours-${l.id}`}
                type="number"
                min="0"
                step="0.25"
                placeholder="Hours"
                value={l.hours || ''}
                onChange={(e) => updateLabor(l.id, { hours: num(e.target.value) })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`labor-rate-${l.id}`} className="sr-only">Hourly rate</Label>
              <Input
                id={`labor-rate-${l.id}`}
                type="number"
                min="0"
                step="0.01"
                placeholder="Rate"
                value={l.rate || ''}
                onChange={(e) => updateLabor(l.id, { rate: num(e.target.value) })}
                className="min-h-11"
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11 self-end"
              onClick={() => removeLabor(l.id)}
              aria-label={`Remove task ${l.task || 'line'}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 border-t pt-4">
        <div className="space-y-1">
          <Label htmlFor="markup">Markup %</Label>
          <Input
            id="markup"
            type="number"
            min="0"
            step="0.5"
            value={settings.markup}
            onChange={(e) => set({ markup: num(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="overhead">Overhead fee ($)</Label>
          <Input
            id="overhead"
            type="number"
            min="0"
            step="1"
            value={settings.overhead}
            onChange={(e) => set({ overhead: num(e.target.value) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-lg border bg-muted/40 p-4 space-y-1">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Materials</span>
          <span>{fmt(materialTotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Labor</span>
          <span>{fmt(laborTotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Markup</span>
          <span>{fmt(markupAmount)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Overhead</span>
          <span>{fmt(settings.overhead)}</span>
        </div>
        <div className="flex justify-between border-t pt-2 font-semibold">
          <span className="flex items-center gap-1"><Calculator className="h-4 w-4" /> Total</span>
          <span>{fmt(total)}</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Button onClick={copyQuote} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy quote
        </Button>
        <Button variant="outline" onClick={downloadQuote} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download quote
        </Button>
      </div>
    </div>
  )
}
