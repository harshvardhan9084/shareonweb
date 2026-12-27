'use client'

// TV Size Compare — compare TV dimensions and viewing distances entirely on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const DEFAULTS = { aspect: '16:9', resolution: '4K', bezel: 1 }

interface TVResult {
  name: string
  diagonal: number
  width: number
  height: number
  depth: number
  distance: number
}

const ASPECTS = { '16:9': 16 / 9, '4:3': 4 / 3, '21:9': 21 / 9 }
const RES_DIST = { '4K': 1.5, '1080p': 2.0, '720p': 2.5 }

function calcTV(diagonal: number, aspect: number, bezel: number): { width: number; height: number; depth: number } {
  const h = Math.sqrt((diagonal * diagonal) / (1 + aspect * aspect))
  const w = h * aspect
  return { width: w, height: h, depth: bezel }
}

export function TvSizeCompareTool() {
  const [tvs, setTvs] = useState([{ name: 'TV 1', diagonal: '55' }, { name: 'TV 2', diagonal: '65' }, { name: 'TV 3', diagonal: '' }])
  const [results, setResults] = useState<TVResult[]>([])
  const [settings, set] = useToolSettings('tv-size-compare', DEFAULTS)

  const run = useCallback(() => {
    const aspect = ASPECTS[settings.aspect as keyof typeof ASPECTS]
    const distFactor = RES_DIST[settings.resolution as keyof typeof RES_DIST]
    const parsed = tvs.map((tv) => ({
      ...tv,
      diagonal: parseFloat(tv.diagonal),
    }))
    const valid = parsed.filter((tv) => tv.diagonal > 0 && !Number.isNaN(tv.diagonal))
    if (valid.length === 0) {
      toast.error('Enter at least one TV diagonal size.')
      setResults([])
      return
    }
    const newResults = valid.map((tv) => {
      const { width, height, depth } = calcTV(tv.diagonal, aspect, settings.bezel)
      const distance = tv.diagonal * distFactor
      return { name: tv.name || 'TV', diagonal: tv.diagonal, width, height, depth, distance }
    })
    setResults(newResults)
  }, [tvs, settings])

  const updateTv = (i: number, field: 'name' | 'diagonal', value: string) => {
    setTvs((prev) => prev.map((tv, idx) => (idx === i ? { ...tv, [field]: value } : tv)))
  }

  const clearAll = () => {
    setTvs([{ name: 'TV 1', diagonal: '' }, { name: 'TV 2', diagonal: '' }, { name: 'TV 3', diagonal: '' }])
    setResults([])
  }

  const format = (n: number) => `${n.toFixed(1)} in`

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen right here in your browser — nothing you type ever leaves this device." />

      <div className="grid gap-4 sm:grid-cols-3">
        {tvs.map((tv, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-border p-4">
            <Label htmlFor={`tv-name-${i}`}>TV {i + 1} name</Label>
            <Input id={`tv-name-${i}`} value={tv.name} onChange={(e) => updateTv(i, 'name', e.target.value)} className="min-h-11" />
            <Label htmlFor={`tv-diag-${i}`}>Diagonal size (in)</Label>
            <Input id={`tv-diag-${i}`} type="number" min="0" placeholder="e.g. 55" value={tv.diagonal} onChange={(e) => updateTv(i, 'diagonal', e.target.value)} className="min-h-11" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="aspect">Aspect ratio</Label>
          <Select value={settings.aspect} onValueChange={(v) => set({ aspect: v })}>
            <SelectTrigger id="aspect" className="min-h-11">
              <span>{settings.aspect}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="16:9">16:9</SelectItem>
              <SelectItem value="4:3">4:3</SelectItem>
              <SelectItem value="21:9">21:9</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="resolution">Resolution</Label>
          <Select value={settings.resolution} onValueChange={(v) => set({ resolution: v })}>
            <SelectTrigger id="resolution" className="min-h-11">
              <span>{settings.resolution}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="4K">4K</SelectItem>
              <SelectItem value="1080p">1080p</SelectItem>
              <SelectItem value="720p">720p</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="bezel">Bezel width (in)</Label>
          <Input id="bezel" type="number" min="0" step="0.1" value={settings.bezel} onChange={(e) => set({ bezel: parseFloat(e.target.value) || 0 })} className="min-h-11" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} className="min-h-11">Compare TVs</Button>
        <TwoStepClear question="Clear all TVs?" onErase={clearAll} />
      </div>

      {results.length > 0 && (
        <div className="space-y-4">
          {results.map((r, i) => (
            <Card key={i}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold">{r.name}</h3>
                  <Badge variant="secondary">{format(r.diagonal)}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <div><span className="text-muted-foreground">Width: </span>{format(r.width)}</div>
                  <div><span className="text-muted-foreground">Height: </span>{format(r.height)}</div>
                  <div><span className="text-muted-foreground">Depth: </span>{format(r.depth)}</div>
                  <div><span className="text-muted-foreground">Viewing distance: </span>{format(r.distance)}</div>
                </div>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`${r.name}: ${format(r.diagonal)} diagonal, ${format(r.width)} wide, ${format(r.height)} tall, ${format(r.depth)} deep, sit ${format(r.distance)} away`)}>
                  Copy details
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}