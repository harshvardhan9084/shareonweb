'use client'

// Mosaic Grid — build a dense mosaic wall from many small photos.
// Everything stays in this tab: your photos are read with the Canvas API
// and never leave your device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { useFilePick, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Shuffle } from 'lucide-react'

const DEFAULTS = { gap: 4, shuffle: false }

const COLS = 4
const TILE = 160
const PAD = 8

export function MosaicPhotoGridTool() {
  const [files, setFiles] = useState<File[]>([])
  const [result, setResult] = useState<string | null>(null)
  const [settings, set] = useToolSettings('mosaic-photo-grid', DEFAULTS)

  const buildMosaic = useCallback(async (list: File[]) => {
    if (!list.length) {
      toast.error('Pick at least one photo.')
      return
    }

    const imgs = await Promise.all(
      list.map(
        (f) =>
          new Promise<HTMLImageElement>((resolve, reject) => {
            const url = URL.createObjectURL(f)
            const img = new Image()
            img.onload = () => {
              URL.revokeObjectURL(url)
              resolve(img)
            }
            img.onerror = () => {
              URL.revokeObjectURL(url)
              reject(new Error('load failed'))
            }
            img.src = url
          })
      )
    ).catch(() => {
      toast.error('One of the files is not a readable image.')
      return null
    })

    if (!imgs) return

    const ordered = settings.shuffle ? [...imgs].sort(() => Math.random() - 0.5) : imgs
    const rows = Math.ceil(ordered.length / COLS)
    const w = COLS * TILE + (COLS - 1) * settings.gap + PAD * 2
    const h = rows * TILE + (rows - 1) * settings.gap + PAD * 2

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas is not available in this browser.')
      return
    }

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)

    ordered.forEach((img, i) => {
      const col = i % COLS
      const row = Math.floor(i / COLS)
      const x = PAD + col * (TILE + settings.gap)
      const y = PAD + row * (TILE + settings.gap)
      const scale = Math.max(TILE / img.width, TILE / img.height)
      const sw = img.width * scale
      const sh = img.height * scale
      const sx = (sw - TILE) / 2
      const sy = (sh - TILE) / 2
      ctx.drawImage(img, sx, sy, TILE, TILE, x, y, TILE, TILE)
    })

    setResult(canvas.toDataURL('image/png'))
  }, [settings.gap, settings.shuffle])

  const { pick, input } = useFilePick('image/*', true, false, (fs) => {
    setFiles(fs)
    buildMosaic(fs)
  })

  const onFiles = useCallback(
    (fs: File[]) => {
      setFiles(fs)
      buildMosaic(fs)
    },
    [buildMosaic]
  )

  const rerun = useCallback(() => {
    if (files.length) buildMosaic(files)
  }, [files, buildMosaic])

  const download = useCallback(() => {
    if (!result) return
    const a = document.createElement('a')
    a.href = result
    a.download = 'mosaic-grid.png'
    a.click()
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your photos are read with the Canvas API in this tab and never leave your device." />
      {input}
      <DropZone
        onFiles={onFiles}
        title="Drop photos here"
        hint="or click to browse — you can pick many at once"
        accept="image/*"
        multiple={true}
      />
      <div className="space-y-3 rounded-lg border p-4">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="gap">Gap</Label>
          <span className="text-sm text-muted-foreground">{settings.gap}px</span>
        </div>
        <Slider
          id="gap"
          min={0}
          max={24}
          step={2}
          value={[settings.gap]}
          onValueChange={(v) => set({ gap: v[0] })}
        />
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="shuffle">Shuffle order</Label>
          <Switch
            id="shuffle"
            checked={settings.shuffle}
            onCheckedChange={(v) => set({ shuffle: v })}
          />
        </div>
        <Button onClick={rerun} variant="outline" className="min-h-11 w-full">
          <Shuffle className="mr-2 h-4 w-4" />
          Rebuild mosaic
        </Button>
      </div>
      {result && (
        <div className="space-y-3">
          <div className="max-h-96 overflow-auto rounded-lg border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={result} alt="Mosaic grid preview" className="h-auto w-full" />
          </div>
          <Button onClick={download} className="min-h-11 w-full sm:w-auto">
            Download PNG
          </Button>
        </div>
      )}
    </div>
  )
}
