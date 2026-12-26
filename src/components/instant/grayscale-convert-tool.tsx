'use client'

// Grayscale Converter — converts images to true grayscale using luminance
// presets (BT.601, BT.709, Average, Custom) entirely on-device via Canvas.

import { useCallback, useRef, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Preset = 'bt601' | 'bt709' | 'average' | 'custom'

const PRESETS: Record<Exclude<Preset, 'custom'>, [number, number, number]> = {
  bt601: [0.299, 0.587, 0.114],
  bt709: [0.2126, 0.7152, 0.0722],
  average: [0.333, 0.333, 0.333],
}

export function GrayscaleConvertTool() {
  const [settings, setSettings] = useToolSettings('grayscale-convert', {
    preset: 'bt601' as Preset,
    weights: [0.299, 0.587, 0.114],
  })

  const [src, setSrc] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [srcSize, setSrcSize] = useState(0)
  const [outSize, setOutSize] = useState(0)
  const [srcDim, setSrcDim] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const currentWeights = settings.preset === 'custom' ? settings.weights : PRESETS[settings.preset]

  const applyGrayscale = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return

    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data

    const [wr, wg, wb] = currentWeights
    for (let i = 0; i < data.length; i += 4) {
      const gray = data[i] * wr + data[i + 1] * wg + data[i + 2] * wb
      data[i] = gray
      data[i + 1] = gray
      data[i + 2] = gray
    }

    ctx.putImageData(imageData, 0, 0)
    setOutSize(canvas.toDataURL('image/png').length)
  }, [currentWeights])

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('That file is not an image.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setSrc(reader.result as string)
        setFileName(file.name)
        setSrcSize(file.size)
        setSrcDim(`${img.naturalWidth} × ${img.naturalHeight}px`)
        requestAnimationFrame(() => applyGrayscale(img))
      }
      img.onerror = () => toast.error('Could not read that image file.')
      img.src = reader.result as string
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  }, [applyGrayscale])

  const handlePresetChange = useCallback((value: string) => {
    const preset = value as Preset
    setSettings({ ...settings, preset })
    if (src) {
      const img = new Image()
      img.onload = () => applyGrayscale(img)
      img.src = src
    }
  }, [settings, src, applyGrayscale])

  const handleWeightChange = useCallback((index: number, value: number[]) => {
    const weights = [...settings.weights]
    weights[index] = value[0]
    setSettings({ ...settings, preset: 'custom', weights })
    if (src) {
      const img = new Image()
      img.onload = () => applyGrayscale(img)
      img.src = src
    }
  }, [settings, src, applyGrayscale])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const base = safeFilename(fileName.replace(/\.[^.]+$/, '') || 'image')
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${base}-grayscale.png`)
    }, 'image/png')
  }, [fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />

      {!src ? (
        <DropZone
          onFile={handleFile}
          accept="image/*"
          label="Drop an image here or click to browse"
          className="min-h-44"
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="min-h-7">{fileName}</Badge>
            <Badge variant="outline" className="min-h-7">{srcDim}</Badge>
            <Badge variant="outline" className="min-h-7">{formatBytes(srcSize)} → {formatBytes(outSize)}</Badge>
          </div>

          <Card>
            <CardContent className="p-3">
              <div className="flex items-center justify-center bg-muted/30 rounded-md p-2">
                <canvas ref={canvasRef} className="max-w-full h-auto rounded-md" />
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="preset">Luminance preset</Label>
              <Select value={settings.preset} onValueChange={handlePresetChange}>
                <SelectTrigger id="preset" className="min-h-11 w-full">
                  <SelectValue placeholder="Choose a preset" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bt601">BT.601 (standard)</SelectItem>
                  <SelectItem value="bt709">BT.709 (HD)</SelectItem>
                  <SelectItem value="average">Average</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {settings.preset === 'custom' && (
              <div className="space-y-4 rounded-md border p-4">
                {[
                  { label: 'Red weight', value: settings.weights[0], index: 0 },
                  { label: 'Green weight', value: settings.weights[1], index: 1 },
                  { label: 'Blue weight', value: settings.weights[2], index: 2 },
                ].map(({ label, value, index }) => (
                  <div key={label} className="space-y-2">
                    <Label>{label}</Label>
                    <Slider
                      value={[value]}
                      min={0}
                      max={1}
                      step={0.01}
                      onValueChange={(v) => handleWeightChange(index, v)}
                      className="min-h-11"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </Button>

          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={() => {
              setSrc(null)
              setFileName('')
              setSrcSize(0)
              setOutSize(0)
              setSrcDim('')
            }}
          >
            <ImagePlus className="mr-2 h-4 w-4" />
            Choose another image
          </Button>
        </>
      )}
    </div>
  )
}
