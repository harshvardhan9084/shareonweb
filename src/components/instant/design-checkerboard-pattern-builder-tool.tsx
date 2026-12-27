'use client'

// Checkerboard Pattern Builder — generates a customizable checkerboard or
// alternating grid pattern with live preview, downloadable as PNG or SVG.
// All rendering happens on-device with the Canvas API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  squareSize: 32,
  colorA: '#000000',
  colorB: '#ffffff',
  rotation: 0,
  patternType: 'classic' as 'classic' | 'diamond' | 'crosshatch',
}

const CANVAS_SIZE = 512

export function DesignCheckerboardPatternBuilderTool() {
  const [settings, set] = useToolSettings('design-checkerboard-pattern-builder', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const drawPattern = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const size = Math.max(4, Math.min(128, settings.squareSize))
    const angle = (settings.rotation * Math.PI) / 180
    const half = size / 2
    const diag = Math.ceil(Math.sqrt(2) * CANVAS_SIZE) + size * 2

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    ctx.fillStyle = settings.colorB
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

    ctx.save()
    ctx.translate(CANVAS_SIZE / 2, CANVAS_SIZE / 2)
    ctx.rotate(angle)
    ctx.translate(-CANVAS_SIZE / 2, -CANVAS_SIZE / 2)

    if (settings.patternType === 'classic') {
      ctx.fillStyle = settings.colorA
      for (let y = -diag; y < diag; y += size) {
        for (let x = -diag; x < diag; x += size) {
          const col = Math.floor((x + diag) / size)
          const row = Math.floor((y + diag) / size)
          if ((col + row) % 2 === 0) {
            ctx.fillRect(x, y, size, size)
          }
        }
      }
    } else if (settings.patternType === 'diamond') {
      ctx.fillStyle = settings.colorA
      for (let y = -diag; y < diag; y += size) {
        for (let x = -diag; x < diag; x += size) {
          const col = Math.floor((x + diag) / size)
          const row = Math.floor((y + diag) / size)
          if ((col + row) % 2 === 0) {
            ctx.beginPath()
            ctx.moveTo(x + half, y)
            ctx.lineTo(x + size, y + half)
            ctx.lineTo(x + half, y + size)
            ctx.lineTo(x, y + half)
            ctx.closePath()
            ctx.fill()
          }
        }
      }
    } else {
      // crosshatch
      ctx.strokeStyle = settings.colorA
      ctx.lineWidth = Math.max(1, size / 4)
      for (let y = -diag; y < diag; y += size) {
        ctx.beginPath()
        ctx.moveTo(-diag, y)
        ctx.lineTo(diag, y + size)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(-diag, y + size)
        ctx.lineTo(diag, y)
        ctx.stroke()
      }
    }

    ctx.restore()
  }, [settings])

  useEffect(() => {
    drawPattern()
  }, [drawPattern])

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('Preview not ready.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'checkerboard-pattern.png')
        toast.success('PNG downloaded.')
      } else {
        toast.error('Could not generate PNG.')
      }
    }, 'image/png')
  }, [])

  const downloadSvg = useCallback(() => {
    const size = Math.max(4, Math.min(128, settings.squareSize))
    const angle = settings.rotation
    const patternId = 'checkerboard-pattern'
    let patternContent = ''

    if (settings.patternType === 'classic') {
      patternContent = `
        <rect width="${size}" height="${size}" fill="${settings.colorA}" />
        <rect x="${size}" width="${size}" height="${size}" fill="${settings.colorB}" />
        <rect y="${size}" width="${size}" height="${size}" fill="${settings.colorB}" />
        <rect x="${size}" y="${size}" width="${size}" height="${size}" fill="${settings.colorA}" />
      `
    } else if (settings.patternType === 'diamond') {
      const half = size / 2
      patternContent = `
        <path d="M ${half} 0 L ${size} ${half} L ${half} ${size} L 0 ${half} Z" fill="${settings.colorA}" />
        <path d="M ${half + size} 0 L ${size * 2} ${half} L ${half + size} ${size} L ${size} ${half} Z" fill="${settings.colorB}" />
        <path d="M ${half} ${size} L ${size} ${half + size} L ${half} ${size * 2} L 0 ${half + size} Z" fill="${settings.colorB}" />
        <path d="M ${half + size} ${size} L ${size * 2} ${half + size} L ${half + size} ${size * 2} L ${size} ${half + size} Z" fill="${settings.colorA}" />
      `
    } else {
      const lineWidth = Math.max(1, size / 4)
      patternContent = `
        <line x1="0" y1="0" x2="${size}" y2="${size}" stroke="${settings.colorA}" stroke-width="${lineWidth}" />
        <line x1="0" y1="${size}" x2="${size}" y2="0" stroke="${settings.colorA}" stroke-width="${lineWidth}" />
      `
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" viewBox="0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}">
      <defs>
        <pattern id="${patternId}" width="${size * 2}" height="${size * 2}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">
          ${patternContent}
        </pattern>
      </defs>
      <rect width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" fill="url(#${patternId})" />
    </svg>`

    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, 'checkerboard-pattern.svg')
    toast.success('SVG downloaded.')
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The pattern is drawn on this device with the Canvas API and never leaves your browser." />

      <div className="flex flex-col gap-4 md:flex-row">
        <div className="flex-1 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="square-size">Square size (px)</Label>
            <Slider
              id="square-size"
              min={4}
              max={128}
              step={2}
              value={[settings.squareSize]}
              onValueChange={([v]) => set({ squareSize: v })}
              className="min-h-11"
            />
            <div className="text-sm text-muted-foreground">{settings.squareSize}px</div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="color-a">Color A</Label>
              <Input
                id="color-a"
                type="color"
                value={settings.colorA}
                onChange={(e) => set({ colorA: e.target.value })}
                className="min-h-11 w-full"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color-b">Color B</Label>
              <Input
                id="color-b"
                type="color"
                value={settings.colorB}
                onChange={(e) => set({ colorB: e.target.value })}
                className="min-h-11 w-full"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="rotation">Rotation (°)</Label>
            <Slider
              id="rotation"
              min={0}
              max={45}
              step={1}
              value={[settings.rotation]}
              onValueChange={([v]) => set({ rotation: v })}
              className="min-h-11"
            />
            <div className="text-sm text-muted-foreground">{settings.rotation}°</div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pattern-type">Pattern type</Label>
            <Select
              value={settings.patternType}
              onValueChange={(v) => set({ patternType: v as 'classic' | 'diamond' | 'crosshatch' })}
            >
              <SelectTrigger id="pattern-type" className="min-h-11 w-full">
                <span>{settings.patternType === 'classic' ? 'Classic' : settings.patternType === 'diamond' ? 'Diamond' : 'Crosshatch'}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="classic">Classic</SelectItem>
                <SelectItem value="diamond">Diamond</SelectItem>
                <SelectItem value="crosshatch">Crosshatch</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex-1 space-y-4">
          <div className="rounded-md border border-border p-4">
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="h-auto w-full rounded-sm"
              aria-label="Checkerboard pattern preview"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={downloadPng} className="min-h-11 flex-1">
              Download PNG
            </Button>
            <Button onClick={downloadSvg} variant="outline" className="min-h-11 flex-1">
              Download SVG
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
