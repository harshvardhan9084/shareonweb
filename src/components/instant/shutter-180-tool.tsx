'use client'

// 180 Degree Shutter — calculates shutter speed from fps using the 180-degree
// shutter rule (shutter speed = 1 / (fps × 2)). Pure math, runs entirely in
// this tab. No data ever leaves the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { preset: '24' }

const PRESETS = [
  { value: '24', label: '24 fps (cinema)' },
  { value: '25', label: '25 fps (PAL)' },
  { value: '30', label: '30 fps (NTSC)' },
  { value: '48', label: '48 fps' },
  { value: '50', label: '50 fps' },
  { value: '60', label: '60 fps' },
  { value: '120', label: '120 fps' },
  { value: '240', label: '240 fps' },
]

function fractionFromFps(fps: number): string {
  const denominator = Math.round(fps * 2)
  return `1/${denominator}`
}

function secondsFromFps(fps: number): string {
  const seconds = 1 / (fps * 2)
  return seconds >= 1 ? `${seconds.toFixed(2)} s` : `${(seconds * 1000).toFixed(2)} ms`
}

export function Shutter180Tool() {
  const [settings, set] = useToolSettings('shutter-180', DEFAULTS)
  const [customFps, setCustomFps] = useState('')
  const [result, setResult] = useState<{ fps: number; fraction: string; seconds: string } | null>(null)

  const run = useCallback(() => {
    const fps = settings.preset === 'custom' ? parseFloat(customFps) : parseFloat(settings.preset)
    if (!fps || isNaN(fps) || fps <= 0) {
      toast.error('Enter a valid frame rate greater than zero.')
      return
    }
    if (fps > 10000) {
      toast.error('Frame rate is too high. Use a value under 10,000 fps.')
      return
    }
    setResult({ fps, fraction: fractionFromFps(fps), seconds: secondsFromFps(fps) })
  }, [settings.preset, customFps])

  const handleDownload = useCallback(() => {
    if (!result) return
    const text = `180 Degree Shutter\nFrame rate: ${result.fps} fps\nShutter speed: ${result.fraction} (${result.seconds})\nFormula: 1 / (fps × 2)\n`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'shutter-180.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The math runs in this tab. Your fps value never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="fps-preset">Frame rate preset</Label>
        <Select value={settings.preset} onValueChange={(v) => set({ preset: v })}>
          <SelectTrigger id="fps-preset" className="min-h-11 w-full">
            <span>{PRESETS.find((p) => p.value === settings.preset)?.label ?? 'Custom fps'}</span>
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
            <SelectItem value="custom">Custom fps</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.preset === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="custom-fps">Custom frame rate (fps)</Label>
          <Input
            id="custom-fps"
            type="number"
            min="1"
            step="0.001"
            inputMode="decimal"
            placeholder="e.g. 29.97"
            value={customFps}
            onChange={(e) => setCustomFps(e.target.value)}
            className="min-h-11"
          />
        </div>
      )}

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate shutter speed
      </Button>

      {result && (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Shutter speed at {result.fps} fps</p>
            <p className="text-2xl font-semibold">{result.fraction}</p>
            <p className="text-sm text-muted-foreground">({result.seconds})</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(result.fraction)}
            >
              Copy
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
