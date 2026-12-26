'use client'

// Color Blind Simulator — simulates protanopia, deuteranopia, and tritanopia
// by transforming each pixel with a standard color blindness matrix. Everything
// happens in this tab with the Canvas API; no image ever leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Download, Eye, ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  DropZone,
  PrivacyStrip,
  downloadBlob,
  formatBytes,
  safeFilename,
  useFilePick,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const MODES = [
  { id: 'protanopia', label: 'Protanopia', desc: 'Red-blind' },
  { id: 'deuteranopia', label: 'Deuteranopia', desc: 'Green-blind' },
  { id: 'tritanopia', label: 'Tritanopia', desc: 'Blue-blind' },
] as const

type ModeId = (typeof MODES)[number]['id']

// Standard simulation matrices (Machado et al.)
const MATRICES: Record<ModeId, number[]> = {
  protanopia: [0.56667, 0.43333, 0, 0.55833, 0.44167, 0, 0, 0.24167, 0.75833],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.43333, 0.56667, 0, 0.475, 0.525],
}

function applyMatrix(src: HTMLCanvasElement, dst: HTMLCanvasElement, m: number[]) {
  const sctx = src.getContext('2d')
  const dctx = dst.getContext('2d')
  if (!sctx || !dctx) return
  dst.width = src.width
  dst.height = src.height
  dctx.drawImage(src, 0, 0)
  const imageData = dctx.getImageData(0, 0, dst.width, dst.height)
  const d = imageData.data
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]
    const g = d[i + 1]
    const b = d[i + 2]
    d[i] = m[0] * r + m[1] * g + m[2] * b
    d[i + 1] = m[3] * r + m[4] * g + m[5] * b
    d[i + 2] = m[6] * r + m[7] * g + m[8] * b
  }
  dctx.putImageData(imageData, 0, 0)
}

export function ColorBlindSimulateTool() {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imageName, setImageName] = useState('')
  const [imageSize, setImageSize] = useState(0)
  const [mode, setMode] = useState<ModeId>('protanopia')
  const [showOriginal, setShowOriginal] = useState(false)
  const originalRef = useRef<HTMLCanvasElement>(null)
  const simulatedRef = useRef<HTMLCanvasElement>(null)
  const [settings, setSettings] = useToolSettings('color-blind-simulate', { mode: 'protanopia' as ModeId })

  const pickFile = useFilePick({ accept: 'image/*', multiple: false })

  const loadImage = useCallback(
    async (file: File) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        const canvas = originalRef.current
        if (!canvas) {
          URL.revokeObjectURL(url)
          return
        }
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        canvas.getContext('2d')?.drawImage(img, 0, 0)
        setImageUrl(url)
        setImageName(file.name)
        setImageSize(file.size)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        toast.error('Could not read that image. Try another file.')
      }
      img.src = url
    },
    [],
  )

  const simulate = useCallback(() => {
    const src = originalRef.current
    const dst = simulatedRef.current
    if (!src || !dst || !src.width) {
      toast.error('Add an image first.')
      return
    }
    applyMatrix(src, dst, MATRICES[mode])
    setShowOriginal(false)
  }, [mode])

  const download = useCallback(() => {
    const canvas = simulatedRef.current
    if (!canvas || !canvas.width) {
      toast.error('Simulate an image before downloading.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the download.')
        return
      }
      const base = safeFilename(imageName.replace(/\.\w+$/, '') || 'image')
      downloadBlob(blob, `${base}-${mode}.png`)
    }, 'image/png')
  }, [imageName, mode])

  const clear = useCallback(() => {
    if (imageUrl) URL.revokeObjectURL(imageUrl)
    setImageUrl(null)
    setImageName('')
    setImageSize(0)
    const src = originalRef.current
    const dst = simulatedRef.current
    if (src) src.width = 0
    if (dst) dst.width = 0
  }, [imageUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />

      {!imageUrl ? (
        <DropZone
          onFiles={(files) => {
            const file = files[0]
            if (file) void loadImage(file)
          }}
          onClick={() => void pickFile(loadImage)}
          accept="image/*"
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm">
              <ImagePlus className="h-4 w-4 text-muted-foreground" />
              <span className="max-w-[180px] truncate sm:max-w-[280px]">{imageName}</span>
              <span className="text-muted-foreground">{formatBytes(imageSize)}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11"
              onClick={() => void pickFile(loadImage)}
            >
              Replace
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11 text-destructive"
              onClick={clear}
            >
              <Trash2 className="mr-1 h-4 w-4" /> Clear
            </Button>
          </div>

          <div role="radiogroup" aria-label="Simulation type">
            <Label className="mb-2 block">Simulation type</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={mode === m.id}
                  onClick={() => {
                    setMode(m.id)
                    settings.mode = m.id
                  }}
                  className={cn(
                    'flex min-h-11 flex-col items-start justify-center rounded-md border px-3 py-2 text-left text-sm transition-colors',
                    mode === m.id
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:bg-muted',
                  )}
                >
                  <span className="font-medium">{m.label}</span>
                  <span className="text-xs text-muted-foreground">{m.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={simulate} className="min-h-11 flex-1">
              <Eye className="mr-2 h-4 w-4" /> Simulate
            </Button>
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => setShowOriginal((v) => !v)}
            >
              {showOriginal ? 'Show simulated' : 'Show original'}
            </Button>
          </div>

          <div className="relative overflow-hidden rounded-lg border">
            <canvas ref={simulatedRef} className="hidden" />
            <canvas
              ref={originalRef}
              className={cn('h-auto w-full', !showOriginal && 'hidden')}
            />
            {!showOriginal && imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt="Simulated color blind view"
                className="h-auto w-full"
              />
            )}
          </div>

          <Button
            variant="default"
            className="min-h-11 w-full sm:w-auto"
            onClick={download}
            disabled={!imageUrl}
          >
            <Download className="mr-2 h-4 w-4" /> Download PNG
          </Button>
        </>
      )}
    </div>
  )
}
