'use client'

// Neumorphism Generator — creates soft-UI shadow pairs with a live preview.
// Everything runs locally in this tab; no server round-trips.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function NeumorphismGenTool() {
  const [settings, setSettings] = useToolSettings('neumorphism-gen', {
    base: '#e8e8e8',
    blur: 20,
    distance: 8,
    intensity: 0.6,
  })

  const [base, setBase] = useState(settings.base)
  const [blur, setBlur] = useState(settings.blur)
  const [distance, setDistance] = useState(settings.distance)
  const [intensity, setIntensity] = useState(settings.intensity)

  const updateSetting = useCallback(
    (key: string, value: string | number) => {
      if (key === 'base') { setBase(value as string); setSettings({ base: value as string }) }
      else if (key === 'blur') { setBlur(value as number); setSettings({ blur: value as number }) }
      else if (key === 'distance') { setDistance(value as number); setSettings({ distance: value as number }) }
      else { setIntensity(value as number); setSettings({ intensity: value as number }) }
    },
    [setSettings]
  )

  const hexToRgb = useCallback((hex: string): [number, number, number] => {
    const clean = hex.replace('#', '')
    if (clean.length !== 6) return [232, 232, 232]
    const num = parseInt(clean, 16)
    if (isNaN(num)) return [232, 232, 232]
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
  }, [])

  const shadowPair = useMemo(() => {
    const [r, g, b] = hexToRgb(base)
    const light = `rgba(255, 255, 255, ${intensity})`
    const dark = `rgba(0, 0, 0, ${intensity * 0.8})`
    const dist = distance
    const blurPx = blur
    return {
      css: `box-shadow: ${dist}px ${dist}px ${blurPx}px ${light}, -${dist}px -${dist}px ${blurPx}px ${dark};`,
      light,
      dark,
    }
  }, [base, blur, distance, intensity, hexToRgb])

  const handleDownload = useCallback(() => {
    if (!/^#[0-9a-fA-F]{6}$/.test(base)) {
      toast.error('Please enter a valid 6-digit hex color.')
      return
    }
    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Neumorphism Preview</title>
<style>
  body { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: ${base}; margin: 0; }
  .card { width: 240px; height: 240px; border-radius: 24px; background: ${base}; ${shadowPair.css} }
</style>
</head>
<body>
  <div class="card"></div>
</body>
</html>`
    downloadBlob(new Blob([html], { type: 'text/html' }), safeFilename('neumorphism-preview.html'))
  }, [base, shadowPair])

  const handleCopy = useCallback(() => {
    if (!/^#[0-9a-fA-F]{6}$/.test(base)) {
      toast.error('Please enter a valid 6-digit hex color.')
      return
    }
    copyWithFeedback(shadowPair.css)
  }, [base, shadowPair])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="base-color">Base color</Label>
            <div className="flex items-center gap-3">
              <Input
                id="base-color"
                type="color"
                value={base}
                onChange={(e) => updateSetting('base', e.target.value)}
                className="h-11 w-16 cursor-pointer p-1"
              />
              <Input
                id="base-hex"
                type="text"
                value={base}
                onChange={(e) => {
                  const v = e.target.value
                  if (/^#[0-9a-fA-F]{6}$/.test(v)) updateSetting('base', v)
                  else setBase(v)
                }}
                aria-label="Base color hex value"
                className="min-h-11 font-mono"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="blur">Blur</Label>
              <span className="text-sm text-muted-foreground">{blur}px</span>
            </div>
            <Slider
              id="blur"
              min={1}
              max={60}
              step={1}
              value={[blur]}
              onValueChange={(v) => updateSetting('blur', v[0])}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="distance">Distance</Label>
              <span className="text-sm text-muted-foreground">{distance}px</span>
            </div>
            <Slider
              id="distance"
              min={0}
              max={40}
              step={1}
              value={[distance]}
              onValueChange={(v) => updateSetting('distance', v[0])}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="intensity">Intensity</Label>
              <span className="text-sm text-muted-foreground">{Math.round(intensity * 100)}%</span>
            </div>
            <Slider
              id="intensity"
              min={0}
              max={1}
              step={0.05}
              value={[intensity]}
              onValueChange={(v) => updateSetting('intensity', v[0])}
              className="min-h-11"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              onClick={handleCopy}
              className="min-h-11 flex-1"
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy CSS
            </Button>
            <Button
              variant="outline"
              onClick={handleDownload}
              className="min-h-11 flex-1"
            >
              <Download className="mr-2 h-4 w-4" />
              Download HTML
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          <Label>Live preview</Label>
          <div
            className="flex min-h-[280px] items-center justify-center rounded-2xl border"
            style={{ background: base }}
          >
            <div
              className="h-40 w-40 rounded-3xl"
              style={{
                background: base,
                boxShadow: `${distance}px ${distance}px ${blur}px ${shadowPair.light}, -${distance}px -${distance}px ${blur}px ${shadowPair.dark}`,
              }}
            />
          </div>
          <pre className="overflow-x-auto rounded-lg border bg-background p-3 font-mono text-xs">
            {shadowPair.css}
          </pre>
        </div>
      </div>
    </div>
  )
}
