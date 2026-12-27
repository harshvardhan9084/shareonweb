'use client'

// Compost C:N Mixer — estimates the carbon-to-nitrogen ratio and moisture of
// a compost pile from browns and greens, entirely on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const BROWNS = {
  straw: { name: 'Straw', cn: 80, moisture: 20 },
  leaves: { name: 'Dry leaves', cn: 60, moisture: 25 },
  sawdust: { name: 'Sawdust', cn: 400, moisture: 15 },
  cardboard: { name: 'Cardboard', cn: 350, moisture: 10 },
  paper: { name: 'Newspaper', cn: 175, moisture: 8 },
  woodchips: { name: 'Wood chips', cn: 500, moisture: 15 },
}

const GREENS = {
  grass: { name: 'Grass clippings', cn: 20, moisture: 75 },
  food: { name: 'Food scraps', cn: 15, moisture: 80 },
  manure: { name: 'Manure', cn: 20, moisture: 75 },
  seaweed: { name: 'Seaweed', cn: 19, moisture: 80 },
  alfalfa: { name: 'Alfalfa', cn: 15, moisture: 70 },
  coffee: { name: 'Coffee grounds', cn: 20, moisture: 65 },
}

const DEFAULTS = { brownType: 'leaves', greenType: 'grass' }

export function CompostCarbonNitrogenMixerTool() {
  const [settings, set] = useToolSettings('compost-carbon-nitrogen-mixer', DEFAULTS)
  const [brownWeight, setBrownWeight] = useState('')
  const [greenWeight, setGreenWeight] = useState('')
  const [result, setResult] = useState<{ cn: number; moisture: number; suggestion: string } | null>(null)

  const brown = BROWNS[settings.brownType as keyof typeof BROWNS]
  const green = GREENS[settings.greenType as keyof typeof GREENS]

  const run = useCallback(() => {
    const bw = parseFloat(brownWeight)
    const gw = parseFloat(greenWeight)
    if (!brownWeight || isNaN(bw) || bw <= 0) {
      toast.error('Enter a valid browns weight.')
      return
    }
    if (!greenWeight || isNaN(gw) || gw <= 0) {
      toast.error('Enter a valid greens weight.')
      return
    }

    const carbon = (bw * brown.cn) + (gw * green.cn)
    const nitrogen = bw + gw
    const cn = carbon / nitrogen
    const moisture = ((bw * brown.moisture) + (gw * green.moisture)) / nitrogen

    let suggestion = ''
    if (cn < 15) {
      suggestion = 'Your pile is too nitrogen-rich. Add more browns (e.g., dry leaves or straw) to raise the C:N ratio toward 25–30:1.'
    } else if (cn > 40) {
      suggestion = 'Your pile is too carbon-rich. Add more greens (e.g., grass clippings or food scraps) to lower the C:N ratio toward 25–30:1.'
    } else {
      suggestion = 'Your C:N ratio is within the ideal range. Keep the pile moist and turn it regularly.'
    }

    setResult({ cn, moisture, suggestion })
  }, [brownWeight, greenWeight, brown, green])

  const outputText = useMemo(() => {
    if (!result) return ''
    return `Estimated C:N ratio: ${result.cn.toFixed(1)}:1\nEstimated moisture: ${result.moisture.toFixed(0)}%\n${result.suggestion}`
  }, [result])

  const reset = useCallback(() => {
    setBrownWeight('')
    setGreenWeight('')
    setResult(null)
    set({ brownType: DEFAULTS.brownType, greenType: DEFAULTS.greenType })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab — no data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="brown-type">Browns (carbon-rich)</Label>
          <Select
            value={settings.brownType}
            onValueChange={(v) => set({ brownType: v })}
          >
            <SelectTrigger id="brown-type" className="min-h-11 w-full">
              <span>{brown.name}</span>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(BROWNS).map(([key, mat]) => (
                <SelectItem key={key} value={key}>{mat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="space-y-1">
            <Label htmlFor="brown-weight">Weight (lbs)</Label>
            <Input
              id="brown-weight"
              type="number"
              min="0.1"
              step="0.1"
              placeholder="e.g., 20"
              value={brownWeight}
              onChange={(e) => setBrownWeight(e.target.value)}
              className="min-h-11"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="green-type">Greens (nitrogen-rich)</Label>
          <Select
            value={settings.greenType}
            onValueChange={(v) => set({ greenType: v })}
          >
            <SelectTrigger id="green-type" className="min-h-11 w-full">
              <span>{green.name}</span>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(GREENS).map(([key, mat]) => (
                <SelectItem key={key} value={key}>{mat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="space-y-1">
            <Label htmlFor="green-weight">Weight (lbs)</Label>
            <Input
              id="green-weight"
              type="number"
              min="0.1"
              step="0.1"
              placeholder="e.g., 10"
              value={greenWeight}
              onChange={(e) => setGreenWeight(e.target.value)}
              className="min-h-11"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate C:N Ratio</Button>
        <TwoStepClear onErase={reset} className="min-h-11 w-full sm:w-auto" question="Clear all inputs and reset to defaults?" />
      </div>

      {result && (
        <div className="space-y-3 rounded-md border border-border bg-background p-4">
          <div className="flex flex-wrap gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Estimated C:N ratio</p>
              <p className="text-2xl font-semibold">{result.cn.toFixed(1)}:1</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Estimated moisture</p>
              <p className="text-2xl font-semibold">{result.moisture.toFixed(0)}%</p>
            </div>
          </div>
          <p className="text-sm">{result.suggestion}</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 whitespace-pre-wrap break-all rounded-md border border-border bg-background p-3 text-xs">{outputText}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(outputText)}>Copy</Button>
          </div>
        </div>
      )}
    </div>
  )
}
