'use client'

// Social Card Template — design branded social media cards entirely in the browser.
// Picks a platform preset or custom size, sets a background image or gradient,
// adds styled text lines, previews live, and exports a PNG at exact dimensions.
// All rendering uses the Canvas API on this device — nothing leaves the tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  preset: 'instagram',
  width: 1080,
  height: 1080,
  bgType: 'gradient' as 'gradient' | 'image',
  gradientStart: '#6366f1',
  gradientEnd: '#a855f7',
  line1: 'Your headline here',
  line2: 'A supporting line',
  line3: '',
  font1: 'sans-serif',
  font2: 'sans-serif',
  font3: 'sans-serif',
  color1: '#ffffff',
  color2: '#ffffff',
  color3: '#ffffff',
}

const PRESETS = {
  instagram: { width: 1080, height: 1080, label: 'Instagram (1080×1080)' },
  x: { width: 1600, height: 900, label: 'X (1600×900)' },
  linkedin: { width: 1200, height: 627, label: 'LinkedIn (1200×627)' },
}

const FONTS = [
  { value: 'sans-serif', label: 'Sans-serif' },
  { value: 'serif', label: 'Serif' },
  { value: 'monospace', label: 'Monospace' },
  { value: 'cursive', label: 'Cursive' },
  { value: 'fantasy', label: 'Fantasy' },
]

export function SocialCardTemplateTool() {
  const [settings, set] = useToolSettings('social-card-template', DEFAULTS)
  const [bgFile, setBgFile] = useState<File | null>(null)
  const [bgUrl, setBgUrl] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handlePresetChange = useCallback((value: string) => {
    const p = PRESETS[value as keyof typeof PRESETS]
    set({ preset: value, width: p.width, height: p.height })
  }, [set])

  const handleBgFile = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setBgFile(file)
    setBgUrl(url)
    set({ bgType: 'image' })
  }, [set])

  const drawText = useCallback((ctx: CanvasRenderingContext2D) => {
    const lines = [
      { text: settings.line1, font: settings.font1, color: settings.color1 },
      { text: settings.line2, font: settings.font2, color: settings.color2 },
      { text: settings.line3, font: settings.font3, color: settings.color3 },
    ].filter((l) => l.text.trim())

    const linesCount = lines.length
    if (linesCount === 0) return

    const maxFont = Math.max(12, Math.floor(settings.height / (linesCount * 2.2)))
    const startY = settings.height / 2 - ((linesCount - 1) * (maxFont * 1.2)) / 2

    lines.forEach((line, i) => {
      ctx.font = `bold ${maxFont}px ${line.font}`
      ctx.fillStyle = line.color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(line.text, settings.width / 2, startY + i * maxFont * 1.2)
    })
  }, [settings])

  const renderCard = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = settings.width
    canvas.height = settings.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (settings.bgType === 'image' && bgUrl) {
      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0, settings.width, settings.height)
        drawText(ctx)
      }
      img.src = bgUrl
    } else {
      const grad = ctx.createLinearGradient(0, 0, settings.width, settings.height)
      grad.addColorStop(0, settings.gradientStart)
      grad.addColorStop(1, settings.gradientEnd)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, settings.width, settings.height)
      drawText(ctx)
    }
  }, [settings, bgUrl, drawText])

  useEffect(() => {
    renderCard()
  }, [renderCard])

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (settings.width < 100 || settings.height < 100 || settings.width > 4000 || settings.height > 4000) {
      toast.error('Dimensions must be between 100 and 4000 pixels.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      downloadBlob(blob, `social-card-${settings.width}x${settings.height}.png`)
    }, 'image/png')
  }, [settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab with the Canvas API — no files leave your device." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="preset">Platform preset</Label>
            <Select value={settings.preset} onValueChange={handlePresetChange}>
              <SelectTrigger id="preset" className="min-h-11 w-full">
                <span>{PRESETS[settings.preset as keyof typeof PRESETS].label}</span>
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
              <Label htmlFor="width">Width (px)</Label>
              <Input
                id="width"
                type="number"
                min={100}
                max={4000}
                value={settings.width}
                onChange={(e) => set({ width: parseInt(e.target.value) || 100 })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="height">Height (px)</Label>
              <Input
                id="height"
                type="number"
                min={100}
                max={4000}
                value={settings.height}
                onChange={(e) => set({ height: parseInt(e.target.value) || 100 })}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Background</Label>
            <div className="flex gap-2">
              <Button
                variant={settings.bgType === 'gradient' ? 'default' : 'outline'}
                className="min-h-11 flex-1"
                onClick={() => set({ bgType: 'gradient' })}
              >
                Gradient
              </Button>
              <Button
                variant={settings.bgType === 'image' ? 'default' : 'outline'}
                className="min-h-11 flex-1"
                onClick={() => set({ bgType: 'image' })}
              >
                Image
              </Button>
            </div>
            {settings.bgType === 'gradient' ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="grad-start">Start color</Label>
                  <Input
                    id="grad-start"
                    type="color"
                    value={settings.gradientStart}
                    onChange={(e) => set({ gradientStart: e.target.value })}
                    className="min-h-11 w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="grad-end">End color</Label>
                  <Input
                    id="grad-end"
                    type="color"
                    value={settings.gradientEnd}
                    onChange={(e) => set({ gradientEnd: e.target.value })}
                    className="min-h-11 w-full"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {bgFile ? (
                  <p className="text-sm text-muted-foreground">
                    {bgFile.name} ({formatBytes(bgFile.size)})
                  </p>
                ) : null}
                <DropZone
                  onFiles={handleBgFile}
                  title="Upload background image"
                  hint="PNG or JPG recommended"
                  accept="image/*"
                  multiple={false}
                />
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Text lines</Label>
            {[1, 2, 3].map((n) => (
              <div key={n} className="grid gap-2">
                <Input
                  value={settings[`line${n}` as keyof typeof settings] as string}
                  onChange={(e) => set({ [`line${n}`]: e.target.value })}
                  placeholder={`Line ${n}`}
                  className="min-h-11"
                  aria-label={`Line ${n} text`}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    value={settings[`font${n}` as keyof typeof settings] as string}
                    onValueChange={(v) => set({ [`font${n}`]: v })}
                  >
                    <SelectTrigger className="min-h-11 w-full" aria-label={`Line ${n} font`}>
                      <span>{FONTS.find((f) => f.value === settings[`font${n}` as keyof typeof settings])?.label}</span>
                    </SelectTrigger>
                    <SelectContent>
                      {FONTS.map((f) => (
                        <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="color"
                    value={settings[`color${n}` as keyof typeof settings] as string}
                    onChange={(e) => set({ [`color${n}`]: e.target.value })}
                    className="min-h-11 w-full"
                    aria-label={`Line ${n} color`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-lg border bg-background p-4">
          <canvas ref={canvasRef} className="mx-auto max-w-full rounded-md" />
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={downloadPng} className="min-h-11">
            Download PNG
          </Button>
        </div>
      </div>
    </div>
  )
}
