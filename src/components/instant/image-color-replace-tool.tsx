'use client'

// Color Replacer — swaps one color for another across an image with tolerance
// control. Uses the Canvas API to process pixels entirely on this device.

import { useCallback, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageColorReplaceTool() {
  const [settings, setSettings] = useToolSettings('image-color-replace', {
    tolerance: 30,
    source: '#ff0000',
    target: '#0000ff',
  })

  const [source, setSource] = useState<string>(settings.source)
  const [target, setTarget] = useState<string>(settings.target)
  const [tolerance, setTolerance] = useState<number>(settings.tolerance)
  const [preview, setPreview] = useState<string | null>(null)
  const [fileName, setFileName] = useState('image')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const originalImageRef = useRef<HTMLImageElement | null>(null)

  const processImage = useCallback((img: HTMLImageElement) => {
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data

    const srcR = parseInt(source.slice(1, 3), 16)
    const srcG = parseInt(source.slice(3, 5), 16)
    const srcB = parseInt(source.slice(5, 7), 16)
    const tgtR = parseInt(target.slice(1, 3), 16)
    const tgtG = parseInt(target.slice(3, 5), 16)
    const tgtB = parseInt(target.slice(5, 7), 16)
    const tol = tolerance

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const dist = Math.sqrt((r - srcR) ** 2 + (g - srcG) ** 2 + (b - srcB) ** 2)
      if (dist <= tol) {
        data[i] = tgtR
        data[i + 1] = tgtG
        data[i + 2] = tgtB
      }
    }

    ctx.putImageData(imageData, 0, 0)
    setPreview(canvas.toDataURL('image/png'))
    canvasRef.current = canvas
  }, [source, target, tolerance])

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please drop an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        originalImageRef.current = img
        processImage(img)
      }
      img.onerror = () => {
        toast.error('Could not read that image file.')
      }
      img.src = e.target?.result as string
    }
    reader.onerror = () => {
      toast.error('Could not read that file.')
    }
    reader.readAsDataURL(file)
    setFileName(safeFilename(file.name.replace(/\.[^.]*$/, '')))
  }, [processImage])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current) {
      toast.error('Drop an image first.')
      return
    }
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${fileName}-color-replaced.png`)
    }, 'image/png')
  }, [fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <DropZone onFile={handleFile} accept="image/*" />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="source-color">Source color</Label>
          <Input
            id="source-color"
            type="color"
            value={source}
            onChange={(e) => {
              setSource(e.target.value)
              if (originalImageRef.current) processImage(originalImageRef.current)
            }}
            className="h-11 w-full cursor-pointer"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="target-color">Target color</Label>
          <Input
            id="target-color"
            type="color"
            value={target}
            onChange={(e) => {
              setTarget(e.target.value)
              if (originalImageRef.current) processImage(originalImageRef.current)
            }}
            className="h-11 w-full cursor-pointer"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tolerance">Tolerance: {tolerance}</Label>
        <Slider
          id="tolerance"
          min={0}
          max={100}
          step={1}
          value={[tolerance]}
          onValueChange={(val) => {
            setTolerance(val[0])
            if (originalImageRef.current) processImage(originalImageRef.current)
          }}
          className="min-h-11"
        />
      </div>

      <Button
        onClick={handleDownload}
        className="min-h-11 w-full sm:w-auto"
      >
        <Download className="mr-2 h-4 w-4" />
        Download PNG
      </Button>

      {preview && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="overflow-hidden rounded-md border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Color replaced preview" className="h-auto w-full" />
          </div>
        </div>
      )}
    </div>
  )
}
