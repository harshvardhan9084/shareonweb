'use client'

// CSS Noise Background — generates an SVG noise data URI and builds a CSS rule.
// Everything is done with plain browser APIs on this device.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  intensity: 0.5,
  opacity: 0.15,
  baseColor: '#f5f5f5'
}

function generateNoiseTile(intensity: number): string {
  const size = 200
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const imageData = ctx.createImageData(size, size)
  const data = imageData.data
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.floor(Math.random() * 255 * intensity)
    data[i] = v
    data[i + 1] = v
    data[i + 2] = v
    data[i + 3] = 255
  }
  ctx.putImageData(imageData, 0, 0)
  return canvas.toDataURL('image/png')
}

export function NoiseCssGenTool() {
  const [settings, set] = useToolSettings('noise-css-gen', DEFAULTS)

  const [svgDataUri, setSvgDataUri] = useState('')

  useEffect(() => {
    const t = setTimeout(() => {
      setSvgDataUri(generateNoiseTile(settings.intensity))
    }, 0)
    return () => clearTimeout(t)
  }, [settings.intensity])

  const cssOutput = useMemo(() => {
    if (!svgDataUri) return ''
    return `background-color: ${settings.baseColor};\nbackground-image: url("${svgDataUri}");\nbackground-size: 200px 200px;\nbackground-repeat: repeat;\nopacity: ${settings.opacity};`
  }, [svgDataUri, settings.baseColor, settings.opacity])

  const handleCopy = useCallback(() => {
    if (!cssOutput) {
      toast.error('Nothing to copy yet — adjust a slider first.')
      return
    }
    copyWithFeedback(cssOutput)
  }, [cssOutput])

  const handleDownload = useCallback(() => {
    if (!cssOutput) {
      toast.error('Nothing to download yet — adjust a slider first.')
      return
    }
    const blob = new Blob([cssOutput], { type: 'text/css' })
    downloadBlob(blob, 'noise-background.css')
  }, [cssOutput])

  const handleClear = useCallback(() => {
    set({ intensity: DEFAULTS.intensity, opacity: DEFAULTS.opacity, baseColor: DEFAULTS.baseColor })
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="intensity">Noise intensity: {Math.round(settings.intensity * 100)}%</Label>
          <Slider
            id="intensity"
            min={0}
            max={1}
            step={0.01}
            value={[settings.intensity]}
            onValueChange={(v) => set({ intensity: v[0] })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="opacity">Opacity: {Math.round(settings.opacity * 100)}%</Label>
          <Slider
            id="opacity"
            min={0}
            max={1}
            step={0.01}
            value={[settings.opacity]}
            onValueChange={(v) => set({ opacity: v[0] })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="base-color">Base color</Label>
          <div className="flex items-center gap-3">
            <Input
              id="base-color"
              type="color"
              value={settings.baseColor}
              onChange={(e) => set({ baseColor: e.target.value })}
              className="h-11 w-20"
            />
            <Input
              type="text"
              value={settings.baseColor}
              onChange={(e) => set({ baseColor: e.target.value })}
              className="min-h-11 font-mono text-sm"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border p-4">
        <div
          className="h-32 rounded-md border border-border"
          style={{
            backgroundColor: settings.baseColor,
            backgroundImage: svgDataUri ? `url("${svgDataUri}")` : undefined,
            backgroundSize: '200px 200px',
            opacity: settings.opacity
          }}
          aria-label="Noise preview"
          role="img"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="css-output">CSS output</Label>
        <pre
          id="css-output"
          className="min-h-24 overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-sm"
        >
          {cssOutput}
        </pre>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCopy} className="min-h-11">Copy CSS</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">Download .css</Button>
        <TwoStepClear
          question="Clear settings?"
          onErase={handleClear}
          className="min-h-11"
        />
      </div>
    </div>
  )
}