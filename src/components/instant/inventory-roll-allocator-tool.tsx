'use client'

// Fabric Roll Allocator — assigns roll lengths to garment production orders,
// marks shortages, suggests patches, and exports a cutting plan. All logic runs
// on this device; no data is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'm' }

interface Roll { length: number }
interface Garment { length: number; qty: number }
interface Allocation { rollIndex: number; garmentIndex: number; used: number; remainder: number; patch: boolean }

function allocate(rolls: Roll[], garments: Garment[]) {
  const rollState = rolls.map((r) => ({ ...r, remaining: r.length }))
  const allocations: Allocation[] = []
  const shortages: { garmentIndex: number; needed: number }[] = []

  garments.forEach((g, gi) => {
    let needed = g.length * g.qty
    let patched = false
    while (needed > 0) {
      let best = -1
      let bestRemainder = Infinity
      for (let i = 0; i < rollState.length; i++) {
        if (rollState[i].remaining >= needed && rollState[i].remaining < bestRemainder) {
          best = i
          bestRemainder = rollState[i].remaining
        }
      }
      if (best >= 0) {
        rollState[best].remaining -= needed
        allocations.push({ rollIndex: best, garmentIndex: gi, used: needed, remainder: rollState[best].remaining, patch: false })
        needed = 0
      } else {
        let bestPartial = -1
        let bestPartialRemainder = Infinity
        for (let i = 0; i < rollState.length; i++) {
          if (rollState[i].remaining > 0 && rollState[i].remaining < bestPartialRemainder) {
            bestPartial = i
            bestPartialRemainder = rollState[i].remaining
          }
        }
        if (bestPartial >= 0 && !patched) {
          const useAmt = rollState[bestPartial].remaining
          rollState[bestPartial].remaining = 0
          allocations.push({ rollIndex: bestPartial, garmentIndex: gi, used: useAmt, remainder: 0, patch: true })
          needed -= useAmt
          patched = true
        } else {
          shortages.push({ garmentIndex: gi, needed })
          needed = 0
        }
      }
    }
  })

  return { allocations, shortages, rollState }
}

export function InventoryRollAllocatorTool() {
  const [settings, set] = useToolSettings('inventory-roll-allocator', DEFAULTS)
  const [rollsText, setRollsText] = useState('')
  const [garmentsText, setGarmentsText] = useState('')
  const [result, setResult] = useState<{ allocations: Allocation[]; shortages: { garmentIndex: number; needed: number }[]; rollState: { length: number; remaining: number }[] } | null>(null)

  const parse = (text: string): number[] =>
    text.split(/[,\n]/).map((s) => parseFloat(s.trim())).filter((n) => !isNaN(n) && n > 0)

  const run = useCallback(() => {
    const rollVals = parse(rollsText)
    const garmentVals = parse(garmentsText)
    if (rollVals.length === 0 || garmentVals.length === 0) {
      toast.error('Enter at least one roll and one garment length.')
      return
    }
    if (garmentVals.length % 2 !== 0) {
      toast.error('Each garment needs a length and a quantity.')
      return
    }
    const rolls: Roll[] = rollVals.map((length) => ({ length }))
    const garments: Garment[] = []
    for (let i = 0; i < garmentVals.length; i += 2) {
      garments.push({ length: garmentVals[i], qty: Math.max(1, Math.round(garmentVals[i + 1])) })
    }
    const res = allocate(rolls, garments)
    setResult(res)
    if (res.shortages.length > 0) {
      toast.warning('Some garments have shortages.')
    } else {
      toast.success('Allocation complete.')
    }
  }, [rollsText, garmentsText])

  const exportCsv = useCallback(() => {
    if (!result) return
    const rows = [
      ['Roll', 'Garment', 'Used', 'Remainder', 'Patch'],
      ...result.allocations.map((a) => [
        String(a.rollIndex + 1),
        String(a.garmentIndex + 1),
        a.used.toFixed(2),
        a.remainder.toFixed(2),
        a.patch ? 'Yes' : 'No',
      ]),
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('cutting-plan.csv'))
  }, [result])

  const printSummary = useCallback(() => {
    if (!result) return
    const win = window.open('', '_blank')
    if (!win) return
    const lines = result.allocations.map((a) =>
      `Roll ${a.rollIndex + 1} -> Garment ${a.garmentIndex + 1}: used ${a.used} ${settings.unit}, remainder ${a.remainder} ${settings.unit}${a.patch ? ' (patch)' : ''}`
    )
    win.document.write(`<html><head><title>Roll Summary</title></head><body><h1>Fabric Roll Summary</h1>${lines.map((l) => `<p>${l}</p>`).join('')}</body></html>`)
    win.document.close()
    win.print()
  }, [result, settings.unit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All allocation logic runs in this tab. Nothing is uploaded." />
      <div className="flex flex-wrap gap-4">
        <div className="space-y-2 flex-1 min-w-[280px]">
          <Label htmlFor="rolls">Roll lengths (comma or newline separated)</Label>
          <Input id="rolls" value={rollsText} onChange={(e) => setRollsText(e.target.value)} placeholder="e.g. 50, 30, 20" className="min-h-11" />
        </div>
        <div className="space-y-2 flex-1 min-w-[280px]">
          <Label htmlFor="garments">Garment length and quantity pairs (e.g. 4, 10 = 4 units × 10)</Label>
          <Input id="garments" value={garmentsText} onChange={(e) => setGarmentsText(e.target.value)} placeholder="e.g. 4, 10, 3, 5" className="min-h-11" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
          <SelectTrigger id="unit" className="w-32 min-h-11">
            <SelectValue placeholder="Unit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="m">Meters</SelectItem>
            <SelectItem value="yd">Yards</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={run} className="min-h-11">Allocate</Button>
        <TwoStepClear
          question="Clear all inputs and results?"
          onErase={() => { setRollsText(''); setGarmentsText(''); setResult(null) }}
        />
      </div>
      {result && (
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3 pt-4">
              <h3 className="font-semibold">Allocation Plan</h3>
              {result.allocations.map((a, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge variant="secondary">Roll {a.rollIndex + 1}</Badge>
                  <span>→ Garment {a.garmentIndex + 1}</span>
                  <span className="text-muted-foreground">used {a.used} {settings.unit}</span>
                  <span className="text-muted-foreground">remainder {a.remainder} {settings.unit}</span>
                  {a.patch && <Badge>patch</Badge>}
                </div>
              ))}
              {result.shortages.length > 0 && (
                <>
                  <Separator />
                  <p className="text-sm font-medium text-destructive">Shortages:</p>
                  {result.shortages.map((s, i) => (
                    <p key={i} className="text-sm text-muted-foreground">Garment {s.garmentIndex + 1}: still need {s.needed} {settings.unit} — suggest patch on non-visible seam.</p>
                  ))}
                </>
              )}
            </CardContent>
          </Card>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportCsv} className="min-h-11">Export CSV</Button>
            <Button variant="outline" onClick={printSummary} className="min-h-11">Print Summary</Button>
            <Button variant="ghost" onClick={() => copyWithFeedback(JSON.stringify(result.allocations))} className="min-h-11">Copy Plan</Button>
          </div>
        </div>
      )}
    </div>
  )
}