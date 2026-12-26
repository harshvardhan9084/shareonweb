'use client'

// Image Background Color — replaces transparency or edges with a solid color.
// Runs fully client-side on a canvas; no uploads, no server.

import { useCallback, useRef, useState } from 'react'
import { Download, ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  DropZone,
  PrivacyStrip,
  downloadBlob,
  safeFilename,
  useFilePick,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const PRESETS = ['#ffffff', '#000000', '#f8fafc', '#e2e8f0', '#fef3c7', '#dcfce7', '#dbeafe', '#fce7f3']

export function ImageBackgroundColorTool() {
  const [color, setColor] = useState('#ffffff')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const settings = useToolSettings('image-background-color-settings-v1', { lastColor: '#ffffff' })
  const { pick } = useFilePick()

  const draw = useCallback((src: string) => {
    const img = new Image()
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const w = img.naturalWidth
      const h = img.naturalHeight
      if (!w || !h) {
        toast.error('Could not read this image.')
        return
      }
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = color
      ctx.fillRect(0, 0, w, h)
      ctx.drawImage(img, 0, 0)
    }
    img.onerror = () => toast.error('Could not load that image.')
    img.src = src
  }, [color])

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    setImageUrl(url)
    setFileName(file.name)
    draw(url)
  }, [draw])

  const handlePick = useCallback(async () => {
    const file = await pick({ accept: 'image/*' })
    if (file) handleFile(file)
  }, [pick, handleFile])

  const handleColor = useCallback((c: string) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(c)) return
    setColor(c)
    settings.lastColor = c
    if (imageUrl) draw(imageUrl)
  }, [imageUrl, draw, settings])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !canvas.width) {
      toast.error('No image loaded yet.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const base = fileName ? fileName.replace(/\.[^.]+$/, '') : 'image'
      downloadBlob(blob, `${safeFilename(base)}-bg-${color.replace('#', '')}.png`)
    }, 'image/png')
  }, [fileName, color])

  const clear = useCallback(() => {
    setImageUrl(null)
    setFileName('')
    const canvas = canvasRef.current
    if (canvas) {
      canvas.width = 0
      canvas.height = 0
    }
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />

      {!imageUrl ? (
        <DropZone onFile={handleFile} accept="image/*" />
      ) : (
        <div className="space-y-4">
          <canvas ref={canvasRef} className="max-h-80 w-full rounded-lg border border-border bg-background object-contain" />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" className="min-h-11" onClick={handlePick}>
              <ImagePlus className="mr-2 h-4 w-4" />
              Replace Image
            </Button>
            <Button variant="outline" className="min-h-11" onClick={clear}>
              <Trash2 className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="bg-color">Background Color</Label>
        <div className="flex flex-wrap items-center gap-3">
          <Input
            id="bg-color"
            type="color"
            value={color}
            onChange={(e) => handleColor(e.target.value)}
            className="h-11 w-16 cursor-pointer p-1"
          />
          <Input
            id="bg-hex"
            type="text"
            value={color}
            onChange={(e) => {
              const v = e.target.value
              if (/^#[0-9a-fA-F]{6}$/.test(v)) handleColor(v)
              else setColor(v)
            }}
            onBlur={() => {
              if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
                setColor(settings.lastColor || '#ffffff')
                toast.error('Enter a valid hex color like #ff0000.')
              }
            }}
            className="min-h-11 w-32 font-mono"
            aria-label="Hex color value"
          />
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleColor(p)}
                className={`h-9 w-9 rounded-md border border-border transition-transform hover:scale-105 ${color === p ? 'ring-2 ring-primary ring-offset-2' : ''}`}
                style={{ backgroundColor: p }}
                aria-label={`Set background to ${p}`}
              />
            ))}
          </div>
        </div>
      </div>

      <Button onClick={download} disabled={!imageUrl} className="min-h-11 w-full sm:w-auto">
        <Download className="mr-2 h-4 w-4" />
        Download PNG
      </Button>
    </div>
  )
}
