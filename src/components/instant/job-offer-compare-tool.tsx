'use client'

// Job Offer Compare — compare up to 3 job offers with effective hourly rate
// and a weighted score. All math runs locally in this browser tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  weightSalary: 40,
  weightGrowth: 25,
  weightCulture: 20,
  weightCommute: 15,
}

interface OfferInput {
  title: string
  salary: string
  bonus: string
  equity: string
  commute: string
  insurance: string
  pto: string
}

const emptyOffer = (): OfferInput => ({ title: '', salary: '', bonus: '', equity: '', commute: '', insurance: '', pto: '' })

const parseNum = (s: string): number => {
  const n = parseFloat(s.replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

interface ComputedOffer {
  title: string
  salary: number
  bonus: number
  equity: number
  commute: number
  insurance: number
  pto: number
  totalComp: number
  effectiveHourly: number
  score: number
}

export function JobOfferCompareTool() {
  const [offers, setOffers] = useState<OfferInput[]>([emptyOffer(), emptyOffer()])
  const [settings, set] = useToolSettings('job-offer-compare', DEFAULTS)

  const setOffer = useCallback((index: number, field: keyof OfferInput, value: string) => {
    setOffers(prev => prev.map((o, i) => i === index ? { ...o, [field]: value } : o))
  }, [])

  const addOffer = useCallback(() => {
    setOffers(prev => prev.length >= 3 ? prev : [...prev, emptyOffer()])
  }, [])

  const removeOffer = useCallback((index: number) => {
    setOffers(prev => prev.length <= 2 ? prev : prev.filter((_, i) => i !== index))
  }, [])

  const computed = useMemo<ComputedOffer[]>(() => {
    const totalWeight = settings.weightSalary + settings.weightGrowth + settings.weightCulture + settings.weightCommute
    return offers.map((o, idx) => {
      const salary = parseNum(o.salary)
      const bonus = parseNum(o.bonus)
      const equity = parseNum(o.equity)
      const commute = parseNum(o.commute)
      const insurance = parseNum(o.insurance)
      const pto = parseNum(o.pto)
      const totalComp = salary + bonus + equity
      const annualHours = Math.max(0, 2080 - pto * 8 - commute * 2 * 52)
      const effectiveHourly = annualHours > 0 ? (totalComp - insurance * 12) / annualHours : 0
      const salaryScore = salary > 0 ? Math.min(100, (salary / 200000) * 100) : 0
      const growthScore = 50
      const cultureScore = 50
      const commuteScore = commute <= 0 ? 100 : Math.max(0, 100 - (commute - 10) * 2)
      const score = totalWeight > 0 ? (salaryScore * settings.weightSalary + growthScore * settings.weightGrowth + cultureScore * settings.weightCulture + commuteScore * settings.weightCommute) / totalWeight : 0
      return { title: o.title.trim() || `Offer ${idx + 1}`, salary, bonus, equity, commute, insurance, pto, totalComp, effectiveHourly, score }
    })
  }, [offers, settings])

  const maxScore = useMemo(() => Math.max(...computed.map(c => c.score), 1), [computed])

  const exportCSV = useCallback(() => {
    if (!computed.some(c => c.totalComp > 0)) {
      toast.error('Enter a salary for at least one offer first.')
      return
    }
    const header = 'Offer,Salary,Bonus,Equity,Commute (min),Insurance (monthly),PTO (days),Total Comp,Effective Hourly,Score\n'
    const rows = computed.map(c => `${c.title},${c.salary},${c.bonus},${c.equity},${c.commute},${c.insurance},${c.pto},${c.totalComp},${c.effectiveHourly.toFixed(2)},${c.score.toFixed(1)}`).join('\n')
    const csv = header + rows
    copyWithFeedback(csv)
  }, [computed])

  const hasAnyData = useMemo(() => computed.some(c => c.totalComp > 0), [computed])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All offers are evaluated locally in this tab — nothing is sent anywhere." />

      <div className="flex flex-wrap gap-3">
        <Button onClick={addOffer} disabled={offers.length >= 3} className="min-h-11">Add Offer</Button>
        <Button variant="outline" onClick={exportCSV} className="min-h-11">Copy CSV</Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {offers.map((offer, i) => (
          <Card key={i} className="border-border">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Offer {i + 1}</h3>
                {offers.length > 2 && (
                  <Button variant="ghost" size="sm" className="min-h-11 px-2" onClick={() => removeOffer(i)} aria-label={`Remove offer ${i + 1}`}>
                    Remove
                  </Button>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor={`title-${i}`}>Title</Label>
                <Input id={`title-${i}`} value={offer.title} onChange={e => setOffer(i, 'title', e.target.value)} placeholder="e.g. Senior Engineer" className="min-h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`salary-${i}`}>Salary ($/yr)</Label>
                <Input id={`salary-${i}`} type="number" inputMode="decimal" min="0" value={offer.salary} onChange={e => setOffer(i, 'salary', e.target.value)} placeholder="120000" className="min-h-11" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor={`bonus-${i}`}>Bonus ($/yr)</Label>
                  <Input id={`bonus-${i}`} type="number" inputMode="decimal" min="0" value={offer.bonus} onChange={e => setOffer(i, 'bonus', e.target.value)} placeholder="10000" className="min-h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`equity-${i}`}>Equity ($/yr)</Label>
                  <Input id={`equity-${i}`} type="number" inputMode="decimal" min="0" value={offer.equity} onChange={e => setOffer(i, 'equity', e.target.value)} placeholder="5000" className="min-h-11" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor={`commute-${i}`}>Commute (min)</Label>
                  <Input id={`commute-${i}`} type="number" inputMode="decimal" min="0" value={offer.commute} onChange={e => setOffer(i, 'commute', e.target.value)} placeholder="30" className="min-h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`insurance-${i}`}>Insurance ($/mo)</Label>
                  <Input id={`insurance-${i}`} type="number" inputMode="decimal" min="0" value={offer.insurance} onChange={e => setOffer(i, 'insurance', e.target.value)} placeholder="200" className="min-h-11" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`pto-${i}`}>PTO (days)</Label>
                <Input id={`pto-${i}`} type="number" inputMode="decimal" min="0" value={offer.pto} onChange={e => setOffer(i, 'pto', e.target.value)} placeholder="20" className="min-h-11" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-border">
        <CardContent className="space-y-6 p-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="weight-salary">Salary weight: {settings.weightSalary}</Label>
              <Slider id="weight-salary" min={0} max={100} step={5} value={[settings.weightSalary]} onValueChange={([v]) => set({ weightSalary: v })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weight-growth">Growth weight: {settings.weightGrowth}</Label>
              <Slider id="weight-growth" min={0} max={100} step={5} value={[settings.weightGrowth]} onValueChange={([v]) => set({ weightGrowth: v })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weight-culture">Culture weight: {settings.weightCulture}</Label>
              <Slider id="weight-culture" min={0} max={100} step={5} value={[settings.weightCulture]} onValueChange={([v]) => set({ weightCulture: v })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weight-commute">Commute weight: {settings.weightCommute}</Label>
              <Slider id="weight-commute" min={0} max={100} step={5} value={[settings.weightCommute]} onValueChange={([v]) => set({ weightCommute: v })} className="min-h-11" />
            </div>
          </div>

          {!hasAnyData && (
            <p className="text-sm text-muted-foreground">Enter a salary for at least one offer to see results.</p>
          )}

          {hasAnyData && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 pr-4 font-medium">Offer</th>
                      <th className="text-right py-2 px-2 font-medium">Total Comp</th>
                      <th className="text-right py-2 px-2 font-medium">Effective Hourly</th>
                      <th className="text-right py-2 pl-2 font-medium">Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {computed.map((c, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        <td className="py-2 pr-4 font-medium">{c.title}</td>
                        <td className="text-right py-2 px-2">${c.totalComp.toLocaleString()}</td>
                        <td className="text-right py-2 px-2">${c.effectiveHourly.toFixed(2)}</td>
                        <td className="text-right py-2 pl-2">
                          <Badge variant="secondary" className="min-h-8">{c.score.toFixed(1)}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-2">
                {computed.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-24 truncate text-xs text-muted-foreground">{c.title}</span>
                    <div className="h-6 flex-1 rounded bg-muted overflow-hidden">
                      <div className="h-full rounded bg-primary" style={{ width: `${(c.score / maxScore) * 100}%` }} />
                    </div>
                    <span className="w-12 text-right text-xs font-medium">{c.score.toFixed(1)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
