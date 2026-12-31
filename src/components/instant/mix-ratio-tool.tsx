'use client'

// Mix Ratio Calculator — calculate fuel and paint mix ratios by volume with
// exact amounts. Everything runs on-device, no server involved.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  ratioA: '50',
  ratioB: '1',
  total: '500',
  unit: 'ml',
  preset: 'fuel'
}

const PRESETS = {
  fuel: { label: 'Fuel (2-stroke)', a: '50', b: '1' },
  paint: { label: 'Paint + Hardener', a: '4', b: '1' },
  epoxy: { label: 'Epoxy Resin', a: '2', b: '1' }
}

export function MixRatioTool() {
  const [settings, set] = useToolSettings('mix-ratio', DEFAULTS)
  const [result, setResult] = useState<string | null>(null)

  const applyPreset = useCallback((key: string) => {
    const p = PRESETS[key as keyof typeof PRESETS]
    if (p) {
      set({ preset: key, ratioA: p.a, ratioB: p.b })
      setResult(null)
    }
  }, [set])

  const run = useCallback(() => {
    const a = parseFloat(settings.ratioA)
    const b = parseFloat(settings.ratioB)
    const total = parseFloat(settings.total)

    if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
      toast.error('Enter valid positive numbers for the ratio.')
      return
    }
    if (!Number.isFinite(total) || total <= 0) {
      toast.error('Enter a valid total volume.')
      return
    }

    const partA = (total * a) / (a + b)
    const partB = (total * b) / (a + b)
    const scale = total / (a + b)

    const fmt = (n: number) =>
      n >= 1000 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)

    const lines = [
      `Mix ratio: ${settings.ratioA}:${settings.ratioB}`,
      `Total volume: ${fmt(total)} ${settings.unit}`,
      `Component A: ${fmt(partA)} ${settings.unit}`,
      `Component B: ${fmt(partB)} ${settings.unit}`,
      `Batch scale: ${fmt(scale)} × base`
    ]

    setResult(lines.join('\n'))
  }, [settings])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('mix-ratio-result.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave this device." />

      <div className="space-y-2">
        <Label htmlFor="preset">Preset</Label>
        <Select value={settings.preset} onValueChange={applyPreset}>
          <SelectTrigger id="preset" className="min-h-11 w-full">
            <span>{PRESETS[settings.preset as keyof typeof PRESETS]?.label ?? 'Custom'}</span>
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PRESETS).map(([key, p]) => (
              <SelectItem key={key} value={key}>{p.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="ratioA">Component A parts</Label>
          <Input
            id="ratioA"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.ratioA}
            onChange={(e) => set({ ratioA: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ratioB">Component B parts</Label>
          <Input
            id="ratioB"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.ratioB}
            onChange={(e) => set({ ratioB: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div className="space-y-2">
          <Label htmlFor="total">Total volume</Label>
          <Input
            id="total"
            type="number"
            min="1"
            step="1"
            value={settings.total}
            onChange={(e) => set({ total: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="unit">Unit</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit" className="min-h-11 w-24">
              <span>{settings.unit}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ml">ml</SelectItem>
              <SelectItem value="L">L</SelectItem>
              <SelectItem value="oz">oz</SelectItem>
              <SelectItem value="gal">gal</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Calculate</Button>
        <TwoStepClear
          question="Clear this calculation?"
          onErase={() => {
            set({ ratioA: DEFAULTS.ratioA, ratioB: DEFAULTS.ratioB, total: DEFAULTS.total, unit: DEFAULTS.unit, preset: DEFAULTS.preset })
            setResult(null)
          }}
        />
      </div>

      {result && (
        <div className="space-y-3">
          <pre className="whitespace-pre-wrap rounded-md border bg-background p-4 text-sm font-mono">
            {result}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11 flex-1 sm:flex-none"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
            <Button
              variant="outline"
              className="min-h-11 flex-1 sm:flex-none"
              onClick={download}
            >
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
