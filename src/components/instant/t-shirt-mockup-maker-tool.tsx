'use client'

// T-Shirt Mockup Maker — pastes an image onto a t-shirt mockup with a
// fabric texture, sleeve shadows, and edge lighting. All pixel work runs
// locally on this device via the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  shirtColor: '#2b6cb0',
  scale: 1,
  rotation: 0,
  vertical: 0.5,
}

const SHIRT_COLORS = [
  { name: 'Navy', value: '#1a365d' },
  { name: 'Red', value: '#c53030' },
  { name: 'Forest', value: '#276749' },
  { name: 'Charcoal', value: '#2d3748' },
  { name: 'White', value: '#f7fafc' },
  { name: 'Heather Gray', value: '#a0aec0' },
  { name: 'Royal Blue', value: '#2b6cb0' },
  { name: 'Black', value: '#1a202c' },
]

export function TShirtMockupMakerTool() {
  const [settings, set] = useToolSettings('t-shirt-mockup-maker', DEFAULTS)
  const [design, setDesign] = useState<HTMLImageElement | null>(null)
  const [drag, setDrag] = useState({ x: 0.5, y: 0.5 })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const isDragging = useRef(false)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)

    // Shirt body
    ctx.fillStyle = settings.shirtColor
    ctx.beginPath()
    ctx.moveTo(w * 0.2, h * 0.15)
    ctx.quadraticCurveTo(w * 0.5, h * 0.05, w * 0.8, h * 0.15)
    ctx.lineTo(w * 0.95, h * 0.5)
    ctx.quadraticCurveTo(w * 0.5, h * 0.65, w * 0.05, h * 0.5)
    ctx.closePath()
    ctx.fill()

    // Sleeves with shadow
    ctx.fillStyle = settings.shirtColor
    ctx.save()
    ctx.translate(w * 0.2, h * 0.18)
    ctx.rotate(-0.4)
    ctx.fillRect(0, 0, w * 0.18, h * 0.12)
    ctx.restore()
    ctx.save()
    ctx.translate(w * 0.8, h * 0.18)
    ctx.rotate(0.4)
    ctx.fillRect(-w * 0.18, 0, w * 0.18, h * 0.12)
    ctx.restore()

    // Sleeve shadow overlay
    ctx.fillStyle = 'rgba(0,0,0,0.12)'
    ctx.beginPath()
    ctx.moveTo(w * 0.2, h * 0.18)
    ctx.lineTo(w * 0.14, h * 0.3)
    ctx.lineTo(w * 0.26, h * 0.32)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(w * 0.8, h * 0.18)
    ctx.lineTo(w * 0.86, h * 0.3)
    ctx.lineTo(w * 0.74, h * 0.32)
    ctx.closePath()
    ctx.fill()

    // Fabric texture
    const noise = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h)
    noise.addColorStop(0, 'rgba(255,255,255,0.08)')
    noise.addColorStop(0.5, 'rgba(0,0,0,0.04)')
    noise.addColorStop(1, 'rgba(0,0,0,0.15)')
    ctx.fillStyle = noise
    ctx.fillRect(0, 0, w, h)

    // Edge lighting
    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    ctx.beginPath()
    ctx.moveTo(w * 0.05, h * 0.5)
    ctx.quadraticCurveTo(w * 0.2, h * 0.12, w * 0.8, h * 0.15)
    ctx.lineTo(w * 0.75, h * 0.18)
    ctx.quadraticCurveTo(w * 0.22, h * 0.15, w * 0.08, h * 0.48)
    ctx.closePath()
    ctx.fill()

    // Design image
    if (design) {
      const dw = w * 0.4 * settings.scale
      const dh = dw * (design.height / design.width)
      const dx = w * drag.x - dw / 2
      const dy = h * settings.vertical - dh / 2
      ctx.save()
      ctx.translate(w * drag.x, h * settings.vertical)
      ctx.rotate((settings.rotation * Math.PI) / 180)
      ctx.drawImage(design, -dw / 2, -dh / 2, dw, dh)
      ctx.restore()
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      ctx.lineWidth = 2
      ctx.strokeRect(dx, dy, dw, dh)
    }
  }, [design, drag, settings])

  const handleFiles = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) return
      const img = new Image()
      img.onload = () => {
        setDesign(img)
        toast.success('Design added — drag to position it.')
      }
      img.onerror = () => toast.error('Could not load that image.')
      img.src = URL.createObjectURL(file)
    },
    []
  )

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      const canvas = canvasRef.current
      if (!canvas || !design) return
      isDragging.current = true
      const rect = canvas.getBoundingClientRect()
      setDrag({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height })
    },
    [design]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging.current) return
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      setDrag({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height })
    },
    []
  )

  const handlePointerUp = useCallback(() => {
    isDragging.current = false
  }, [])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 't-shirt-mockup.png')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed entirely on this device with the Canvas API." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Label>Shirt color</Label>
          <Select value={settings.shirtColor} onValueChange={(v) => set({ shirtColor: v })}>
            <SelectTrigger id="shirt-color" className="min-h-11 w-full">
              <SelectValue placeholder="Pick a color" />
            </SelectTrigger>
            <SelectContent>
              {SHIRT_COLORS.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div>
            <Label>Scale</Label>
            <Slider
              value={[settings.scale]}
              min={0.5}
              max={2}
              step={0.05}
              onValueChange={([v]) => set({ scale: v })}
              className="py-3"
            />
          </div>
          <div>
            <Label>Rotation (°)</Label>
            <Slider
              value={[settings.rotation]}
              min={-180}
              max={180}
              step={1}
              onValueChange={([v]) => set({ rotation: v })}
              className="py-3"
            />
          </div>
          <div>
            <Label>Vertical placement</Label>
            <Slider
              value={[settings.vertical]}
              min={0.2}
              max={0.8}
              step={0.01}
              onValueChange={([v]) => set({ vertical: v })}
              className="py-3"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={pick} className="min-h-11">
              Add design
            </Button>
            <Button variant="outline" onClick={download} className="min-h-11">
              Download PNG
            </Button>
          </div>
          {input}
        </div>
        <div className="space-y-2">
          <Label htmlFor="mockup-canvas">Preview</Label>
          <canvas
            id="mockup-canvas"
            ref={canvasRef}
            width={640}
            height={640}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full rounded-lg border bg-background touch-none"
          />
          <p className="text-xs text-muted-foreground">
            {design ? 'Drag on the canvas to move your design.' : 'Add an image to start placing it on the shirt.'}
          </p>
        </div>
      </div>
    </div>
  )
}
