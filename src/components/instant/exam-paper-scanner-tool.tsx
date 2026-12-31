'use client'

// Exam Paper Scanner — upload a photo or PDF of a handwritten exam sheet, view
// it with zoom/pan, fix brightness and contrast, auto-detect orientation, and
// download the adjusted page as a PNG. All pixel work happens locally via the
// Canvas API; no image data ever leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { RotateCw, ZoomIn, ZoomOut, Download } from 'lucide-react'
import { DropZone, downloadBlob, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { brightness: 0, contrast: 0, zoom: 1, rotation: 0 }

export function ExamPaperScannerTool() {
  const [settings, set] = useToolSettings('exam-paper-scanner', DEFAULTS)
  const [source, setSource] = useState<File | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [isPdf, setIsPdf] = useState(false)
  const [loading, setLoading] = useState(false)
  const [orientation, setOrientation] = useState<'portrait' | 'landscape' | 'unknown'>('unknown')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const renderToCanvas = useCallback((img: HTMLImageElement, brightness: number, contrast: number, rotation: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rad = (rotation * Math.PI) / 180
    const rotated = rotation % 180 !== 0
    const w = rotated ? img.height : img.width
    const h = rotated ? img.width : img.height
    canvas.width = w
    canvas.height = h
    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.rotate(rad)
    ctx.drawImage(img, -img.width / 2, -img.height / 2)
    ctx.restore()

    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data
    const c = contrast * 1.5
    const b = brightness * 2.55
    const factor = (259 * (c + 255)) / (255 * (259 - c))
    for (let i = 0; i < data.length; i += 4) {
      data[i] = Math.min(255, Math.max(0, factor * (data[i] - 128) + 128 + b))
      data[i + 1] = Math.min(255, Math.max(0, factor * (data[i + 1] - 128) + 128 + b))
      data[i + 2] = Math.min(255, Math.max(0, factor * (data[i + 2] - 128) + 128 + b))
    }
    ctx.putImageData(imageData, 0, 0)
  }, [])

  const detectOrientation = useCallback((img: HTMLImageElement) => {
    if (img.width > img.height) {
      setOrientation('landscape')
    } else if (img.height > img.width) {
      setOrientation('portrait')
    } else {
      setOrientation('unknown')
    }
  }, [])

  const handleImageLoad = useCallback((img: HTMLImageElement) => {
    detectOrientation(img)
    renderToCanvas(img, settings.brightness, settings.contrast, settings.rotation)
  }, [detectOrientation, renderToCanvas, settings.brightness, settings.contrast, settings.rotation])

  const loadFile = useCallback((file: File) => {
    setSource(file)
    setLoading(true)
    const isPdfFile = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    setIsPdf(isPdfFile)

    if (isPdfFile) {
      const url = URL.createObjectURL(file)
      setImageUrl(url)
      setLoading(false)
      toast.info('PDF preview shown. For pixel-level adjustment, export a page as PNG first.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        handleImageLoad(img)
        setImageUrl(reader.result as string)
        setLoading(false)
      }
      img.onerror = () => {
        setLoading(false)
        toast.error('Could not read that image file.')
      }
      img.src = reader.result as string
    }
    reader.onerror = () => {
      setLoading(false)
      toast.error('Could not read that file.')
    }
    reader.readAsDataURL(file)
  }, [handleImageLoad])

  const handleFiles = useCallback((files: File[]) => {
    if (!files || files.length === 0) {
      toast.error('No file selected.')
      return
    }
    const file = files[0]
    if (!file.type.startsWith('image/') && !file.type.includes('pdf')) {
      toast.error('Please upload an image or PDF file.')
      return
    }
    loadFile(file)
  }, [loadFile])

  useEffect(() => {
    if (imageUrl && !isPdf) {
      const img = new Image()
      img.onload = () => handleImageLoad(img)
      img.src = imageUrl
    }
  }, [settings.brightness, settings.contrast, settings.rotation, imageUrl, isPdf, handleImageLoad])

  const handleRotate = useCallback(() => {
    set({ rotation: (settings.rotation + 90) % 360 })
  }, [set, settings.rotation])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('No processed image to download yet.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'exam-paper-enhanced.png')
      } else {
        toast.error('Could not generate PNG.')
      }
    }, 'image/png')
  }, [])

  const adjustZoom = useCallback((delta: number) => {
    set({ zoom: Math.max(0.5, Math.min(4, settings.zoom + delta)) })
  }, [set, settings.zoom])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your exam papers never leave your device." />

      {!imageUrl && (
        <DropZone
          onFiles={handleFiles}
          title="Drop an exam scan here"
          hint="Photo or PDF, handwritten answer sheet"
          accept="image/*,application/pdf"
          multiple={false}
        />
      )}

      {imageUrl && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{isPdf ? 'PDF' : 'Image'}</Badge>
            {source && <Badge variant="outline">{formatBytes(source.size)}</Badge>}
            {orientation !== 'unknown' && (
              <Badge variant="outline">{orientation === 'portrait' ? 'Portrait' : 'Landscape'}</Badge>
            )}
          </div>

          <div className="relative overflow-hidden rounded-lg border bg-background" style={{ height: '420px' }}>
            {isPdf ? (
              <iframe src={imageUrl} className="h-full w-full" title="PDF preview" />
            ) : (
              <canvas
                ref={canvasRef}
                className="mx-auto block"
                style={{
                  transform: `scale(${settings.zoom})`,
                  transformOrigin: 'center center',
                  maxWidth: '100%',
                  maxHeight: '100%',
                }}
              />
            )}
          </div>

          {!isPdf && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => adjustZoom(-0.25)}
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => adjustZoom(0.25)}
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleRotate}
                aria-label="Rotate 90 degrees"
              >
                <RotateCw className="h-4 w-4" />
                Rotate
              </Button>
            </div>
          )}

          {!isPdf && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="brightness">Brightness: {settings.brightness}</Label>
                <Slider
                  id="brightness"
                  min={-100}
                  max={100}
                  step={1}
                  value={[settings.brightness]}
                  onValueChange={(v) => set({ brightness: v[0] })}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contrast">Contrast: {settings.contrast}</Label>
                <Slider
                  id="contrast"
                  min={-100}
                  max={100}
                  step={1}
                  value={[settings.contrast]}
                  onValueChange={(v) => set({ contrast: v[0] })}
                  className="min-h-11"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={handleDownload} className="min-h-11">
                  <Download className="mr-2 h-4 w-4" />
                  Download PNG
                </Button>
                <Button
                  variant="outline"
                  className="min-h-11"
                  onClick={() => {
                    setImageUrl(null)
                    setSource(null)
                    setIsPdf(false)
                    setOrientation('unknown')
                    set({ brightness: 0, contrast: 0, zoom: 1, rotation: 0 })
                  }}
                >
                  New scan
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
        </div>
      )}
    </div>
  )
}
