'use client'

// Trip Insurance Compare — estimates premium ranges for basic, mid, and
// premium trip insurance tiers based on trip cost, destination, length, and
// traveler age. Runs entirely in the browser; no data is transmitted.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  tripCost: '3000',
  destination: 'north-america',
  tripLength: '7',
  travelerAge: '35',
  medicalLimit: '100000',
  cancellationLimit: '10000',
  bagLimit: '1000'
}

const REGION_FACTORS: Record<string, number> = {
  'north-america': 1,
  europe: 1.1,
  asia: 1.25,
  'south-america': 1.3,
  africa: 1.4,
  oceania: 1.2
}

const REGION_LABELS: Record<string, string> = {
  'north-america': 'North America',
  europe: 'Europe',
  asia: 'Asia',
  'south-america': 'South America',
  africa: 'Africa',
  oceania: 'Oceania'
}

const TIERS = [
  { id: 'basic', name: 'Basic', medicalBase: 0.0004, cancelBase: 0.0003, bagBase: 0.0002 },
  { id: 'mid', name: 'Mid', medicalBase: 0.0006, cancelBase: 0.0005, bagBase: 0.0003 },
  { id: 'premium', name: 'Premium', medicalBase: 0.0009, cancelBase: 0.0007, bagBase: 0.0004 }
]

