'use client'

// Skincare Routine Scheduler — turns a pasted product list into a timed morning
// and evening routine with layering order, wait times, and incompatibility flags.
// Everything runs in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  morningOrder: 'cleanser,toner,serum,moisturizer,spf',
  eveningOrder: 'cleanser,toner,serum,moisturizer,retinol',
  waitMinutes: '2',
}

const CATEGORY_HINTS: Record<string, string> = {
  cleanser: 'Cleanser',
  toner: 'Toner',
  serum: 'Serum',
  moisturizer: 'Moisturizer',
  spf: 'SPF',
  retinol: 'Retinol',
  aha: 'AHA',
  bha: 'BHA',
  vitamin_c: 'Vitamin C',
  niacinamide: 'Niacinamide',
  hyaluronic: 'Hyaluronic Acid',
  oil: 'Oil',
}

const INCOMPATIBLE: [string, string][] = [
  ['retinol', 'aha'],
  ['retinol', 'bha'],
  ['retinol', 'vitamin_c'],
  ['aha', 'bha'],
]

function guessCategory(name: string): string {
  const n = name.toLowerCase()
  if (n.includes('cleans') || n.includes('wash') || n.includes('foam')) return 'cleanser'
  if (n.includes('toner') || n.includes('essence')) return 'toner'
  if (n.includes('vitamin c') || n.includes('vit c')) return 'vitamin_c'
  if (n.includes('retinol') || n.includes('retin') || n.includes('adapalene')) return 'retinol'
  if (n.includes('aha') || n.includes('glycolic') || n.includes('lactic') || n.includes('mandelic')) return 'aha'
  if (n.includes('bha') || n.includes('salicylic')) return 'bha'
  if (n.includes('niacinamide')) return 'niacinamide'
  if (n.includes('hyaluronic') || n.includes('ha serum')) return 'hyaluronic'
  if (n.includes('moistur') || n.includes('cream') || n.includes('lotion')) return 'moisturizer'
  if (n.includes('spf') || n.includes('sunscreen') || n.includes('sun')) return 'spf'
  if (n.includes('serum') || n.includes('essence') || n.includes('ampoule')) return 'serum'
  if (n.includes('oil') || n.includes('squalane')) return 'oil'
  return 'serum'
}

function buildRoutine(products: string[], order: string[], wait: number) {
  const steps = order
    .map((cat) => {
      const matches = products.filter((p) => guessCategory(p) === cat)
      return matches.map((name) => ({ name, category: cat }))
    })
    .flat()
  const remaining = products.filter((p) => !steps.some((s) => s.name === p))
  remaining.forEach((name) => steps.push({ name, category: guessCategory(name) }))
  return steps.map((step, i) => ({ ...step, wait: i < steps.length - 1 ? wait : 0 }))
}

function findWarnings(steps: { category: string }[]) {
  const cats = steps.map((s) => s.category)
  const warnings: string[] = []
  for (const [a, b] of INCOMPATIBLE) {
    if (cats.includes(a) && cats.includes(b)) {
      warnings.push(`${a} and ${b} should not be used in the same routine.`)
    }
  }
  return warnings
}

export function SkincareRoutineSchedulerTool() {
  const [input, setInput] = useState('')
  const [morning, setMorning] = useState<string[]>([])
  const [evening, setEvening] = useState<string[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [settings, set] = useToolSettings('skincare-routine-scheduler', DEFAULTS)

  const products = useMemo(
    () => input.split('\n').map((s) => s.trim()).filter(Boolean),
    [input],
  )

  const run = useCallback(() => {
    if (products.length === 0) {
      toast.error('Add at least one product first.')
      return
    }
    const wait = Math.max(0, parseInt(settings.waitMinutes, 10) || 0)
    const mOrder = settings.morningOrder.split(',').map((s) => s.trim()).filter(Boolean)
    const eOrder = settings.eveningOrder.split(',').map((s) => s.trim()).filter(Boolean)
    const m = buildRoutine(products, mOrder, wait)
    const e = buildRoutine(products, eOrder, wait)
    setMorning(m.map((s) => s.name))
    setEvening(e.map((s) => s.name))
    setWarnings([...findWarnings(m), ...findWarnings(e)])
    setChecked({})
  }, [products, settings])

  const move = useCallback((list: string[], index: number, dir: -1 | 1, setList: (v: string[]) => void) => {
    const next = [...list]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setList(next)
  }, [])

  const exportCsv = useCallback(() => {
    const lines = ['Routine,Step,Product,Wait (min)']
    morning.forEach((name, i) => lines.push(`Morning,${i + 1},${name},${i < morning.length - 1 ? settings.waitMinutes : 0}`))
    evening.forEach((name, i) => lines.push(`Evening,${i + 1},${name},${i < evening.length - 1 ? settings.waitMinutes : 0}`))
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'skincare-routine.csv')
  }, [morning, evening, settings.waitMinutes])

  const renderRoutine = (title: string, list: string[], setList: (v: string[]) => void) => (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">No products yet.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((name, i) => (
            <li key={`${title}-${i}`} className="flex items-center gap-2 rounded-md border p-2">
              <Checkbox
                id={`${title}-${i}`}
                checked={checked[`${title}-${i}`] ?? false}
                onCheckedChange={(v) => setChecked((prev) => ({ ...prev, [`${title}-${i}`]: !!v }))}
              />
              <Label htmlFor={`${title}-${i}`} className="flex-1 text-sm">
                <span className="mr-1 text-muted-foreground">{i + 1}.</span>
                {name}
              </Label>
              <Badge variant="outline" className="text-xs">{CATEGORY_HINTS[guessCategory(name)] ?? 'Product'}</Badge>
              <Button variant="ghost" size="sm" className="h-8 w-8" onClick={() => move(list, i, -1, setList)} aria-label="Move up">↑</Button>
              <Button variant="ghost" size="sm" className="h-8 w-8" onClick={() => move(list, i, 1, setList)} aria-label="Move down">↓</Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your products and routine are processed in this tab and never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="products">Products (one per line)</Label>
        <Textarea
          id="products"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Cleanser, Vitamin C serum, Moisturizer, SPF, Retinol…"
          className="min-h-24"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="morning-order">Morning order</Label>
          <Input id="morning-order" value={settings.morningOrder} onChange={(e) => set({ morningOrder: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="evening-order">Evening order</Label>
          <Input id="evening-order" value={settings.eveningOrder} onChange={(e) => set({ eveningOrder: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="wait">Wait minutes between steps</Label>
          <Input id="wait" type="number" min={0} max={30} value={settings.waitMinutes} onChange={(e) => set({ waitMinutes: e.target.value })} className="min-h-11" />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Build Routine</Button>
      {warnings.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          <p className="font-semibold">⚠ Incompatible pairings</p>
          <ul className="mt-1 list-inside list-disc">
            {warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        </div>
      )}
      {(morning.length > 0 || evening.length > 0) && (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {renderRoutine('Morning', morning, setMorning)}
            {renderRoutine('Evening', evening, setEvening)}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => window.print()}>Print Chart</Button>
            <Button variant="outline" className="min-h-11" onClick={exportCsv}>Export CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(`Morning:\n${morning.map((n, i) => `${i + 1}. ${n}`).join('\n')}\n\nEvening:\n${evening.map((n, i) => `${i + 1}. ${n}`).join('\n')}`)}>Copy Routine</Button>
          </div>
        </div>
      )}
    </div>
  )
}
