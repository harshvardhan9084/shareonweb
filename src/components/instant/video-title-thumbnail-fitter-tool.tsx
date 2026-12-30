'use client'

// Video Title Thumbnail Fitter — renders a video title onto a canvas thumbnail
// with auto-wrap, scaling, and a legibility score. All processing happens in
// this tab via the Canvas API; nothing is uploaded.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  size: '1280x720',
  fontSize: 72,
  background: '#0f172a',
}

const SIZES = [
  { id: '1280x720', label: '1280×720 (HD)', width: 1280, height: 720 },
  { id: '1920x1080', label: '1920×1080 (Full HD)', width: 1920, height: 1080 },
  { id: '640x360', label: '640×360 (SD)', width: 640, height: 360 },
]

const MAX_LINES = 4
const MAX_CHARS_PER_LINE = 28

export function VideoTitleThumbnailFitterTool() {
  const [title, setTitle] = useState('')
  const [settings, set] = useToolSettings('video-title-thumbnail-fitter', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [score, setScore] = useState(0)
  const [tooManyLines, setTooManyLines] = useState(false)
  const [blobSize, setBlobSize] = useState<number | null>(null)

  const activeSize = SIZES.find((s) => s.id === settings.size) ?? SIZES[0]
  const fontFamily = 'Arial, Helvetica, sans-serif'

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = activeSize.width
    canvas.height = activeSize.height
    ctx.fillStyle = settings.background
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    if (!title.trim()) {
      setScore(0)
      setTooManyLines(false)
      return
    }

    // Measure and wrap text into lines.
    ctx.font = `${settings.fontSize}px ${fontFamily}`
    const words = title.trim().split(/\s+/)
    const lines: string[] = []
    let current = ''
    for (const word of words) {
      const test = current ? `${current} ${word}` : word
      if (ctx.measureText(test).width > canvas.width - 80) {
        if (current) lines.push(current)
        current = word
      } else {
        current = test
      }
    }
    if (current) lines.push(current)

    const tooMany = lines.length > MAX_LINES
    setTooManyLines(tooMany)
    if (tooMany) {
      lines.length = MAX_LINES
      lines[MAX_LINES - 1] = '…'
    }

    // Scale font down if lines overflow vertically.
    let fontSize = settings.fontSize
    const maxTextHeight = canvas.height - 160
    const lineHeight = fontSize * 1.2
    while (lines.length * lineHeight > maxTextHeight && fontSize > 12) {
      fontSize -= 2
      ctx.font = `${fontSize}px ${fontFamily}`
      // Re-wrap with smaller font
      const newLines: string[] = []
      let cur = ''
      for (const word of words) {
        const test = cur ? `${cur} ${word}` : word
        if (ctx.measureText(test).width > canvas.width - 80) {
          if (cur) newLines.push(cur)
          cur = word
        } else {
          cur = test
        }
      }
      if (cur) newLines.push(cur)
      if (tooMany) {
        newLines.length = MAX_LINES
        newLines[MAX_LINES - 1] = '…'
      }
      lines.length = 0
      lines.push(...newLines)
      if (lines.length * fontSize * 1.2 <= maxTextHeight) break
    }

    const finalLineHeight = fontSize * 1.2
    const totalTextHeight = lines.length * finalLineHeight
    const startY = (canvas.height - totalTextHeight) / 2 + fontSize * 0.8

    ctx.font = `${fontSize}px ${fontFamily}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffffff'

    lines.forEach((line, i) => {
      const y = startY + i * finalLineHeight
      ctx.fillText(line, canvas.width / 2, y)
    })

    // Legibility score: based on contrast + text coverage.
    const bg = settings.background
    const r = parseInt(bg.slice(1, 3), 16)
    const g = parseInt(bg.slice(3, 5), 16)
    const b = parseInt(bg.slice(5, 7), 16)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    const contrastScore = Math.max(0, (luminance - 0.5) * -2)
    const coverage = Math.min(1, totalTextHeight / (canvas.height * 0.6))
    const coverageScore = Math.max(0, Math.min(1, coverage / 0.7))
    const finalScore = Math.round((contrastScore * 0.6 + coverageScore * 0.4) * 100)
    setScore(Math.max(0, Math.min(100, finalScore)))
  }, [title, settings, activeSize])

  useEffect(() => {
    // renderCanvas updates the score/tooManyLines state, so it runs inside an
    // animation-frame callback instead of synchronously in the effect body.
    const raf = requestAnimationFrame(renderCanvas)
    return () => cancelAnimationFrame(raf)
  }, [renderCanvas])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the image.')
        return
      }
      setBlobSize(blob.size)
      downloadBlob(blob, 'thumbnail.png')
      toast.success('Thumbnail downloaded.')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your title and settings never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="title-input">Video title</Label>
        <Input
          id="title-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. How I Built a Rocket in 24 Hours"
          className="min-h-11"
        />
        {tooManyLines && (
          <p className="text-sm text-destructive">Too many lines — text will be truncated.</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Thumbnail size</Label>
          <Select value={settings.size} onValueChange={(v) => set({ size: v })}>
            <SelectTrigger id="size-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select size" />
            </SelectTrigger>
            <SelectContent>
              {SIZES.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="font-slider">Font size: {settings.fontSize}px</Label>
          <Slider
            id="font-slider"
            min={24}
            max={160}
            step={2}
            value={[settings.fontSize]}
            onValueChange={(v) => set({ fontSize: v[0] })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="bg-color">Background color</Label>
        <Input
          id="bg-color"
          type="color"
          value={settings.background}
          onChange={(e) => set({ background: e.target.value })}
          className="min-h-11 w-24"
        />
      </div>

      <div className="space-y-2">
        <canvas ref={canvasRef} className="w-full rounded-md border border-border" style={{ aspectRatio: `${activeSize.width} / ${activeSize.height}` }} />
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">Legibility score: <span className="font-semibold text-foreground">{score}/100</span></p>
          {blobSize !== null && <p className="text-sm text-muted-foreground">{formatBytes(blobSize)}</p>}
        </div>
      </div>

      <Button onClick={download} disabled={!title.trim()} className="min-h-11 w-full sm:w-auto">
        Download thumbnail PNG
      </Button>
    </div>
  )
}
