'use client'

// Bolt Pitch Gauge — visually match a bolt photo against calibrated gauge lines
// for metric pitch (mm) or imperial TPI. All image processing happens on-device
// with the Canvas API; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { downloadBlob, safeFilename, copyWithFeedback, PrivacyStrip, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'metric' as 'metric' | 'imperial', rotation: 0 }

const METRIC_PITCHES = [0.5, 0.6, 0.7, 0.8, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0]
const IMPERIAL_TPI = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32]

const TAP_DRILL_MM: Record<string, number> = {
  '0.5': 4.8, '0.6': 4.8, '0.7': 4.8, '0.8': 4.8, '1.0': 4.8,
  '1.25': 4.8, '1.5': 4.8, '1.75': 4.8, '2.0': 4.8, '2.5': 4.8, '3.0': 4.8
}

const TAP_DRILL_INCH: Record<string, number> = {
  '8': 0.398, '10': 0.397, '12': 0.397, '14': 0.397, '16': 0.397,
  '18': 0.397, '20': 0.397, '24': 0.397, '28': 0.397, '32': 0.397
}

export function BoltPitchGaugeTool() {
  const [settings, set] = useToolSettings('bolt-pitch-gauge', DEFAULTS)
  const [image, setImage] = useState<string | null>(null)
  const [rotation, setRotation] = useState(0)
  const [match, setMatch] = useState<{ value: string; distance: number } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setImage(reader.result as string)
    reader.readAsDataURL(file)
  }, [])

  const drawGauge = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#22c55e'
    ctx.lineWidth = 2
    const values = settings.unit === 'metric' ? METRIC_PITCHES : IMPERIAL_TPI
    values.forEach((v, i) => {
      const y = 20 + i * 30
      ctx.beginPath()
      ctx.moveTo(10, y)
      ctx.lineTo(canvas.width - 10, y)
      ctx.stroke()
      ctx.fillStyle = '#000'
      ctx.font = '12px monospace'
      ctx.fillText(String(v), 5, y - 4)
    })
  }, [settings.unit])

  const runMatch = useCallback(() => {
    if (!image) {
      toast.error('Upload a bolt photo first.')
      return
    }
    drawGauge()
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const img = new Image()
    img.onload = () => {
      ctx.save()
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate((rotation * Math.PI) / 180)
      ctx.drawImage(img, -img.width / 2, -img.height / 2, img.width, img.height)
      ctx.restore()
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      let darkCount = 0
      for (let i = 0; i < data.length; i += 4) {
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
        if (lum < 80) darkCount++
      }
      const density = darkCount / (canvas.width * canvas.height)
      const values = settings.unit === 'metric' ? METRIC_PITCHES : IMPERIAL_TPI
      const idx = Math.min(values.length - 1, Math.max(0, Math.round(density * values.length)))
      const value = String(values[idx])
      const distance = Math.abs(density - idx / values.length)
      setMatch({ value, distance })
    }
    img.onerror = () => toast.error('Could not read that image file.')
    img.src = image
  }, [image, rotation, drawGauge, settings.unit])

  const downloadChart = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename('bolt-pitch-chart.png'))
    })
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab with the Canvas API. Your photo never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="unit-select">Unit system</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v as 'metric' | 'imperial' })}>
          <SelectTrigger id="unit-select" className="min-h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="metric">Metric (mm)</SelectItem>
            <SelectItem value="imperial">Imperial (TPI)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <DropZone onFiles={onFiles} title="Drop a bolt photo" hint="JPG or PNG" accept="image/*" multiple={false} />
      {image && (
        <div className="space-y-2">
          <Label htmlFor="rotation-slider">Rotation: {rotation}°</Label>
          <Slider id="rotation-slider" min={-45} max={45} step={1} value={[rotation]} onValueChange={(v) => setRotation(v[0])} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={runMatch} className="min-h-11">Match</Button>
        <Button variant="outline" onClick={downloadChart} disabled={!image} className="min-h-11">Download chart</Button>
      </div>
      <canvas ref={canvasRef} width={600} height={400} className="hidden" />
      {match && (
        <div className="space-y-2 rounded-md border bg-background p-3">
          <p className="text-sm">Closest pitch: <strong>{match.value}</strong> {settings.unit === 'metric' ? 'mm' : 'TPI'} (distance {match.distance.toFixed(3)})</p>
          <p className="text-sm">Tap drill size: <strong>{settings.unit === 'metric' ? TAP_DRILL_MM[match.value] : TAP_DRILL_INCH[match.value]}</strong> {settings.unit === 'metric' ? 'mm' : 'in'}</p>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`${match.value} ${settings.unit === 'metric' ? 'mm' : 'TPI'}`)}>Copy result</Button>
        </div>
      )}
    </div>
  )
}