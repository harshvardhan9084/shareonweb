'use client'

// Opacity Scale Generator — turns a hex color into CSS opacity variables.
// All parsing and generation happens in the browser; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  step: '5',
  prefix: 'brand',
}

const STEPS = { '5': [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95], '10': [10, 20, 30, 40, 50, 60, 70, 80, 90], '25': [25, 50, 75] }

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null
  const num = parseInt(cleaned, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

export function OpacityScaleGenTool() {
  const [hex, setHex] = useState('')
  const [settings, set] = useToolSettings('opacity-scale-gen', DEFAULTS)

  const rgb = useMemo(() => hexToRgb(hex), [hex])

  const css = useMemo(() => {
    if (!rgb) return ''
    const steps = STEPS[settings.step as keyof typeof STEPS] ?? STEPS['5']
    const lines = steps.map(
      (opacity) => `  --${settings.prefix}-${opacity}: rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity / 100});`
    )
    return `:root {\n${lines.join('\n')}\n}`
  }, [rgb, settings.step, settings.prefix])

  const handleHexChange = useCallback((value: string) => {
    const next = value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6)
    setHex(next)
    if (value.length === 6 && !hexToRgb(value)) {
      toast.error('That does not look like a valid hex color.')
    }
  }, [])

  const handleCopy = useCallback(async () => {
    if (!css) return
    await copyWithFeedback(css)
  }, [css])

  const handleDownload = useCallback(() => {
    if (!css) return
    const blob = new Blob([css], { type: 'text/css' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${settings.prefix}-opacity.css`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSS file downloaded.')
  }, [css, settings.prefix])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your color never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="hex-input">Brand color (hex)</Label>
        <Input
          id="hex-input"
          value={hex}
          onChange={(e) => handleHexChange(e.target.value)}
          placeholder="6366F1"
          className="min-h-11 font-mono"
          inputMode="text"
          autoComplete="off"
          aria-describedby="hex-hint"
        />
        <p id="hex-hint" className="text-xs text-muted-foreground">6-digit hex, no # required.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="step-select">Step size</Label>
          <Select value={settings.step} onValueChange={(v) => set({ step: v })}>
            <SelectTrigger id="step-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select step" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5% steps</SelectItem>
              <SelectItem value="10">10% steps</SelectItem>
              <SelectItem value="25">25% steps</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="prefix-input">Variable prefix</Label>
          <Input
            id="prefix-input"
            value={settings.prefix}
            onChange={(e) => set({ prefix: e.target.value.replace(/[^a-zA-Z0-9-_]/g, '') })}
            className="min-h-11 font-mono"
            autoComplete="off"
          />
        </div>
      </div>

      {css ? (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-3">
            <pre className="max-h-64 overflow-auto text-xs leading-relaxed">{css}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">Copy CSS</Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">Download .css</Button>
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">Enter a valid hex color to see your scale.</p>
        </div>
      )}
    </div>
  )
}
