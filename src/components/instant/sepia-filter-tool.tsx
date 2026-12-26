'use client'

// Sepia Filter — applies adjustable sepia toning to an image entirely client-side.
// Uses Canvas API to compute the sepia effect; no image data leaves the device.

import { useCallback, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SepiaFilterTool() {
  const [source, setSource] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [settings, setSettings] = useToolSettings('sepia-filter', { strength: 70 })

  const applySepia = useCallback((img: HTMLImageElement, strength: number): string => {
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const s = strength / 100
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const tr = 0.393 * r + 0.769 * g + 0.189 * b
      const tg = 0.349 * r + 0.686 * g + 0.168 * b
      const tb = 0.272 * r + 0.534 * g + 0.131 * b
      data[i] = r + (tr - r) * s
      data[i + 1] = g + (tg - g) * s
      data[i + 2] = b + (tb - b) * s
    }
    ctx.putImageData(imageData, 0, 0)
    return canvas.toDataURL('image/png')
  }, [])

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setSource(reader.result as string)
        setFileName(file.name)
        setPreview(applySepia(img, settings.strength))
      }
      img.onerror = () => toast.error('Could not load that image. Try a different file.')
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [applySepia, settings.strength])

  const pickFile = useFilePick(handleFile)

  const handleStrength = useCallback((value: number[]) => {
    const strength = value[0]
    setSettings({ strength })
    if (source) {
      const img = new Image()
      img.onload = () => setPreview(applySepia(img, strength))
      img.src = source
    }
  }, [source, settings, applySepia])

  const handleDownload = useCallback(() => {
    if (!preview) return
    const base = safeFilename(fileName.replace(/\.[^.]+$/, '') || 'image')
    const link = document.createElement('a')
    link.href = preview
    link.download = `${base}-sepia.png`
    link.click()
    toast.success('Sepia image downloaded.')
  }, [preview, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your photo never leaves your device." />
      {!source ? (
        <DropZone onFile={handleFile} accept="image/*" label="Drop an image here or click to browse" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Card className="overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={source} alt="Original" className="h-auto w-full" />
              </Card>
              <p className="text-center text-sm text-muted-foreground">Original</p>
            </div>
            <div className="space-y-2">
              <Card className="overflow-hidden">
                {preview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Sepia preview" className="h-auto w-full" />
                )}
              </Card>
              <p className="text-center text-sm text-muted-foreground">Sepia Preview</p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="sepia-strength">Strength</Label>
              <span className="text-sm text-muted-foreground">{settings.strength}%</span>
            </div>
            <Slider
              id="sepia-strength"
              value={[settings.strength]}
              onValueChange={handleStrength}
              min={0}
              max={100}
              step={1}
              className="min-h-11"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={handleDownload} className="min-h-11">
              <Download className="mr-2 h-4 w-4" />
              Download PNG
            </Button>
            <Button variant="outline" onClick={pickFile} className="min-h-11">
              <ImagePlus className="mr-2 h-4 w-4" />
              Choose Different Image
            </Button>
          </div>
        </>
      )}
    </div>
  )
}