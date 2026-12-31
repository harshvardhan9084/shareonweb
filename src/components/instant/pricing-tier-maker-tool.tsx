'use client'

// Pricing Tier Designer — model good/better/best tiers with feature mapping.
// Everything runs locally: no uploads, no server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  tierNames: ['Good', 'Better', 'Best'],
  prices: ['0', '29', '99'],
  features: [
    { name: 'Basic feature', tiers: [true, true, true] },
    { name: 'Advanced feature', tiers: [false, true, true] },
    { name: 'Premium feature', tiers: [false, false, true] },
  ],
}

export function PricingTierMakerTool() {
  const [settings, set] = useToolSettings('pricing-tier-maker', DEFAULTS)
  const [output, setOutput] = useState('')

  const updateTierName = useCallback(
    (index: number, value: string) => {
      const tierNames = [...settings.tierNames]
      tierNames[index] = value
      set({ tierNames })
    },
    [settings.tierNames, set]
  )

  const updatePrice = useCallback(
    (index: number, value: string) => {
      const prices = [...settings.prices]
      prices[index] = value
      set({ prices })
    },
    [settings.prices, set]
  )

  const addFeature = useCallback(() => {
    const features = [
      ...settings.features,
      { name: '', tiers: [false, false, false] },
    ]
    set({ features })
  }, [settings.features, set])

  const removeFeature = useCallback(
    (index: number) => {
      const features = settings.features.filter((_, i) => i !== index)
      set({ features })
    },
    [settings.features, set]
  )

  const updateFeatureName = useCallback(
    (index: number, value: string) => {
      const features = settings.features.map((f, i) =>
        i === index ? { ...f, name: value } : f
      )
      set({ features })
    },
    [settings.features, set]
  )

  const toggleFeatureTier = useCallback(
    (featureIndex: number, tierIndex: number) => {
      const features = settings.features.map((f, i) => {
        if (i !== featureIndex) return f
        const tiers = [...f.tiers]
        tiers[tierIndex] = !tiers[tierIndex]
        return { ...f, tiers }
      })
      set({ features })
    },
    [settings.features, set]
  )

  const generate = useCallback(() => {
    const trimmedNames = settings.tierNames.map((n) => n.trim())
    const trimmedPrices = settings.prices.map((p) => p.trim())
    if (trimmedNames.some((n) => !n)) {
      toast.error('Give every tier a name.')
      return
    }
    if (trimmedPrices.some((p) => !p)) {
      toast.error('Set a price for every tier.')
      return
    }
    const validFeatures = settings.features.filter((f) => f.name.trim())
    if (validFeatures.length === 0) {
      toast.error('Add at least one feature.')
      return
    }

    const lines: string[] = []
    lines.push('| Tier | Price |')
    lines.push('| --- | --- |')
    settings.tierNames.forEach((name, i) => {
      lines.push(`| ${name.trim()} | ${settings.prices[i].trim()} |`)
    })
    lines.push('')
    lines.push('## Features')
    lines.push('')
    validFeatures.forEach((f) => {
      const marks = settings.tierNames.map((_, i) => (f.tiers[i] ? '✅' : '—'))
      lines.push(`- ${f.name.trim()}: ${marks.join(' | ')}`)
    })
    lines.push('')
    lines.push('Generated with Pricing Tier Designer (on-device).')
    setOutput(lines.join('\n'))
  }, [settings])

  const clearAll = useCallback(() => {
    set(DEFAULTS)
    setOutput('')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything stays in this tab. No server, no upload." />

      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {settings.tierNames.map((name, i) => (
            <div key={i} className="space-y-2">
              <Label htmlFor={`tier-${i}`}>Tier {i + 1}</Label>
              <Input
                id={`tier-${i}`}
                value={name}
                onChange={(e) => updateTierName(i, e.target.value)}
                placeholder="Tier name"
                className="min-h-11"
              />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {settings.prices.map((price, i) => (
            <div key={i} className="space-y-2">
              <Label htmlFor={`price-${i}`}>Price {i + 1}</Label>
              <Input
                id={`price-${i}`}
                value={price}
                onChange={(e) => updatePrice(i, e.target.value)}
                placeholder="0"
                className="min-h-11"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Features</h3>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addFeature}>
            <Plus className="h-4 w-4" /> Add feature
          </Button>
        </div>
        <div className="space-y-2">
          {settings.features.map((feature, fi) => (
            <div key={fi} className="flex flex-wrap items-center gap-2">
              <Input
                value={feature.name}
                onChange={(e) => updateFeatureName(fi, e.target.value)}
                placeholder="Feature name"
                className="min-h-11 flex-1 min-w-[160px]"
                aria-label={`Feature ${fi + 1} name`}
              />
              {settings.tierNames.map((_, ti) => (
                <label key={ti} className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Checkbox
                    checked={feature.tiers[ti]}
                    onCheckedChange={() => toggleFeatureTier(fi, ti)}
                    className="h-5 w-5"
                  />
                  <span className="hidden sm:inline">T{ti + 1}</span>
                </label>
              ))}
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeFeature(fi)}
                aria-label={`Remove feature ${fi + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11">
          <Check className="h-4 w-4" /> Generate
        </Button>
        <TwoStepClear question="Clear all tiers, prices, and features?" onErase={clearAll} />
      </div>

      {output && (
        <div className="space-y-2">
          <Label htmlFor="result">Markdown output</Label>
          <pre
            id="result"
            className="max-h-96 overflow-auto rounded-md border bg-background p-4 text-sm"
          >
            {output}
          </pre>
          <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(output)}>
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}
