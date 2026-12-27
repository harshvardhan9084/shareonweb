'use client'

// Diaper Budget Calculator — estimates monthly/yearly diaper costs and lifetime
// needs from birth to potty training, with a two-brand cost-per-diaper compare.
// All math happens in this tab with plain browser APIs; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { years: 3 }

export function DiaperBudgetCalculatorTool() {
  const [priceA, setPriceA] = useState('24.99')
  const [perPackA, setPerPackA] = useState('100')
  const [usage, setUsage] = useState('8')
  const [priceB, setPriceB] = useState('19.99')
  const [perPackB, setPerPackB] = useState('72')
  const [settings, set] = useToolSettings('diaper-budget-calculator', DEFAULTS)

  const parseNum = (s: string) => {
    const n = parseFloat(s)
    return Number.isFinite(n) && n > 0 ? n : null
  }

  const costPerDiaper = (price: string, perPack: string) => {
    const p = parseNum(price)
    const q = parseNum(perPack)
    return p !== null && q !== null ? p / q : null
  }

  const monthlyCost = (cpd: number | null) => {
    const u = parseNum(usage)
    return cpd !== null && u !== null ? cpd * u * 30.44 : null
  }

  const lifetimeDiapers = (() => {
    const u = parseNum(usage)
    const y = parseNum(String(settings.years))
    return u !== null && y !== null ? Math.round(u * 365.25 * y) : null
  })()

  const a = useMemo(() => {
    const cpd = costPerDiaper(priceA, perPackA)
    const mc = monthlyCost(cpd)
    return { cpd, monthly: mc, yearly: mc !== null ? mc * 12 : null }
  }, [priceA, perPackA, usage])

  const b = useMemo(() => {
    const cpd = costPerDiaper(priceB, perPackB)
    const mc = monthlyCost(cpd)
    return { cpd, monthly: mc, yearly: mc !== null ? mc * 12 : null }
  }, [priceB, perPackB, usage])

  const winner = a.cpd !== null && b.cpd !== null
    ? (a.cpd < b.cpd ? 'A' : a.cpd > b.cpd ? 'B' : 'tie')
    : null

  const copyConclusion = useCallback(() => {
    if (winner === null || winner === 'tie') {
      toast.error('Enter both brands to compare.')
      return
    }
    const chosen = winner === 'A' ? { name: 'Brand A', cpd: a.cpd, monthly: a.monthly } : { name: 'Brand B', cpd: b.cpd, monthly: b.monthly }
    const text = `Diaper budget: ${chosen.name} costs $${chosen.cpd!.toFixed(2)} per diaper, about $${chosen.monthly!.toFixed(2)} per month. That's the cheaper option.`
    copyWithFeedback(text)
  }, [winner, a, b])

  const clearAll = useCallback(() => {
    setPriceA('')
    setPerPackA('')
    setUsage('')
    setPriceB('')
    setPerPackB('')
    set({ years: 3 })
  }, [set])

  const formatMoney = (n: number | null) => n !== null ? `$${n.toFixed(2)}` : '—'
  const formatCpd = (n: number | null) => n !== null ? `$${n.toFixed(2)}` : '—'

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab on your device — no data is sent anywhere." />

      <div className="grid gap-6 md:grid-cols-2">
        {/* Brand A */}
        <div className="space-y-3 rounded-lg border border-border p-4">
          <h3 className="text-sm font-medium">Brand A</h3>
          <div className="space-y-2">
            <Label htmlFor="price-a">Price per pack ($)</Label>
            <Input id="price-a" type="number" min="0" step="0.01" value={priceA} onChange={(e) => setPriceA(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="per-pack-a">Diapers per pack</Label>
            <Input id="per-pack-a" type="number" min="1" step="1" value={perPackA} onChange={(e) => setPerPackA(e.target.value)} className="min-h-11" />
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Cost per diaper</span>
            <span className="font-medium">{formatCpd(a.cpd)}</span>
          </div>
        </div>

        {/* Brand B */}
        <div className="space-y-3 rounded-lg border border-border p-4">
          <h3 className="text-sm font-medium">Brand B</h3>
          <div className="space-y-2">
            <Label htmlFor="price-b">Price per pack ($)</Label>
            <Input id="price-b" type="number" min="0" step="0.01" value={priceB} onChange={(e) => setPriceB(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="per-pack-b">Diapers per pack</Label>
            <Input id="per-pack-b" type="number" min="1" step="1" value={perPackB} onChange={(e) => setPerPackB(e.target.value)} className="min-h-11" />
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Cost per diaper</span>
            <span className="font-medium">{formatCpd(b.cpd)}</span>
          </div>
        </div>
      </div>

      {/* Shared inputs */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="usage">Diapers per day</Label>
          <Input id="usage" type="number" min="1" step="1" value={usage} onChange={(e) => setUsage(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="years">Years to potty training</Label>
          <Input id="years" type="number" min="1" max="5" step="0.5" value={settings.years} onChange={(e) => set({ years: parseFloat(e.target.value) || 3 })} className="min-h-11" />
        </div>
      </div>

      {/* Results */}
      <div className="rounded-lg border border-border p-4">
        <h3 className="text-sm font-medium mb-3">Your estimates</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Monthly cost</p>
            <p className="text-lg font-semibold">{formatMoney(a.monthly)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Yearly cost</p>
            <p className="text-lg font-semibold">{formatMoney(a.yearly)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Lifetime diapers</p>
            <p className="text-lg font-semibold">{lifetimeDiapers !== null ? lifetimeDiapers.toLocaleString() : '—'}</p>
          </div>
        </div>

        {winner && winner !== 'tie' && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-md bg-muted p-3">
            <span className="text-sm">
              {winner === 'A' ? 'Brand A' : 'Brand B'} is cheaper at {formatCpd(winner === 'A' ? a.cpd : b.cpd)} per diaper.
            </span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyConclusion}>
              Copy conclusion
            </Button>
          </div>
        )}
      </div>

      <TwoStepClear
        question="Erase all entries and reset to defaults?"
        onErase={clearAll}
      />
    </div>
  )
}