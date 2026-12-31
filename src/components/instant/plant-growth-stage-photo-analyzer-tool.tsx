'use client'

// Plant Stage Analyzer — classifies a plant photo's dominant green hue into a
// growth stage (seedling, vegetative, flowering) entirely on-device via Canvas.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { useFilePick, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { smooth: 8 }

const STAGES = [
  { id: 'seedling', label: 'Seedling', hue: [80, 120], color: '#7cb342' },
  { id: 'vegetative', label: 'Vegetative', hue: [120, 160], color: '#2e7d32' },
  { id: 'flowering', label: 'Flowering', hue: [160, 200], color: '#1b5e20' },
]

function hueFromRgb(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  if (d === 0) return 0
  let h = 0
  if (max === r) h = ((g - b) / d) % 6
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return Math.round(h * 60 + (h < 0 ? 360 : 0))
}

export function PlantGrowthStagePhotoAnalyzerTool() {
  const [image, setImage] = useState<string | null>(null)
  const [stage, setStage] = useState<{ id: string; label: string; confidence: number } | null>(null)
  const [breakdown, setBreakdown] = useState<{ label: string; pct: number; color: string }[]>([])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings] = useToolSettings('plant-growth-stage-photo-analyzer', DEFAULTS)

  const analyze = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    const counts = new Map<number, number>()
    let green = 0
    let nonGreen = 0
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const h = hueFromRgb(r, g, b)
      // greenish hue + saturation-ish check (g dominant)
      if (h >= 80 && h <= 200 && g > r && g > b) {
        green++
        counts.set(h, (counts.get(h) ?? 0) + 1)
      } else {
        nonGreen++
      }
    }
    const total = green + nonGreen
    if (total === 0 || green / total < 0.15) {
      setStage(null)
      setBreakdown([])
      toast.error('No dominant green found — try a clearer plant photo.')
      return
    }
    const greenPct = green / total
    const stageCounts = STAGES.map(s => {
      let c = 0
      counts.forEach((v, h) => {
        if (h >= s.hue[0] && h < s.hue[1]) c += v
      })
      return { ...s, c }
    })
    const totalGreen = stageCounts.reduce((a, s) => a + s.c, 0)
    const best = stageCounts.reduce((a, b) => (b.c > a.c ? b : a))
    const confidence = Math.round((best.c / Math.max(totalGreen, 1)) * 100)
    setStage({ id: best.id, label: best.label, confidence })
    const bd = stageCounts.map(s => ({
      label: s.label,
      pct: Math.round((s.c / Math.max(totalGreen, 1)) * 100),
      color: s.color,
    }))
    setBreakdown(bd)
  }, [])

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => analyze(img)
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [analyze])

  const { pick, input } = useFilePick('image/*', false, false, onFiles)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Image analysis runs entirely in this tab using the Canvas API — nothing is uploaded." />
      <canvas ref={canvasRef} className="hidden" />
      {input}
      <div className="space-y-2">
        <Label htmlFor="plant-photo">Plant photo</Label>
        <Button id="plant-photo" variant="outline" onClick={pick} className="min-h-11 w-full">
          Choose a photo
        </Button>
      </div>
      {image && <img src={image} alt="Selected plant" className="max-h-48 rounded-md border object-contain" />}
      {stage && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Stage</span>
            <span className="text-lg font-bold">{stage.label}</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Confidence</span>
              <span>{stage.confidence}%</span>
            </div>
            <Progress value={stage.confidence} className="h-2" />
          </div>
          <div className="space-y-1">
            <span className="text-sm font-medium">Color breakdown</span>
            {breakdown.map(b => (
              <div key={b.label} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: b.color }} />
                <span className="flex-1 text-xs">{b.label}</span>
                <span className="text-xs text-muted-foreground">{b.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