export function TravelInsuranceCompareTool() {
  const [settings, set] = useToolSettings('travel-insurance-compare', DEFAULTS)
  const [showExport, setShowExport] = useState(false)

  const cost = parseFloat(settings.tripCost) || 0
  const length = parseFloat(settings.tripLength) || 0
  const age = parseFloat(settings.travelerAge) || 0
  const medicalLimit = parseFloat(settings.medicalLimit) || 0
  const cancellationLimit = parseFloat(settings.cancellationLimit) || 0
  const bagLimit = parseFloat(settings.bagLimit) || 0

  const ageFactor = age < 30 ? 0.9 : age <= 50 ? 1 : age <= 65 ? 1.3 : 1.6
  const regionFactor = REGION_FACTORS[settings.destination] || 1
  const lengthFactor = 1 + Math.max(0, length - 7) * 0.05

  const tiers = useMemo(() => {
    return TIERS.map((tier) => {
      const medicalPremium = cost * tier.medicalBase * ageFactor * regionFactor * lengthFactor * (medicalLimit / 100000)
      const cancelPremium = cost * tier.cancelBase * ageFactor * lengthFactor * (cancellationLimit / 10000)
      const bagPremium = cost * tier.bagBase * ageFactor * lengthFactor * (bagLimit / 1000)
      const total = medicalPremium + cancelPremium + bagPremium
      return {
        ...tier,
        medicalPremium,
        cancelPremium,
        bagPremium,
        low: Math.round(total * 0.85),
        high: Math.round(total * 1.15)
      }
    })
  }, [cost, ageFactor, regionFactor, lengthFactor, medicalLimit, cancellationLimit, bagLimit])

  const buildMarkdown = useCallback(() => {
    const lines: string[] = []
    lines.push('# Trip Insurance Comparison')
    lines.push('')
    lines.push(`- Trip cost: $${cost.toLocaleString()}`)
    lines.push(`- Destination: ${REGION_LABELS[settings.destination]}`)
    lines.push(`- Trip length: ${length} days`)
    lines.push(`- Traveler age: ${age}`)
    lines.push('')
    lines.push('| Tier | Premium Range | Medical | Cancellation | Bag Loss |')
    lines.push('| --- | --- | --- | --- | --- |')
    tiers.forEach((tier) => {
      lines.push(`| ${tier.name} | $${tier.low.toLocaleString()}–$${tier.high.toLocaleString()} | $${tier.medicalPremium.toFixed(0)} | $${tier.cancelPremium.toFixed(0)} | $${tier.bagPremium.toFixed(0)} |`)
    })
    lines.push('')
    lines.push('Coverage included in each tier:')
    lines.push('- Basic: emergency medical, trip cancellation, baggage loss')
    lines.push('- Mid: higher medical & cancellation limits, plus baggage delay')
    lines.push('- Premium: highest limits, plus trip interruption & medical evacuation')
    return lines.join('\n')
  }, [cost, length, age, settings.destination, tiers])

  const handleRun = useCallback(() => {
    if (!cost || cost <= 0) {
      toast.error('Enter a valid trip cost.')
      return
    }
    if (!length || length <= 0) {
      toast.error('Enter a valid trip length.')
      return
    }
    if (!age || age <= 0) {
      toast.error('Enter a valid traveler age.')
      return
    }
    setShowExport(true)
    toast.success('Comparison ready.')
  }, [cost, length, age])

  const handleExport = useCallback(() => {
    const md = buildMarkdown()
    downloadBlob(new Blob([md], { type: 'text/markdown' }), 'trip-insurance-compare.md')
  }, [buildMarkdown])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your trip details never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="trip-cost">Trip cost (USD)</Label>
          <Input
            id="trip-cost"
            type="number"
            inputMode="numeric"
            min="0"
            value={settings.tripCost}
            onChange={(e) => set({ tripCost: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="destination">Destination region</Label>
          <Select value={settings.destination} onValueChange={(v) => set({ destination: v })}>
            <SelectTrigger id="destination" className="min-h-11 w-full">
              <SelectValue placeholder="Select region" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(REGION_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="trip-length">Trip length (days)</Label>
          <Input
            id="trip-length"
            type="number"
            inputMode="numeric"
            min="1"
            value={settings.tripLength}
            onChange={(e) => set({ tripLength: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="traveler-age">Traveler age</Label>
          <Input
            id="traveler-age"
            type="number"
            inputMode="numeric"
            min="1"
            value={settings.travelerAge}
            onChange={(e) => set({ travelerAge: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="medical-limit">Medical limit (USD)</Label>
          <Input
            id="medical-limit"
            type="number"
            inputMode="numeric"
            min="0"
            step="10000"
            value={settings.medicalLimit}
            onChange={(e) => set({ medicalLimit: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cancellation-limit">Cancellation limit (USD)</Label>
          <Input
            id="cancellation-limit"
            type="number"
            inputMode="numeric"
            min="0"
            step="1000"
            value={settings.cancellationLimit}
            onChange={(e) => set({ cancellationLimit: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bag-limit">Bag loss limit (USD)</Label>
          <Input
            id="bag-limit"
            type="number"
            inputMode="numeric"
            min="0"
            step="100"
            value={settings.bagLimit}
            onChange={(e) => set({ bagLimit: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={handleRun} className="min-h-11 w-full sm:w-auto">Compare plans</Button>

      {showExport && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tier</TableHead>
                  <TableHead>Premium range</TableHead>
                  <TableHead>Medical</TableHead>
                  <TableHead>Cancellation</TableHead>
                  <TableHead>Bag loss</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tiers.map((tier) => (
                  <TableRow key={tier.id}>
                    <TableCell className="font-medium">{tier.name}</TableCell>
                    <TableCell>${tier.low.toLocaleString()}–${tier.high.toLocaleString()}</TableCell>
                    <TableCell>${tier.medicalPremium.toFixed(0)}</TableCell>
                    <TableCell>${tier.cancelPremium.toFixed(0)}</TableCell>
                    <TableCell>${tier.bagPremium.toFixed(0)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="rounded-md border bg-background p-3 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">What each tier covers</p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li><strong>Basic:</strong> emergency medical, trip cancellation, baggage loss</li>
              <li><strong>Mid:</strong> higher medical & cancellation limits, plus baggage delay</li>
              <li><strong>Premium:</strong> highest limits, plus trip interruption & medical evacuation</li>
            </ul>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={handleExport}>
              Export markdown
            </Button>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(buildMarkdown())}>
              Copy markdown
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
