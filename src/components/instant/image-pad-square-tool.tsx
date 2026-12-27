'use client'

// Pad To Square — pads any image into a perfect square with a blurred or
// solid background fill. Everything runs on-device via the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  mode: 'blur' as 'blur' | 'solid',
  blur: 30,
  color: '#1a1a1a',
}

export function ImagePadSquareTool() {
  const [settings, set] = useToolSettings('image-pad-square', DEFAULTS)
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [resultUrl, setResultUrl] = useState<string>('')
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setSource(img)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image.')
    }
    img.src = url
  }, [])

  const renderSquare = useCallback(() => {
    if (!source || !canvasRef.current) return
    const canvas = canvasRef.current
    const size = Math.max(source.width, source.height)
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (settings.mode === 'blur') {
      ctx.filter = `blur(${settings.blur}px)`
      ctx.drawImage(source, -((size - source.width) / 2), -((size - source.height) / 2), size, size)
      ctx.filter = 'none'
    } else {
      ctx.fillStyle = settings.color
      ctx.fillRect(0, 0, size, size)
    }

    ctx.drawImage(source, (size - source.width) / 2, (size - source.height) / 2)

    canvas.toBlob((blob) => {
      if (!blob) return
      setResultBlob(blob)
      setResultUrl(URL.createObjectURL(blob))
    }, 'image/png')
  }, [source, settings])

  const download = useCallback(() => {
    if (!resultBlob) return
    downloadBlob(resultBlob, 'padded-square.png')
  }, [resultBlob])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves this device." />

      <DropZone
        onFiles={handleFiles}
        title="Drop an image here"
        hint="or click to browse — any format works"
        accept="image/*"
        multiple={false}
      />

      {source && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="mode-select">Fill mode</Label>
              <Select
                value={settings.mode}
                onValueChange={(v) => set({ mode: v as 'blur' | 'solid' })}
              >
                <SelectTrigger id="mode-select" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="blur">Blurred</SelectItem>
                  <SelectItem value="solid">Solid color</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {settings.mode === 'blur' ? (
              <div className="space-y-2">
                <Label htmlFor="blur-slider">Blur strength: {settings.blur}px</Label>
                <Slider
                  id="blur-slider"
                  min={0}
                  max={100}
                  step={1}
                  value={[settings.blur]}
                  onValueChange={(v) => set({ blur: v[0] })}
                  className="min-h-11"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="color-input">Background color</Label>
                <Input
                  id="color-input"
                  type="color"
                  value={settings.color}
                  onChange={(e) => set({ color: e.target.value })}
                  className="min-h-11 w-full"
                />
              </div>
            )}
          </div>

          <Button onClick={renderSquare} className="min-h-11 w-full sm:w-auto">
            Preview square
          </Button>

          {resultUrl && (
            <div className="space-y-3">
              <canvas ref={canvasRef} className="hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resultUrl}
                alt="Padded square preview"
                className="mx-auto max-h-96 rounded-lg border border-border"
              />
              <Button onClick={download} className="min-h-11 w-full sm:w-auto">
                Download PNG
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
