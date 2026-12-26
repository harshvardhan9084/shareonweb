'use client'

// Type Scale Generator — builds a modular type scale from a base size and ratio.
// All math happens locally on this device; no data leaves the browser.

import { useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const RATIOS = [
  { label: 'Minor Second', value: 1.067 },
  { label: 'Major Second', value: 1.125 },
  { label: 'Minor Third', value: 1.2 },
  { label: 'Major Third', value: 1.25 },
  { label: 'Perfect Fourth', value: 1.333 },
  { label: 'Augmented Fourth', value: 1.414 },
  { label: 'Perfect Fifth', value: 1.5 },
  { label: 'Golden Ratio', value: 1.618 },
]

export function TypeScaleGenTool() {
  const [settings, setSettings] = useToolSettings('type-scale-gen', {
    base: 16,
    ratio: 1.25,
    stepsUp: 4,
    stepsDown: 2,
    customRatio: '',
  })

  const [base, setBase] = useState(settings.base)
  const [ratio, setRatio] = useState(settings.ratio)
  const [stepsUp, setStepsUp] = useState(settings.stepsUp)
  const [stepsDown, setStepsDown] = useState(settings.stepsDown)
  const [customRatio, setCustomRatio] = useState(settings.customRatio)

  const ratioPreset = RATIOS.find((r) => r.value === ratio)
  const displayRatio = customRatio !== '' ? parseFloat(customRatio) : ratioPreset?.value ?? ratio

  const scale = useMemo(() => {
    if (!base || base <= 0 || !displayRatio || displayRatio <= 0 || isNaN(displayRatio)) {
      return []
    }
    const steps: { step: number; px: number; rem: number; ratio: string }[] = []
    for (let s = -stepsDown; s <= stepsUp; s++) {
      const px = base * Math.pow(displayRatio, s)
      steps.push({
        step: s,
        px,
        rem: px / 16,
        ratio: s === 0 ? '1' : displayRatio.toFixed(3),
      })
    }
    return steps
  }, [base, displayRatio, stepsUp, stepsDown])

  const textOutput = useMemo(() => {
    if (scale.length === 0) return ''
    return scale
      .map((s) => `Step ${s.step >= 0 ? '+' : ''}${s.step}: ${Math.round(s.px * 100) / 100}px / ${Math.round(s.rem * 1000) / 1000}rem`)
      .join('\n')
  }, [scale])

  const cssOutput = useMemo(() => {
    if (scale.length === 0) return ''
    const lines = scale.map((s) => {
      const name = `--text-${s.step >= 0 ? 'up' : 'down'}-${Math.abs(s.step)}`
      return `  ${name}: ${Math.round(s.px * 100) / 100}px;`
    })
    return `:root {\n${lines.join('\n')}\n}`
  }, [scale])

  const handleBaseChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value)
    setBase(isNaN(v) ? 0 : v)
  }

  const handleCustomRatioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomRatio(e.target.value)
  }

  const handleRatioSelect = (value: string) => {
    const r = parseFloat(value)
    setRatio(r)
    setCustomRatio('')
  }

  const downloadOutput = () => {
    if (!textOutput) {
      toast.error('Nothing to download — check your base size and ratio.')
      return
    }
    const blob = new Blob([textOutput], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('type-scale.txt'))
  }

  const handleCopyText = () => {
    if (!textOutput) {
      toast.error('Nothing to copy — check your base size and ratio.')
      return
    }
    copyWithFeedback(textOutput)
  }

  const handleCopyCss = () => {
    if (!cssOutput) {
      toast.error('Nothing to copy — check your base size and ratio.')
      return
    }
    copyWithFeedback(cssOutput)
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="base-size">Base size (px)</Label>
          <Input
            id="base-size"
            type="number"
            min="1"
            value={base || ''}
            onChange={handleBaseChange}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ratio-select">Ratio</Label>
          <Select value={String(ratio)} onValueChange={handleRatioSelect}>
            <option value="">Custom</option>
            {RATIOS.map((r) => (
              <option key={r.value} value={String(r.value)}>
                {r.label} ({r.value})
              </option>
            ))}
          </Select>
          {!ratioPreset && (
            <Input
              id="custom-ratio"
              type="number"
              step="0.001"
              min="1"
              placeholder="e.g. 1.3"
              value={customRatio}
              onChange={handleCustomRatioChange}
              className="mt-2 min-h-11"
            />
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Steps up: {stepsUp}</Label>
        <Slider
          min={0}
          max={8}
          step={1}
          value={[stepsUp]}
          onValueChange={(v) => setStepsUp(v[0])}
          className="py-2"
        />
        <Label>Steps down: {stepsDown}</Label>
        <Slider
          min={0}
          max={8}
          step={1}
          value={[stepsDown]}
          onValueChange={(v) => setStepsDown(v[0])}
          className="py-2"
        />
      </div>

      {scale.length > 0 ? (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th className="p-3 font-medium">Step</th>
                  <th className="p-3 font-medium">Size (px)</th>
                  <th className="p-3 font-medium">Size (rem)</th>
                  <th className="p-3 font-medium">Ratio</th>
                </tr>
              </thead>
              <tbody>
                {scale.map((s) => (
                  <tr key={s.step} className="border-b last:border-0">
                    <td className="p-3">{s.step >= 0 ? '+' : ''}{s.step}</td>
                    <td className="p-3 font-mono">{Math.round(s.px * 100) / 100}</td>
                    <td className="p-3 font-mono">{Math.round(s.rem * 1000) / 1000}</td>
                    <td className="p-3 font-mono">{s.ratio}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleCopyText}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy as text
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleCopyCss}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy as CSS
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={downloadOutput}
            >
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter a valid base size and ratio to generate your scale.</p>
      )}
    </div>
  )
}
