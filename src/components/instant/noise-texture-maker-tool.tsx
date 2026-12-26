'use client'

// Noise Texture Maker — generates subtle noise/grain texture images using the
// Canvas API. Everything is computed on-device; no data leaves the tab.

import { useCallback, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function NoiseTextureMakerTool() {
  const settings = useToolSettings('noise-texture-maker-settings-v1', {
    grainSize: 4,
    intensity: 30,
    mode: 'mono',
    tint: '#cccccc',
  })

  const [previewUrl, setPreviewUrl] = useState('')

  const generateTexture = useCallback(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas not supported in this browser.')
      return
    }

    const imgData = ctx.createImageData(512, 512)
    const data = imgData.data
    const size = Math.max(1, Math.round(settings.grainSize))
    const amp = settings.intensity / 100

    for (let y = 0; y < 512; y += size) {
      for (let x = 0; x < 512; x += size) {
        const rand = Math.random() * 2 - 1
        const delta = Math.round(rand * amp * 255)

        let r: number
        let g: number
        let b: number

        if (settings.mode === 'mono') {
          const base = 128 + delta
          r = g = b = Math.max(0, Math.min(255, base))
        } else if (settings.mode === 'tint') {
          const hr = parseInt(settings.tint.slice(1, 3), 16)
          const hg = parseInt(settings.tint.slice(3, 5), 16)
          const hb = parseInt(settings.tint.slice(5, 7), 16)
          r = Math.max(0, Math.min(255, hr + delta))
          g = Math.max(0, Math.min(255, hg + delta))
          b = Math.max(0, Math.min(255, hb + delta))
        } else {
          r = Math.max(0, Math.min(255, 128 + Math.round(rand * amp * 255)))
          g = Math.max(0, Math.min(255, 128 + Math.round(rand * amp * 255)))
          b = Math.max(0, Math.min(255, 128 + Math.round(rand * amp * 255)))
        }

        const alpha = settings.mode === 'mono' ? 255 : 200
        for (let dy = 0; dy < size && y + dy < 512; dy++) {
          for (let dx = 0; dx < size && x + dx < 512; dx++) {
            const idx = ((y + dy) * 512 + (x + dx)) * 4
            data[idx] = r
            data[idx + 1] = g
            data[idx + 2] = b
            data[idx + 3] = alpha
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0)
    const url = canvas.toDataURL('image/png')
    setPreviewUrl(url)
  }, [settings.grainSize, settings.intensity, settings.mode, settings.tint])

  const downloadTexture = useCallback(() => {
    if (!previewUrl) {
      toast.error('Generate a texture first.')
      return
    }
    const byteString = atob(previewUrl.split(',')[1])
    const mimeString = previewUrl.split(',')[0].split(':')[1].split(';')[0]
    const ab = new ArrayBuffer(byteString.length)
    const ia = new Uint8Array(ab)
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i)
    }
    const blob = new Blob([ab], { type: mimeString })
    const name = safeFilename('noise-texture.png')
    downloadBlob(blob, name)
  }, [previewUrl])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs on this device. No data leaves your browser." />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="grain-size">Grain size</Label>
                <Badge variant="secondary">{settings.grainSize}px</Badge>
              </div>
              <Slider
                id="grain-size"
                min={1}
                max={12}
                step={1}
                value={[settings.grainSize]}
                onValueChange={(v) => settings.set({ grainSize: v[0] })}
                className="min-h-11"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="intensity">Intensity</Label>
                <Badge variant="secondary">{settings.intensity}%</Badge>
              </div>
              <Slider
                id="intensity"
                min={5}
                max={100}
                step={5}
                value={[settings.intensity]}
                onValueChange={(v) => settings.set({ intensity: v[0] })}
                className="min-h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mode">Color mode</Label>
              <Select value={settings.mode} onValueChange={(v) => settings.set({ mode: v })}>
                <SelectTrigger id="mode" className="min-h-11 w-full">
                  <SelectValue placeholder="Select mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mono">Monochrome</SelectItem>
                  <SelectItem value="tint">Color tint</SelectItem>
                  <SelectItem value="rgb">RGB noise</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {settings.mode === 'tint' && (
              <div className="space-y-2">
                <Label htmlFor="tint">Tint color</Label>
                <input
                  id="tint"
                  type="color"
                  value={settings.tint}
                  onChange={(e) => settings.set({ tint: e.target.value })}
                  className="h-11 w-full cursor-pointer rounded-md border border-border bg-background"
                />
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button onClick={generateTexture} className="min-h-11 flex-1">
                <RefreshCw className="mr-2 h-4 w-4" />
                Generate
              </Button>
              <Button variant="outline" onClick={downloadTexture} className="min-h-11 flex-1">
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </Card>

        <Card className="flex min-h-[320px] items-center justify-center p-4">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Generated noise texture preview"
              className="max-h-[320px] w-full rounded-md border border-border object-cover"
            />
          ) : (
            <div className="text-center text-sm text-muted-foreground">
              <p>Adjust settings and click Generate.</p>
              <p className="mt-1">Your texture preview will appear here.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
