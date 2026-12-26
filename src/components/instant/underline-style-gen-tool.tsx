'use client'

// Fancy Underline Generator — renders text with hand-drawn or highlight underline
// styles on a canvas, entirely client-side. No server, no uploads.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function UnderlineStyleGenTool() {
  const [settings, setSettings] = useToolSettings('underline-style-gen', {
    text: 'Your text here',
    style: 'squiggle',
    color: '#f59e0b',
    thickness: 4,
  })

  const [text, setText] = useState(settings.text)
  const [style, setStyle] = useState(settings.style)
  const [color, setColor] = useState(settings.color)
  const [thickness, setThickness] = useState(settings.thickness)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const fontSize = 48
    const font = `600 ${fontSize}px system-ui, sans-serif`
    ctx.font = font
    const displayText = text || ' '
    const metrics = ctx.measureText(displayText)
    const textWidth = Math.max(metrics.width, 100)
    const padding = 32
    const canvasWidth = Math.min(Math.ceil(textWidth + padding * 2), 1600)
    const canvasHeight = fontSize + thickness * 4 + 80
    canvas.width = canvasWidth
    canvas.height = canvasHeight

    ctx.clearRect(0, 0, canvasWidth, canvasHeight)
    ctx.font = font
    ctx.fillStyle = '#1f2937'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillText(displayText, canvasWidth / 2, canvasHeight / 2 - 8)

    const y = canvasHeight / 2 + 24
    const xStart = padding
    const xEnd = canvasWidth - padding
    ctx.strokeStyle = color
    ctx.lineWidth = thickness
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()

    switch (style) {
      case 'solid':
        ctx.moveTo(xStart, y)
        ctx.lineTo(xEnd, y)
        break
      case 'squiggle':
        for (let x = xStart; x <= xEnd; x += 8) {
          ctx.lineTo(x, y + (x % 16 < 8 ? -4 : 4) * (thickness / 4))
        }
        break
      case 'wavy':
        for (let x = xStart; x <= xEnd; x += 2) {
          const wave = Math.sin((x - xStart) / 12) * 4 * (thickness / 4)
          ctx.lineTo(x, y + wave)
        }
        break
      case 'dashed':
        ctx.setLineDash([12, 8])
        ctx.moveTo(xStart, y)
        ctx.lineTo(xEnd, y)
        ctx.setLineDash([])
        break
      case 'highlight':
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)'
        ctx.lineWidth = thickness + 8
        ctx.moveTo(xStart, y)
        ctx.lineTo(xEnd, y)
        ctx.stroke()
        ctx.strokeStyle = color
        ctx.lineWidth = 2
        ctx.moveTo(xStart, y)
        ctx.lineTo(xEnd, y)
        break
    }
    ctx.stroke()
  }, [text, style, color, thickness])

  useEffect(() => {
    draw()
  }, [draw])

  const handleCopy = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('Failed to create image')
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast.success('Image copied to clipboard')
    } catch {
      await copyWithFeedback(canvas.toDataURL('image/png'))
    }
  }, [])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Type some text first.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate image')
        return
      }
      const name = safeFilename(trimmed) + '.png'
      downloadBlob(blob, name)
    }, 'image/png')
  }, [text])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="text">Text</Label>
        <Input
          id="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            settings.text = e.target.value
          }}
          placeholder="Type your text..."
          className="min-h-11"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="style">Style</Label>
          <Select value={style} onValueChange={(v) => { setStyle(v); settings.style = v }}>
            <SelectTrigger id="style" className="min-h-11 w-full">
              <SelectValue placeholder="Select style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="solid">Solid</SelectItem>
              <SelectItem value="squiggle">Squiggle</SelectItem>
              <SelectItem value="wavy">Wavy</SelectItem>
              <SelectItem value="dashed">Dashed</SelectItem>
              <SelectItem value="highlight">Highlight</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="color">Color</Label>
          <input
            id="color"
            type="color"
            value={color}
            onChange={(e) => { setColor(e.target.value); settings.color = e.target.value }}
            className="h-11 w-full cursor-pointer rounded-md border border-border bg-background p-1"
            aria-label="Underline color"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="thickness">Thickness: {thickness}px</Label>
          <Slider
            id="thickness"
            min={2}
            max={10}
            step={1}
            value={[thickness]}
            onValueChange={(v) => { setThickness(v[0]); settings.thickness = v[0] }}
            className="pt-3"
          />
        </div>
      </div>
      <div className="rounded-lg border border-border bg-background p-4 overflow-x-auto">
        <canvas ref={canvasRef} className="mx-auto max-w-full" style={{ maxWidth: '100%', height: 'auto' }} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} variant="outline" className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy Image
        </Button>
        <Button onClick={handleDownload} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download PNG
        </Button>
      </div>
    </div>
  )
}
