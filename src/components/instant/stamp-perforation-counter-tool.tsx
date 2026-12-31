'use client'

// Stamp Perforation Counter — measure stamp perforations by aligning a transparent
// gauge over an uploaded image. Runs fully on-device with the Canvas API; no
// image ever leaves this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { gaugeWidth: 200, gaugeOffset: 40 }

const STAMP_ISSUES: Record<string, string[]> = {
  '10': ['Common on older definitives (1900s–1930s).'],
  '11': ['Standard for many mid-century commemoratives.'],
  '11.5': ['Found on US Washington–Franklin issues.'],
  '12': ['Common on modern definitives and airmail stamps.'],
  '12.5': ['Typical of British colonial and Commonwealth stamps.'],
  '13': ['Used on many European classic stamps.'],
  '14': ['Common on Japanese and early Asian issues.'],
  '15': ['Fine perforation, often on modern high-value stamps.'],
  '16': ['Very fine; seen on some miniature sheets.'],
}

export function StampPerforationCounterTool() {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 })
  const [holesPer2cm, setHolesPer2cm] = useState(0)
  const [perfNumber, setPerfNumber] = useState('')
  const [settings, set] = useToolSettings('stamp-perforation-counter', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const drawGauge = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !imgRef.current) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.9)'
    ctx.lineWidth = 2
    const x = settings.gaugeOffset
    const y = 20
    const height = 40
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x, y + height)
    ctx.stroke()
    for (let i = 1; i <= 20; i++) {
      const px = x + (settings.gaugeWidth / 20) * i
      ctx.beginPath()
      ctx.moveTo(px, y + 4)
      ctx.lineTo(px, y + height - 4)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.fillRect(x - 10, y - 18, 80, 18)
    ctx.fillStyle = '#1e293b'
    ctx.font = '12px monospace'
    ctx.fillText('2cm', x, y - 4)
    const count = Math.round(20 * (20 / settings.gaugeWidth) * 10) / 10
    setHolesPer2cm(count)
    const nearest = ['10', '11', '11.5', '12', '12.5', '13', '14', '15', '16']
    const match = nearest.reduce((a, b) =>
      Math.abs(parseFloat(b) - count) < Math.abs(parseFloat(a) - count) ? b : a
    )
    setPerfNumber(match)
  }, [settings.gaugeWidth, settings.gaugeOffset])

  const handleFiles = useCallback((files: File[]) => {
    if (!files[0]) return
    const file = files[0]
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImageSize({ width: img.width, height: img.height })
      imgRef.current = img
      setImageUrl(url)
      setTimeout(drawGauge, 50)
    }
    img.src = url
  }, [drawGauge])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your stamp image is processed with the Canvas API in this tab and never leaves your device." />
      {!imageUrl ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a stamp image here"
          hint="PNG or JPG works best — clear perforations make alignment easier."
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Gauge width (px)</Label>
            <Slider
              value={[settings.gaugeWidth]}
              min={100}
              max={400}
              step={1}
              onValueChange={(v) => set({ gaugeWidth: v[0] })}
              className="py-4"
            />
            <Label>Gauge position (px)</Label>
            <Slider
              value={[settings.gaugeOffset]}
              min={0}
              max={Math.max(10, imageSize.width - 60)}
              step={1}
              onValueChange={(v) => set({ gaugeOffset: v[0] })}
              className="py-4"
            />
          </div>
          <div className="relative overflow-hidden rounded-md border border-border">
            <canvas
              ref={canvasRef}
              width={imageSize.width}
              height={imageSize.height}
              className="block h-auto w-full"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-md border border-border bg-background px-4 py-3">
              <div className="text-sm text-muted-foreground">Perforation number</div>
              <div className="text-2xl font-bold">{perfNumber || '—'}</div>
              <div className="text-xs text-muted-foreground">{holesPer2cm} holes / 2cm</div>
            </div>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(perfNumber || '')}
            >
              Copy number
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setImageUrl(null)
                imgRef.current = null
                setPerfNumber('')
                setHolesPer2cm(0)
              }}
            >
              New image
            </Button>
          </div>
          {perfNumber && STAMP_ISSUES[perfNumber] && (
            <div className="rounded-md border border-border bg-background p-4">
              <div className="text-sm font-medium text-muted-foreground">Common issues at {perfNumber}</div>
              <ul className="mt-2 list-disc pl-5 text-sm">
                {STAMP_ISSUES[perfNumber].map((issue, i) => (
                  <li key={i}>{issue}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
