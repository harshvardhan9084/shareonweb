'use client'

// Neumorphism Generator — creates soft-UI shadow pairs (outer + inset) with
// a live preview. All shadow math happens in this tab via plain browser APIs.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  base: '#e0e5ec',
  blur: 20,
  distance: 10,
  intensity: 1,
  preset: 'light',
}

const PRESETS = {
  light: { base: '#e0e5ec', label: 'Light gray' },
  dark: { base: '#2d2d3a', label: 'Dark slate' },
  warm: { base: '#f0e6d6', label: 'Warm cream' },
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean
  const num = parseInt(full, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

function mix(base: { r: number; g: number; b: number }, target: number, amount: number): number {
  return base.r + (target - base.r) * amount
}

function buildShadows(baseHex: string, blur: number, distance: number, intensity: number): { outer: string; inset: string } {
  const rgb = hexToRgb(baseHex)
  const light = { r: mix(rgb, 255, 0.8), g: mix(rgb, 255, 0.8), b: mix(rgb, 255, 0.8) }
  const dark = { r: mix(rgb, 0, 0.6), g: mix(rgb, 0, 0.6), b: mix(rgb, 0, 0.6) }
  const lightHex = rgbToHex(light.r, light.g, light.b)
  const darkHex = rgbToHex(dark.r, dark.g, dark.b)
  const d = distance * intensity
  const b = blur * intensity
  return {
    outer: `${d}px ${d}px ${b}px ${darkHex}, -${d}px -${d}px ${b}px ${lightHex}`,
    inset: `inset ${d}px ${d}px ${b}px ${darkHex}, inset -${d}px -${d}px ${b}px ${lightHex}`,
  }
}

export function NeumorphismGenTool() {
  const [settings, set] = useToolSettings('neumorphism-gen', DEFAULTS)

  const shadows = useMemo(
    () => buildShadows(settings.base, settings.blur, settings.distance, settings.intensity),
    [settings.base, settings.blur, settings.distance, settings.intensity]
  )

  const css = useMemo(
    () => `box-shadow: ${shadows.outer};
box-shadow: ${shadows.inset};`,
    [shadows]
  )

  const applyPreset = useCallback((key: string) => {
    const preset = PRESETS[key as keyof typeof PRESETS]
    if (preset) {
      set({ base: preset.base, preset: key })
    }
  }, [set])

  const handleCopy = useCallback(() => {
    copyWithFeedback(css)
  }, [css])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your colors and settings never leave your device." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-5">
          <div className="space-y-2">
            <Label>Preset</Label>
            <Select value={settings.preset} onValueChange={applyPreset}>
              <SelectTrigger id="preset-select" className="min-h-11 w-full">
                <SelectValue placeholder="Pick a preset" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PRESETS).map(([key, p]) => (
                  <SelectItem key={key} value={key}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="base-color">Base color</Label>
            <div className="flex items-center gap-3">
              <Input
                id="base-color"
                type="color"
                value={settings.base}
                onChange={(e) => set({ base: e.target.value })}
                className="h-11 w-16 cursor-pointer p-1"
              />
              <code className="flex-1 rounded-md border bg-background px-3 py-2 text-sm">{settings.base}</code>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="blur-slider">Blur — {settings.blur}px</Label>
            <Slider
              id="blur-slider"
              value={[settings.blur]}
              min={0}
              max={60}
              step={1}
              onValueChange={([v]) => set({ blur: v })}
              className="py-2"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="distance-slider">Distance — {settings.distance}px</Label>
            <Slider
              id="distance-slider"
              value={[settings.distance]}
              min={0}
              max={30}
              step={1}
              onValueChange={([v]) => set({ distance: v })}
              className="py-2"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="intensity-slider">Intensity — {Math.round(settings.intensity * 100)}%</Label>
            <Slider
              id="intensity-slider"
              value={[settings.intensity]}
              min={0}
              max={1}
              step={0.05}
              onValueChange={([v]) => set({ intensity: v })}
              className="py-2"
            />
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border bg-background p-6">
          <div
            className="flex h-40 w-40 items-center justify-center rounded-2xl transition-shadow duration-150"
            style={{ backgroundColor: settings.base, boxShadow: shadows.outer }}
            aria-label="Preview of outer shadow"
          >
            <div
              className="h-20 w-20 rounded-xl transition-shadow duration-150"
              style={{ backgroundColor: settings.base, boxShadow: shadows.inset }}
              aria-label="Preview of inset shadow"
            />
          </div>
          <p className="text-sm text-muted-foreground">Outer (left) and inset (right) preview</p>
        </div>
      </div>

      <div className="space-y-3">
        <Label htmlFor="css-output">Generated CSS</Label>
        <pre
          id="css-output"
          className="overflow-x-auto rounded-md border bg-background p-4 text-sm"
        >
          <code>{css}</code>
        </pre>
        <Button onClick={handleCopy} className="min-h-11 w-full sm:w-auto">
          Copy CSS
        </Button>
      </div>
    </div>
  )
}
