'use client'

// Spacing Scale Generator — builds a consistent 4/8-based spacing token scale
// as CSS custom properties, computed entirely in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip, downloadBlob, DownloadAllButton, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { base: 4, steps: 8, multiplier: 8, use4: true }

export function SpacingScaleGenTool() {
  const [settings, set] = useToolSettings('spacing-scale-gen', DEFAULTS)
  const [result, setResult] = useState('')

  const generate = useCallback(() => {
    const base = settings.base
    const stepCount = settings.steps
    const lines = [':root {']
    for (let i = 1; i <= stepCount; i++) {
      const value = i * base
      lines.push(`  --space-${i}: ${value}px;`)
    }
    lines.push('}')
    const css = lines.join('\n')
    setResult(css)
  }, [settings])

  useRunShortcut(generate)

  const handleMultiplierChange = useCallback((value: string) => {
    const mult = parseInt(value, 10)
    if (mult === 8) {
      set({ base: 4, multiplier: 8, use4: true })
    } else {
      set({ base: 5, multiplier: 10, use4: false })
    }
  }, [set])

  const handleUse4Change = useCallback((checked: boolean) => {
    if (checked) {
      set({ base: 4, multiplier: 8, use4: true })
    } else {
      set({ base: 5, multiplier: 10, use4: false })
    }
  }, [set])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Generate the scale first.')
      return
    }
    const blob = new Blob([result], { type: 'text/css' })
    downloadBlob(blob, 'spacing-scale.css')
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Scale math and CSS generation happen in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="base">Base unit: {settings.base}px</Label>
          <Slider
            id="base"
            min={2}
            max={16}
            step={1}
            value={[settings.base]}
            onValueChange={(val) => set({ base: val[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="steps">Steps: {settings.steps}</Label>
          <Slider
            id="steps"
            min={4}
            max={16}
            step={1}
            value={[settings.steps]}
            onValueChange={(val) => set({ steps: val[0] })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch id="use4" checked={settings.use4} onCheckedChange={handleUse4Change} />
          <Label htmlFor="use4">4/8 system</Label>
        </div>
        <div className="w-32">
          <Select value={String(settings.multiplier)} onValueChange={handleMultiplierChange}>
            <SelectTrigger id="multiplier" className="min-h-11">
              <SelectValue placeholder="Multiplier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="8">8 (4/8)</SelectItem>
              <SelectItem value="10">10 (5/10)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">
        Generate Scale
      </Button>

      {result && (
        <div className="space-y-3">
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-4 text-sm">
            <code>{result}</code>
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download .css
            </Button>
            <DownloadAllButton files={[{ name: 'spacing-scale.css', blob: new Blob([result], { type: 'text/css' }) }]} archiveName="spacing-scale.zip" />
          </div>
        </div>
      )}
    </div>
  )
}
