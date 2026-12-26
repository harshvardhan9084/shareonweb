'use client'

// Saturation Tuner — lets the visitor adjust an image's color saturation with a
// slider and a live preview, then download the PNG result. All pixel math runs
// on the Canvas API in this tab, so the image never leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SaturationTuneTool() {
  const [source, setSource] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const originalRef = useRef<HTMLImageElement | null>(null)
  const { pick } = useFilePick()
  const [settings, setSettings] = useToolSettings('saturation-tune', { amount: 0 })
  const [amount, setAmount] = useState(settings.amount)

  const process = useCallback((img: HTMLImageElement, saturation: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const factor = 1 + saturation / 100
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const gray = 0.2989 * r + 0.587 * g + 0.114 * b
      data[i] = Math.min(255, Math.max(0, gray + (r - gray) * factor))
      data[i + 1] = Math.min(255, Math.max(0, gray + (g - gray) * factor))
      data[i + 2] = Math.min(255, Math.max(0, gray + (b - gray) * factor))
    }
    ctx.putImageData(imageData, 0, 0)
    setPreview(canvas.toDataURL('image/png'))
  }, [])

  const loadImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        originalRef.current = img
        setSource(reader.result as string)
        process(img, amount)
      }
      img.onerror = () => toast.error('Could not read that image file.')
      img.src = reader.result as string
    }
    reader.onerror = () => toast.error('Could not read that image file.')
    reader.readAsDataURL(file)
  }, [amount, process])

  const handlePick = useCallback(async () => {
    const file = await pick({ accept: 'image/*' })
    if (file) {
      setLoading(true)
      loadImage(file)
      setLoading(false)
    }
  }, [pick, loadImage])

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) {
      setLoading(true)
      loadImage(file)
      setLoading(false)
    }
  }, [loadImage])

  const handleSlider = useCallback((value: number[]) => {
    const v = value[0] ?? 0
    setAmount(v)
    setSettings({ amount: v })
    if (originalRef.current) process(originalRef.current, v)
  }, [process, settings])

  const handleDownload = useCallback(() => {
    if (!preview) return
    const a = document.createElement('a')
    a.href = preview
    a.download = safeFilename('saturation-tuned.png')
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    toast.success('Image downloaded.')
  }, [preview])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="saturation-slider">Saturation: {amount > 0 ? `+${amount}` : amount}</Label>
        <Slider
          id="saturation-slider"
          min={-100}
          max={100}
          step={1}
          value={[amount]}
          onValueChange={handleSlider}
          className="min-h-11"
          aria-label="Saturation amount"
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={handlePick} className="min-h-11 flex-1">
          <ImagePlus className="mr-2 h-4 w-4" />
          {source ? 'Replace image' : 'Pick an image'}
        </Button>
        {preview && (
          <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </Button>
        )}
      </div>
      <div
        className="relative overflow-hidden rounded-lg border border-border bg-background"
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
      >
        {!source && !loading && (
          <div className="flex min-h-64 items-center justify-center p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Drop an image here or click the button above to begin.
            </p>
          </div>
        )}
        {source && (
          <img src={source} alt="Original image" className="max-h-96 w-full object-contain" />
        )}
        {preview && (
          <div className="border-t border-border">
            <img src={preview} alt="Saturation preview" className="max-h-96 w-full object-contain" />
          </div>
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
