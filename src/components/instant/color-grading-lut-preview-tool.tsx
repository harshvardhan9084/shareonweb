'use client'

// Color Grading LUT Preview — apply LUT color grades to a still frame on a
// canvas, with exposure/contrast/saturation tweaks. All processing happens in
// this tab; the image never leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, safeFilename, copyWithFeedback, PrivacyStrip, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  preset: 'teal-orange',
  exposure: 0,
  contrast: 0,
  saturation: 0,
}

const PRESETS: Record<string, { name: string; matrix: number[] }> = {
  'teal-orange': {
    name: 'Teal & Orange',
    matrix: [
      1.1, 0.0, -0.1, 0, 0,
      0.0, 1.0, 0.0, 0, 0,
      -0.2, 0.0, 1.2, 0, 0,
      0, 0, 0, 1, 0,
    ],
  },
  monochrome: {
    name: 'Monochrome',
    matrix: [
      0.33, 0.33, 0.33, 0, 0,
      0.33, 0.33, 0.33, 0, 0,
      0.33, 0.33, 0.33, 0, 0,
      0, 0, 0, 1, 0,
    ],
  },
  vintage: {
    name: 'Vintage',
    matrix: [
      1.2, 0.1, 0.0, 0, 0,
      0.05, 0.95, 0.0, 0, 0,
      0.0, 0.05, 0.85, 0, 0,
      0, 0, 0, 1, 0,
    ],
  },
  cool: {
    name: 'Cool',
    matrix: [
      0.9, 0.0, 0.1, 0, 0,
      0.0, 1.0, 0.1, 0, 0,
      0.1, 0.1, 1.2, 0, 0,
      0, 0, 0, 1, 0,
    ],
  },
  warm: {
    name: 'Warm',
    matrix: [
      1.2, 0.1, 0.0, 0, 0,
      0.05, 1.05, 0.0, 0, 0,
      0.0, 0.0, 0.9, 0, 0,
      0, 0, 0, 1, 0,
    ],
  },
}

