'use client'

// Color Blind Filter Matrix — renders an uploaded image in four simulated color
// vision types (protanopia, deuteranopia, tritanopia, achromatopsia) in a
// 2x2 grid, shows a difference score per view, and exports PNGs. All
// processing uses the Canvas API in this tab — nothing leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type VisionType = 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia'

const DEFAULTS = {
  protanopia: true,
  deuteranopia: true,
  tritanopia: true,
  achromatopsia: true,
}

const VISION_LABELS: Record<VisionType, string> = {
  protanopia: 'Protanopia',
  deuteranopia: 'Deuteranopia',
  tritanopia: 'Tritanopia',
  achromatopsia: 'Achromatopsia',
}

const VISION_MATRICES: Record<VisionType, number[]> = {
  protanopia: [0.567, 0.433, 0, 0, 0.558, 0.442, 0, 0, 0, 0.242, 0.758, 0, 0, 0, 0, 1],
  deuteranopia: [0.625, 0.375, 0, 0, 0.7, 0.3, 0, 0, 0, 0.3, 0.7, 0, 0, 0, 0, 1],
  tritanopia: [0.95, 0.05, 0, 0, 0, 0.433, 0.567, 0, 0, 0.475, 0.525, 0, 0, 0, 0, 1],
  achromatopsia: [0.299, 0.587, 0.114, 0, 0.299, 0.587, 0.114, 0, 0.299, 0.587, 0.114, 0, 0, 0, 0, 1],
}

export function ColorBlindFilterMatrixTool() {
  const [settings, set] = useToolSettings('color-blind-filter-matrix', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [previews, setPreviews] = useState<Record<VisionType, { dataUrl: string; score: number } | null>>({
    protanopia: null,
    deuteranopia: null,
    tritanopia: null,
    achromatopsia: null,
  })
  const [activePreview, setActivePreview] = useState<VisionType | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const applyMatrix = useCallback((img: HTMLImageElement, matrix: number[]): { dataUrl: string; score: number } => {
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return { dataUrl: '', score: 0 }

    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    let totalDiff = 0

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const nr = Math.min(255, Math.max(0, matrix[0] * r + matrix[1] * g + matrix[2] * b + matrix[3]))
      const ng = Math.min(255, Math.max(0, matrix[4] * r + matrix[5] * g + matrix[6] * b + matrix[7]))
      const nb = Math.min(255, Math.max(0, matrix[8] * r + matrix[9] * g + matrix[10] * b + matrix[11]))
      data[i] = nr
      data[i + 1] = ng
      data[i + 2] = nb
      totalDiff += Math.abs(r - nr) + Math.abs(g - ng) + Math.abs(b - nb)
    }

    ctx.putImageData(imageData, 0, 0)
    const score = Math.round((totalDiff / (data.length / 4) / 765) * 100)
    return { dataUrl: canvas.toDataURL('image/png'), score }
  }, [])

  const processImage = useCallback(
    (img: HTMLImageElement) => {
      const newPreviews = {} as Record<VisionType, { dataUrl: string; score: number } | null>
      ;(Object.keys(VISION_MATRICES) as VisionType[]).forEach((type) => {
        newPreviews[type] = applyMatrix(img, VISION_MATRICES[type])
      })
      setPreviews(newPreviews)
      setActivePreview(null)
    },
    [applyMatrix]
  )

  const handleFiles = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) {
        toast.error('No file selected.')
        return
      }
      if (!file.type.startsWith('image/')) {
        toast.error('Please choose an image file (JPG, PNG, WebP, GIF).')
        return
      }
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          imageRef.current = img
          setImage(img)
          setFileName(file.name)
          setFileSize(file.size)
          processImage(img)
        }
        img.onerror = () => toast.error('Could not read that image.')
        img.src = e.target?.result as string
      }
      reader.readAsDataURL(file)
    },
    [processImage]
  )

  const exportPreview = useCallback(
    (type: VisionType) => {
      const preview = previews[type]
      if (!preview) {
        toast.error('Generate a preview first.')
        return
      }
      fetch(preview.dataUrl)
        .then((res) => res.blob())
        .then((blob) => {
          const base = fileName.replace(/\.[^.]+$/, '') || 'image'
          downloadBlob(blob, `${base}-${type}.png`)
        })
        .catch(() => toast.error('Export failed.'))
    },
    [previews, fileName]
  )

  useEffect(() => {
    if (activePreview && canvasRef.current && imageRef.current) {
      const ctx = canvasRef.current.getContext('2d')
      if (!ctx) return
      const preview = previews[activePreview]
      if (!preview) return
      const img = new Image()
      img.onload = () => {
        if (canvasRef.current) {
          canvasRef.current.width = img.width
          canvasRef.current.height = img.height
          ctx.drawImage(img, 0, 0)
        }
      }
      img.src = preview.dataUrl
    }
  }, [activePreview, previews])

  const visionTypes = Object.keys(VISION_MATRICES) as VisionType[]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All image processing happens in this tab using the Canvas API. Nothing is uploaded." />
      <DropZone onFiles={handleFiles} title="Drop an image here" hint="JPG, PNG, WebP, or GIF — max a few MB" accept="image/*" multiple={false} />
      {image && (
        <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
          <span className="truncate">{fileName}</span>
          <span>{formatBytes(fileSize)}</span>
        </div>
      )}
      {image && (
        <div className="grid grid-cols-2 gap-3">
          {visionTypes.map((type) => {
            const preview = previews[type]
            const isOn = settings[type]
            return (
              <div key={type} className="space-y-2 rounded-lg border border-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-sm font-medium">{VISION_LABELS[type]}</Label>
                  <Switch
                    checked={isOn}
                    onCheckedChange={(checked) => set({ [type]: checked })}
                    aria-label={`Toggle ${VISION_LABELS[type]} preview`}
                  />
                </div>
                {isOn && preview && (
                  <>
                    <button
                      type="button"
                      className="block w-full cursor-pointer overflow-hidden rounded-md border border-border"
                      onClick={() => setActivePreview(type)}
                      aria-label={`Show ${VISION_LABELS[type]} preview in main canvas`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={preview.dataUrl} alt={`${VISION_LABELS[type]} simulation preview`} className="h-auto w-full" />
                    </button>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Diff score: {preview.score}%</span>
                      <Button variant="outline" size="sm" className="min-h-11" onClick={() => exportPreview(type)}>
                        Export PNG
                      </Button>
                    </div>
                  </>
                )}
                {isOn && !preview && (
                  <div className="flex h-24 items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground">
                    Processing…
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
      {activePreview && previews[activePreview] && (
        <div className="space-y-2">
          <Label>Main preview — {VISION_LABELS[activePreview]}</Label>
          <canvas ref={canvasRef} className="max-w-full rounded-md border border-border" aria-label={`${VISION_LABELS[activePreview]} preview canvas`} />
        </div>
      )}
      {!image && (
        <p className="text-center text-sm text-muted-foreground">
          Upload an image to see how it looks under different color vision types.
        </p>
      )}
    </div>
  )
}
