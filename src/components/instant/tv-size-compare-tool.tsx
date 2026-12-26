'use client'

// TV Size Compare — calculates TV width, height, and recommended viewing distance
// from screen size and aspect ratio, or suggests a screen size from seating distance.
// All math happens locally in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Copy, Monitor, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type AspectRatio = { label: string; w: number; h: number }

const ASPECTS: AspectRatio[] = [
  { label: '16:9', w: 16, h: 9 },
  { label: '21:9', w: 21, h: 9 },
  { label: '4:3', w: 4, h: 3 },
  { label: '1:1', w: 1, h: 1 },
]

const RESOLUTIONS = [
  { label: '4K / 8K', multiplier: 1.5 },
  { label: '1080p', multiplier: 2.0 },
  { label: '720p', multiplier: 3.0 },
]

const ROUND = (n: number) => Math.round(n * 10) / 10

function dimsFor(diagonal: number, aspect: AspectRatio) {
  const d = Math.sqrt(aspect.w ** 2 + aspect.h ** 2)
  const h = (diagonal * aspect.h) / d
  const w = (diagonal * aspect.w) / d
  return { width: ROUND(w), height: ROUND(h) }
}

export function TvSizeCompareTool() {
  const [mode, setMode] = useState<'size' | 'distance'>('size')
  const [input, setInput] = useState('65')
  const [aspectIdx, setAspectIdx] = useState(0)
  const [resIdx, setResIdx] = useState(0)
  const [result, setResult] = useState('')
  const [settings, setSettings] = useToolSettings('tv-size-compare', { mode: 'size' as 'size' | 'distance', aspectIdx: 0, resIdx: 0 })

  const run = useCallback(() => {
    const value = parseFloat(input)
    if (!input || isNaN(value) || value <= 0) {
      toast.error('Enter a positive number.')
      return
    }
    if (value > 200) {
      toast.error('Screen size or distance is too large (max 200).')
      return
    }
    const aspect = ASPECTS[aspectIdx]
    const res = RESOLUTIONS[resIdx]
    if (mode === 'size') {
      const { width, height } = dimsFor(value, aspect)
      const distance = ROUND(value * res.multiplier)
      setResult(`Screen: ${value}" diagonal\nWidth: ${width}" • Height: ${height}"\nRecommended viewing distance: ${distance} ft (${ROUND(distance * 12)} in)`)
    } else {
      const suggested = ROUND(value / res.multiplier)
      const { width, height } = dimsFor(suggested, aspect)
      setResult(`For ${value} ft seating distance:\nSuggested screen: ~${suggested}" diagonal\nWidth: ${width}" • Height: ${height}"`)
    }
  }, [input, mode, aspectIdx, resIdx])

  const reset = useCallback(() => {
    setInput('65')
    setMode('size')
    setAspectIdx(0)
    setResIdx(0)
    setResult('')
    toast.info('Reset to defaults.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All measurements and math stay in this tab." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tv-mode">Mode</Label>
          <Select value={mode} onValueChange={(v) => { setMode(v as 'size' | 'distance'); settings.mode = v as 'size' | 'distance' }}>
            <SelectTrigger id="tv-mode" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="size">Screen size → distance</SelectItem>
              <SelectItem value="distance">Distance → screen size</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tv-input">{mode === 'size' ? 'Screen diagonal (inches)' : 'Seating distance (feet)'}</Label>
          <Input id="tv-input" type="number" min="1" step="0.1" value={input} onChange={(e) => setInput(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tv-aspect">Aspect ratio</Label>
          <Select value={String(aspectIdx)} onValueChange={(v) => { setAspectIdx(Number(v)); settings.aspectIdx = Number(v) }}>
            <SelectTrigger id="tv-aspect" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ASPECTS.map((a, i) => <SelectItem key={a.label} value={String(i)}>{a.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tv-res">Resolution</Label>
          <Select value={String(resIdx)} onValueChange={(v) => { setResIdx(Number(v)); settings.resIdx = Number(v) }}>
            <SelectTrigger id="tv-res" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {RESOLUTIONS.map((r, i) => <SelectItem key={r.label} value={String(i)}>{r.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1"><Monitor className="mr-2 h-4 w-4" />Calculate</Button>
        <Button variant="outline" onClick={reset} className="min-h-11"><RefreshCw className="mr-2 h-4 w-4" />Reset</Button>
      </div>
      {result && (
        <div className="space-y-2">
          <pre className="whitespace-pre-wrap rounded-md border bg-background p-4 text-sm leading-relaxed">{result}</pre>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => copyWithFeedback(result)}>
            <Copy className="mr-2 h-4 w-4" />Copy results
          </Button>
        </div>
      )}
    </div>
  )
}
