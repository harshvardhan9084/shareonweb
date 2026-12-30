'use client'

// Craft Pricing Markup — turn material costs and time into a full retail price
// for handmade goods. All math happens in this tab; nothing leaves your device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  material: '12.50',
  time: '2.5',
  hourly: '25',
  markup: '200',
  overhead: '20',
  roundUp: true
}

export function PricingMarkupConverterTool() {
  const [settings, set] = useToolSettings('pricing-markup-converter', DEFAULTS)

  const num = (s: string) => {
    const v = parseFloat(s)
    return isNaN(v) || v < 0 ? 0 : v
  }

  const material = num(settings.material)
  const time = num(settings.time)
  const hourly = num(settings.hourly)
  const markup = num(settings.markup)
  const overheadPct = num(settings.overhead)

  const labor = time * hourly
  const subTotal = material + labor
  const overhead = subTotal * (overheadPct / 100)
  const totalBeforeRound = subTotal + overhead
  const markupMultiplier = markup / 100
  const finalRaw = totalBeforeRound * markupMultiplier
  const finalPrice = settings.roundUp ? Math.ceil(finalRaw / 0.05) * 0.05 : finalRaw

  const nicePrice = useCallback((n: number) => settings.roundUp ? Math.ceil(n / 0.05) * 0.05 : n, [settings.roundUp])
  const comparison = useMemo(() => [1.5, 2, 2.5].map(m => ({ multiplier: m, price: nicePrice(totalBeforeRound * m) })), [totalBeforeRound, nicePrice])

  const fmt = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

  const copyText = useCallback(() => {
    const lines = [
      `Material: ${fmt(material)}`,
      `Labor (${time}h × ${fmt(hourly)}/h): ${fmt(labor)}`,
      `Sub-total: ${fmt(subTotal)}`,
      `Overhead (${overheadPct}%): ${fmt(overhead)}`,
      `Markup: ${markup}%`,
      `Final price: ${fmt(finalPrice)}`
    ]
    copyWithFeedback(lines.join('\n'))
  }, [material, time, hourly, labor, subTotal, overheadPct, overhead, markup, finalPrice])

  const copyCSV = useCallback(() => {
    const row = [material, time, hourly, markup, overheadPct, finalPrice].join(',')
    copyWithFeedback(row)
  }, [material, time, hourly, markup, overheadPct, finalPrice])

  const run = useCallback(() => {
    if (settings.material.trim() === '' || settings.time.trim() === '' || settings.hourly.trim() === '' || settings.markup.trim() === '') {
      toast.error('Fill in material, time, hourly rate, and markup.')
      return
    }
    if (markup <= 0) {
      toast.error('Markup must be greater than 0.')
      return
    }
    copyText()
  }, [settings, markup, copyText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen on this device. No data leaves your browser." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="material">Material cost ($)</Label>
          <Input id="material" type="number" min="0" step="0.01" value={settings.material} onChange={(e) => set({ material: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="time">Time spent (hours)</Label>
          <Input id="time" type="number" min="0" step="0.25" value={settings.time} onChange={(e) => set({ time: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hourly">Hourly rate ($)</Label>
          <Input id="hourly" type="number" min="0" step="0.50" value={settings.hourly} onChange={(e) => set({ hourly: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="markup">Markup (%)</Label>
          <Input id="markup" type="number" min="0" step="10" value={settings.markup} onChange={(e) => set({ markup: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="overhead">Overhead (%)</Label>
          <Input id="overhead" type="number" min="0" step="1" value={settings.overhead} onChange={(e) => set({ overhead: e.target.value })} className="min-h-11" />
        </div>
        <div className="flex items-center justify-between rounded-md border p-4">
          <Label htmlFor="roundUp" className="cursor-pointer">Round up to nice number</Label>
          <Switch id="roundUp" checked={settings.roundUp} onCheckedChange={(v) => set({ roundUp: v })} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border p-4 space-y-2">
          <div className="flex justify-between"><span className="text-muted-foreground">Material</span><span>{fmt(material)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Labor</span><span>{fmt(labor)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Sub-total</span><span>{fmt(subTotal)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Overhead ({overheadPct}%)</span><span>{fmt(overhead)}</span></div>
          <div className="flex justify-between border-t pt-2 font-semibold"><span>Final price</span><span>{fmt(finalPrice)}</span></div>
        </div>
        <div className="space-y-2">
          <div className="flex gap-2">
            <Button onClick={run} className="min-h-11 flex-1">Copy result</Button>
            <Button onClick={copyCSV} variant="outline" className="min-h-11 flex-1">Copy CSV</Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Markup</TableHead>
                <TableHead className="text-right">Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {comparison.map(item => (
                <TableRow key={item.multiplier}>
                  <TableCell>{item.multiplier}×</TableCell>
                  <TableCell className="text-right">{fmt(item.price)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
