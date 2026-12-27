'use client'

// Color Blind Simulator — preview images through protanopia, deuteranopia,
// and tritanopia eyes. All processing happens in the browser with Canvas.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useFilePick, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { type: 'protanopia' }

const MATRICES: Record<string, number[]> = {
  protanopia: [0.56667, 0.43333, 0, 0.55833, 0.44167, 0, 0, 0.24167, 0.75833],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.43333, 0.56667, 0, 0.475, 0.525]
}

export function ColorBlindSimulateTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [settings, set] = useToolSettings('color-blind-simulate', DEFAULTS)

  const applySimulation = useCallback((img: HTMLImageElement) => {
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Could not create canvas.')
      return
    }
    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const m = MATRICES[settings.type]
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      data[i] = m[0] * r + m[1] * g + m[2] * b
      data[i + 1] = m[3] * r + m[4] * g + m[5] * b
      data[i + 2] = m[6] * r + m[7] * g + m[8] * b
    }
    ctx.putImageData(imageData, 0, 0)
    setPreview(canvas.toDataURL('image/png'))
  }, [settings.type])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('Pick an image file first.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        applySimulation(img)
      }
      img.onerror = () => toast.error('Could not read that image.')
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }, [applySimulation])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const download = useCallback(() => {
    if (!preview) return
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0)
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, `color-blind-${settings.type}.png`)
      }, 'image/png')
    }
    img.src = preview
  }, [preview, settings.type])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      {input}
      <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
        {image ? 'Choose another image' : 'Pick an image'}
      </Button>
      <div className="space-y-2">
        <label htmlFor="vision-type" className="text-sm font-medium">Vision type</label>
        <Select value={settings.type} onValueChange={(v) => set({ type: v })}>
          <SelectTrigger id="vision-type" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="protanopia">Protanopia (red-blind)</SelectItem>
            <SelectItem value="deuteranopia">Deuteranopia (green-blind)</SelectItem>
            <SelectItem value="tritanopia">Tritanopia (blue-blind)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {image && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-sm font-medium">Original</p>
            <img src={image.src} alt="Original" className="w-full rounded-md border" />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Simulated</p>
            {preview ? <img src={preview} alt="Simulated" className="w-full rounded-md border" /> : null}
          </div>
        </div>
      )}
      {preview && (
        <Button onClick={download} className="min-h-11 w-full sm:w-auto">
          Download PNG
        </Button>
      )}
    </div>
  )
}
