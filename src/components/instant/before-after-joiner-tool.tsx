'use client'

// Before/After Joiner — joins two images side by side or with a divider
// for comparison posts. Everything happens locally using the Canvas API.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  layout: 'side-by-side',
  divider: false,
  label: '',
}

export function BeforeAfterJoinerTool() {
  const [settings, set] = useToolSettings('before-after-joiner', DEFAULTS)
  const [beforeFile, setBeforeFile] = useState<File | null>(null)
  const [afterFile, setAfterFile] = useState<File | null>(null)
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null)
  const [afterUrl, setAfterUrl] = useState<string | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 })

  const loadImage = useCallback((file: File): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Could not load image'))
      img.src = url
    })
  }, [])

  const handleBefore = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    setBeforeFile(file)
    setBeforeUrl(URL.createObjectURL(file))
  }, [])

  const handleAfter = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    setAfterFile(file)
    setAfterUrl(URL.createObjectURL(file))
  }, [])

  const renderResult = useCallback(async () => {
    if (!beforeFile || !afterFile) {
      toast.error('Pick both a before and after image.')
      return
    }
    try {
      const [beforeImg, afterImg] = await Promise.all([
        loadImage(beforeFile),
        loadImage(afterFile),
      ])

      const width = Math.max(beforeImg.naturalWidth, afterImg.naturalWidth)
      const height = Math.max(beforeImg.naturalHeight, afterImg.naturalHeight)
      const canvas = document.createElement('canvas')
      const dividerWidth = settings.divider ? 4 : 0
      const labelHeight = settings.divider && settings.label ? 36 : 0
      const totalWidth = width * 2 + dividerWidth
      const totalHeight = height + labelHeight
      canvas.width = totalWidth
      canvas.height = totalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        toast.error('Canvas not supported.')
        return
      }

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, totalWidth, totalHeight)

      ctx.drawImage(beforeImg, 0, labelHeight, width, height)
      ctx.drawImage(afterImg, width + dividerWidth, labelHeight, width, height)

      if (settings.divider) {
        ctx.fillStyle = '#000000'
        ctx.fillRect(width, labelHeight, dividerWidth, height)
        if (settings.label) {
          ctx.fillStyle = '#000000'
          ctx.font = 'bold 16px sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText(settings.label, totalWidth / 2, 24)
        }
      }

      setCanvasSize({ width: totalWidth, height: totalHeight })
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/png')
      })
      if (!blob) {
        toast.error('Could not create image.')
        return
      }
      setResultBlob(blob)
      setResultUrl(URL.createObjectURL(blob))
    } catch {
      toast.error('Could not process images.')
    }
  }, [beforeFile, afterFile, loadImage, settings])

  useEffect(() => {
    if (beforeFile && afterFile) {
      const t = window.setTimeout(() => renderResult(), 0)
      return () => window.clearTimeout(t)
    }
  }, [beforeFile, afterFile, renderResult])

  const handleDownload = useCallback(() => {
    if (resultBlob) {
      downloadBlob(resultBlob, 'before-after.png')
    }
  }, [resultBlob])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Both images are processed locally on this device. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="before-input">Before image</Label>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => document.getElementById('before-input')?.click()}
            >
              {beforeFile ? beforeFile.name : 'Choose before image'}
            </Button>
            <Input
              id="before-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleBefore(e.target.files ? Array.from(e.target.files) : [])}
            />
          </div>
          {beforeFile && (
            <p className="text-xs text-muted-foreground">{formatBytes(beforeFile.size)}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="after-input">After image</Label>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => document.getElementById('after-input')?.click()}
            >
              {afterFile ? afterFile.name : 'Choose after image'}
            </Button>
            <Input
              id="after-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleAfter(e.target.files ? Array.from(e.target.files) : [])}
            />
          </div>
          {afterFile && (
            <p className="text-xs text-muted-foreground">{formatBytes(afterFile.size)}</p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="layout-select">Layout</Label>
          <Select
            value={settings.layout}
            onValueChange={(v) => set({ layout: v })}
          >
            <SelectTrigger id="layout-select" className="min-h-11 w-full">
              <span>{settings.layout === 'side-by-side' ? 'Side by side' : 'Split'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="side-by-side">Side by side</SelectItem>
              <SelectItem value="split">Split</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor="divider-switch">Show divider</Label>
            <p className="text-xs text-muted-foreground">Add a line between the two images.</p>
          </div>
          <Button
            id="divider-switch"
            variant="outline"
            className="min-h-11 min-w-11"
            aria-pressed={settings.divider}
            onClick={() => set({ divider: !settings.divider })}
          >
            {settings.divider ? 'On' : 'Off'}
          </Button>
        </div>

        {settings.divider && (
          <div className="space-y-2">
            <Label htmlFor="divider-label">Divider label (optional)</Label>
            <Input
              id="divider-label"
              value={settings.label}
              onChange={(e) => set({ label: e.target.value })}
              placeholder="e.g. VS"
              className="min-h-11"
            />
          </div>
        )}
      </div>

      {resultUrl && (
        <div className="space-y-4">
          <div className="rounded-md border bg-background p-3">
            { }
            <img
              src={resultUrl}
              alt="Joined before and after preview"
              className="max-h-96 w-full rounded object-contain"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              {canvasSize.width} × {canvasSize.height}px
            </p>
          </div>
          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            Download PNG
          </Button>
        </div>
      )}
    </div>
  )
}
