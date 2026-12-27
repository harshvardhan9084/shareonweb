'use client'

// Resolution Compare — compare resolutions, pixel counts and aspect ratios visually.
// Everything is computed in this tab with plain browser math and canvas drawing.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { preset: '1920x1080' }

const PRESETS: Record<string, { w: number; h: number; label: string }> = {
  '640x360': { w: 640, h: 360, label: '360p' },
  '854x480': { w: 854, h: 480, label: '480p' },
  '1280x720': { w: 1280, h: 720, label: '720p' },
  '1920x1080': { w: 1920, h: 1080, label: '1080p' },
  '2560x1440': { w: 2560, h: 1440, label: '1440p' },
  '3840x2160': { w: 3840, h: 2160, label: '4K UHD' },
  '7680x4320': { w: 7680, h: 4320, label: '8K UHD' },
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function formatPixels(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} MP`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} KP`
  return `${n} px`
}

function aspectLabel(w: number, h: number): string {
  const g = gcd(w, h)
  const aw = w / g
  const ah = h / g
  if (aw <= 100 && ah <= 100) return `${aw}:${ah}`
  return `${(w / h).toFixed(2)}:1`
}

export function ResolutionCompareTool() {
  const [settings, set] = useToolSettings('resolution-compare', DEFAULTS)
  const [customW, setCustomW] = useState('')
  const [customH, setCustomH] = useState('')

  const preset = PRESETS[settings.preset]
  const isCustom = settings.preset === 'custom'

  const w = useMemo(() => {
    if (isCustom) {
      const n = parseInt(customW, 10)
      return Number.isFinite(n) && n > 0 ? n : 0
    }
    return preset?.w ?? 0
  }, [isCustom, customW, preset])

  const h = useMemo(() => {
    if (isCustom) {
      const n = parseInt(customH, 10)
      return Number.isFinite(n) && n > 0 ? n : 0
    }
    return preset?.h ?? 0
  }, [isCustom, customH, preset])

  const valid = w > 0 && h > 0
  const pixels = valid ? w * h : 0
  const ratio = valid ? aspectLabel(w, h) : '—'

  const maxSide = Math.max(w, h)
  const scale = maxSide > 0 ? Math.min(1, 220 / maxSide) : 1
  const boxW = Math.max(8, Math.round(w * scale))
  const boxH = Math.max(8, Math.round(h * scale))

  const summary = useCallback(() => {
    if (!valid) {
      toast.error('Enter a valid width and height.')
      return
    }
    const label = isCustom ? `${w}×${h}` : `${preset?.label} (${w}×${h})`
    return `${label} — ${formatPixels(pixels)} — ${ratio}`
  }, [valid, isCustom, w, h, pixels, ratio, preset])

  const handleCopy = useCallback(() => {
    const text = summary()
    if (text) copyWithFeedback(text)
  }, [summary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab — nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="preset-select">Preset</Label>
        <Select value={settings.preset} onValueChange={(v) => set({ preset: v })}>
          <SelectTrigger id="preset-select" className="min-h-11 w-full">
            <SelectValue placeholder="Choose a preset" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PRESETS).map(([key, p]) => (
              <SelectItem key={key} value={key}>
                {p.label} — {p.w}×{p.h}
              </SelectItem>
            ))}
            <SelectItem value="custom">Custom</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isCustom && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="custom-w">Width (px)</Label>
            <Input
              id="custom-w"
              type="number"
              min="1"
              placeholder="1920"
              value={customW}
              onChange={(e) => setCustomW(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="custom-h">Height (px)</Label>
            <Input
              id="custom-h"
              type="number"
              min="1"
              placeholder="1080"
              value={customH}
              onChange={(e) => setCustomH(e.target.value)}
              className="min-h-11"
            />
          </div>
        </div>
      )}

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-sm">
              {valid ? `${w}×${h}` : 'Enter dimensions'}
            </Badge>
            <Badge variant="secondary" className="text-sm">
              {valid ? formatPixels(pixels) : '—'}
            </Badge>
            <Badge variant="secondary" className="text-sm">
              {ratio}
            </Badge>
          </div>

          <Separator />

          <div className="flex h-56 items-center justify-center rounded-md border bg-muted/40 p-4">
            {valid ? (
              <div
                className="rounded-sm border-2 border-primary bg-primary/20 transition-all duration-300"
                style={{ width: boxW, height: boxH }}
                aria-label={`Visual preview of ${w} by ${h} pixels`}
              />
            ) : (
              <p className="text-sm text-muted-foreground">Enter a width and height to see the frame.</p>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Frame preview is proportional and scaled to fit — it is not actual size.
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCopy} className="min-h-11">
          Copy summary
        </Button>
      </div>
    </div>
  )
}
