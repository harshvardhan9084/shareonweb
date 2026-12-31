'use client'

// Type Scale Generator — builds a modular font size scale from a base size
// and a ratio, with live preview, copy, and download. All math runs here.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { base: 16, ratio: 1.618, preset: 'golden' }

const PRESETS = {
  golden: { label: 'Golden Ratio', value: 1.618 },
  fourth: { label: 'Perfect Fourth', value: 1.333 },
  fifth: { label: 'Perfect Fifth', value: 1.5 },
  minor: { label: 'Minor Third', value: 1.2 },
  major: { label: 'Major Third', value: 1.25 },
}

const STEPS = [-4, -3, -2, -1, 0, 1, 2, 3, 4]
const STEP_LABELS: Record<number, string> = {
  [-4]: 'Caption',
  [-3]: 'Small',
  [-2]: 'Footnote',
  [-1]: 'Body small',
  0: 'Body',
  1: 'H5',
  2: 'H4',
  3: 'H3',
  4: 'H2',
}

export function TypeScaleGenTool() {
  const [settings, set] = useToolSettings('type-scale-gen', DEFAULTS)

  const ratio = useMemo(() => {
    if (settings.preset === 'custom') return settings.ratio
    return PRESETS[settings.preset as keyof typeof PRESETS]?.value ?? 1.618
  }, [settings.preset, settings.ratio])

  const sizes = useMemo(() => {
    return STEPS.map((step) => {
      const size = settings.base * Math.pow(ratio, step)
      return { step, size: Math.round(size * 100) / 100 }
    })
  }, [settings.base, ratio])

  const cssVars = useMemo(() => {
    return sizes
      .map(({ step, size }) => `  --text-${STEP_LABELS[step].toLowerCase().replace(/\s/g, '-')}: ${size}px;`)
      .join('\n')
  }, [sizes])

  const cssFile = useMemo(() => {
    return `:root {\n${cssVars}\n}`
  }, [cssVars])

  const handlePresetChange = useCallback(
    (value: string) => {
      if (value === 'custom') {
        set({ preset: 'custom', ratio: settings.ratio })
      } else {
        set({ preset: value, ratio: PRESETS[value as keyof typeof PRESETS].value })
      }
    },
    [set, settings.ratio]
  )

  const handleBaseChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = parseFloat(e.target.value)
      if (isNaN(v) || v <= 0) {
        set({ base: 0 })
        return
      }
      set({ base: v })
    },
    [set]
  )

  const handleCopy = useCallback(() => {
    if (!cssVars) return
    copyWithFeedback(cssVars)
  }, [cssVars])

  const handleDownload = useCallback(() => {
    if (!cssFile) return
    const blob = new Blob([cssFile], { type: 'text/css' })
    downloadBlob(blob, 'type-scale.css')
  }, [cssFile])

  const handleRun = useCallback(() => {
    if (!settings.base || settings.base <= 0) {
      toast.error('Enter a base size greater than 0.')
      return
    }
    if (ratio <= 1) {
      toast.error('Ratio must be greater than 1.')
      return
    }
    toast.success('Scale generated.')
  }, [settings.base, ratio])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All math happens in this tab — your values never leave your device." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="base-size">Base size (px)</Label>
            <Input
              id="base-size"
              type="number"
              min="1"
              step="0.5"
              value={settings.base || ''}
              onChange={handleBaseChange}
              className="min-h-11"
              placeholder="16"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ratio-preset">Ratio</Label>
            <Select value={settings.preset} onValueChange={handlePresetChange}>
              <SelectTrigger id="ratio-preset" className="min-h-11 w-full">
                <span>{settings.preset === 'custom' ? 'Custom' : PRESETS[settings.preset as keyof typeof PRESETS]?.label}</span>
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PRESETS).map(([key, { label }]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
                <SelectItem value="custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {settings.preset === 'custom' && (
            <div className="space-y-2">
              <Label htmlFor="custom-ratio">Custom ratio</Label>
              <Slider
                id="custom-ratio"
                min={1.01}
                max={2.5}
                step={0.001}
                value={[settings.ratio]}
                onValueChange={(v) => set({ ratio: v[0] })}
                className="min-h-11"
              />
              <p className="text-sm text-muted-foreground">
                {settings.ratio.toFixed(3)}
              </p>
            </div>
          )}

          <Button onClick={handleRun} className="min-h-11 w-full sm:w-auto">
            Generate scale
          </Button>
        </div>

        <div className="space-y-4">
          <div className="rounded-md border border-border p-4">
            <p className="mb-3 text-sm font-medium text-muted-foreground">Live preview</p>
            <div className="space-y-3">
              {sizes.map(({ step, size }) => (
                <div key={step} className="flex items-baseline gap-3">
                  <span
                    className="min-w-24 text-xs text-muted-foreground"
                    style={{ fontSize: `${Math.max(10, size * 0.5)}px` }}
                  >
                    {STEP_LABELS[step]}
                  </span>
                  <span
                    className="truncate text-foreground"
                    style={{ fontSize: `${size}px`, lineHeight: 1.2 }}
                  >
                    Ag
                  </span>
                  <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                    {size}px
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-border bg-background p-4">
            <pre className="overflow-x-auto text-xs leading-relaxed">
              <code>{cssVars}</code>
            </pre>
            <div className="mt-3 flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
                Copy CSS
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                Download .css
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