export function ColorGradingLutPreviewTool() {
  const [settings, set] = useToolSettings('color-grading-lut-preview', DEFAULTS)
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [customCube, setCustomCube] = useState<number[] | null>(null)
  const [gradedURL, setGradedURL] = useState('')
  const outCanvasRef = useRef<HTMLCanvasElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const isCube = file.name.toLowerCase().endsWith('.cube')
    if (isCube) {
      const reader = new FileReader()
      reader.onload = () => {
        const text = String(reader.result)
        const lines = text.split('\n').filter(l => l.trim() && !l.trim().startsWith('#'))
        const values: number[] = []
        for (const line of lines) {
          const parts = line.trim().split(/\s+/)
          if (parts.length === 3) {
            const r = parseFloat(parts[0]), g = parseFloat(parts[1]), b = parseFloat(parts[2])
            if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
              values.push(r, g, b)
            }
          }
        }
        if (values.length >= 9) {
          const m = [
            values[0], values[1], values[2], 0, 0,
            values[3], values[4], values[5], 0, 0,
            values[6], values[7], values[8], 0, 0,
            0, 0, 0, 1, 0,
          ]
          setCustomCube(m)
          set({ preset: 'custom' })
          toast.success('LUT loaded: ' + file.name)
        } else {
          toast.error('Invalid .cube file — need at least 3 RGB rows.')
        }
      }
      reader.onerror = () => toast.error('Could not read that file.')
      reader.readAsText(file)
      return
    }

    const img = new Image()
    img.onload = () => {
      setSource(img)
      setFileName(file.name)
      toast.success('Image loaded: ' + file.name)
    }
    img.onerror = () => toast.error('Could not read that image.')
    img.src = URL.createObjectURL(file)
  }, [set])

  const renderGrade = useCallback(() => {
    if (!source || !outCanvasRef.current) return
    const canvas = outCanvasRef.current
    canvas.width = source.width
    canvas.height = source.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const matrix = customCube || PRESETS[settings.preset].matrix
    ctx.drawImage(source, 0, 0)
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const d = imgData.data
    const exp = 1 + settings.exposure / 100
    const con = 1 + settings.contrast / 100
    const sat = 1 + settings.saturation / 100

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255

      const nr = matrix[0] * r + matrix[1] * g + matrix[2] * b
      const ng = matrix[5] * r + matrix[6] * g + matrix[7] * b
      const nb = matrix[10] * r + matrix[11] * g + matrix[12] * b
      r = nr; g = ng; b = nb

      r *= exp; g *= exp; b *= exp

      r = (r - 0.5) * con + 0.5
      g = (g - 0.5) * con + 0.5
      b = (b - 0.5) * con + 0.5

      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
      r = luma + (r - luma) * sat
      g = luma + (g - luma) * sat
      b = luma + (b - luma) * sat

      d[i] = Math.max(0, Math.min(255, r * 255))
      d[i + 1] = Math.max(0, Math.min(255, g * 255))
      d[i + 2] = Math.max(0, Math.min(255, b * 255))
    }
    ctx.putImageData(imgData, 0, 0)
    setGradedURL(canvas.toDataURL('image/png'))
  }, [source, settings, customCube])

  const downloadGraded = useCallback(() => {
    if (!gradedURL) {
      toast.error('Grade an image first.')
      return
    }
    const a = document.createElement('a')
    a.href = gradedURL
    a.download = safeFilename(fileName.replace(/\.\w+$/, '') + '-graded.png', 'graded.png')
    a.click()
  }, [gradedURL, fileName])

  const downloadJSON = useCallback(() => {
    if (!source) {
      toast.error('Load an image first.')
      return
    }
    const matrix = customCube || PRESETS[settings.preset].matrix
    const json = JSON.stringify({ preset: settings.preset, matrix }, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    downloadBlob(blob, safeFilename(fileName.replace(/\.\w+$/, '') + '-lut.json', 'lut.json'))
  }, [customCube, settings.preset, fileName, source])

  const copyJSON = useCallback(() => {
    if (!source) {
      toast.error('Load an image first.')
      return
    }
    const matrix = customCube || PRESETS[settings.preset].matrix
    copyWithFeedback(JSON.stringify({ preset: settings.preset, matrix }, null, 2))
  }, [customCube, settings.preset, source])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab — your image and LUT never leave your device." />

      <DropZone
        onFiles={handleFiles}
        title="Drop an image or .cube LUT"
        hint="PNG, JPG, or WebP for stills; .cube for LUTs"
        accept=".png,.jpg,.jpeg,.webp,.cube"
        multiple={false}
      />

      {source && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Original</Label>
            <img src={source.src} alt="Original" className="w-full rounded-md border" />
          </div>
          <div className="space-y-2">
            <Label>Graded</Label>
            {gradedURL ? (
              <img src={gradedURL} alt="Graded" className="w-full rounded-md border" />
            ) : (
              <div className="flex h-48 items-center justify-center rounded-md border text-sm text-muted-foreground">
                Adjust controls to preview
              </div>
            )}
          </div>
        </div>
      )}

      {source && (
        <div className="space-y-4 rounded-md border p-4">
          <div className="space-y-2">
            <Label htmlFor="preset-select">Preset</Label>
            <Select value={settings.preset} onValueChange={(v) => set({ preset: v, ...(v !== 'custom' ? { customCube: null } : {}) })}>
              <SelectTrigger id="preset-select" className="min-h-11">
                <SelectValue placeholder="Choose a preset" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PRESETS).map(([key, p]) => (
                  <SelectItem key={key} value={key}>{p.name}</SelectItem>
                ))}
                {customCube && <SelectItem value="custom">Custom LUT</SelectItem>}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="exposure">Exposure: {settings.exposure}%</Label>
            <Slider
              id="exposure"
              min={-50} max={50} step={1}
              value={[settings.exposure]}
              onValueChange={([v]) => set({ exposure: v })}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contrast">Contrast: {settings.contrast}%</Label>
            <Slider
              id="contrast"
              min={-50} max={50} step={1}
              value={[settings.contrast]}
              onValueChange={([v]) => set({ contrast: v })}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="saturation">Saturation: {settings.saturation}%</Label>
            <Slider
              id="saturation"
              min={-50} max={50} step={1}
              value={[settings.saturation]}
              onValueChange={([v]) => set({ saturation: v })}
              className="min-h-11"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={renderGrade} className="min-h-11">Apply Grade</Button>
            <Button variant="outline" onClick={downloadGraded} className="min-h-11" disabled={!gradedURL}>
              Download PNG
            </Button>
            <Button variant="outline" onClick={downloadJSON} className="min-h-11">
              Download JSON LUT
            </Button>
            <Button variant="ghost" onClick={copyJSON} className="min-h-11">
              Copy JSON
            </Button>
          </div>
        </div>
      )}

      <canvas ref={outCanvasRef} className="hidden" />
    </div>
  )
}
