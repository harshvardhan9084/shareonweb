'use client'

// Box Fit Measurer — checks if a board game box fits inside a container
// (shelf, bag, storage cube) and shows a 3D-style visual. Runs entirely
// on this device in your browser.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'cm' }

export function BoardGameMeasurePartyTool() {
  const [settings, set] = useToolSettings('board-game-measure-party', DEFAULTS)
  const [box, setBox] = useState({ length: '', width: '', height: '' })
  const [container, setContainer] = useState({ length: '', width: '', height: '' })
  const [result, setResult] = useState<{ verdict: string; percent: number; fits: boolean; barely: boolean } | null>(null)

  const num = (s: string) => (s.trim() === '' ? NaN : parseFloat(s))

  const run = () => {
    const bl = num(box.length), bw = num(box.width), bh = num(box.height)
    const cl = num(container.length), cw = num(container.width), ch = num(container.height)
    const dims = [bl, bw, bh, cl, cw, ch]
    if (dims.some((d) => isNaN(d))) {
      toast.error('Please fill in all six dimensions.')
      return
    }
    if (dims.some((d) => d <= 0)) {
      toast.error('All dimensions must be greater than zero.')
      return
    }
    const boxVol = bl * bw * bh
    const contVol = cl * cw * ch
    const fits = bl <= cl && bw <= cw && bh <= ch
    const barely = fits && (cl - bl < 1 || cw - bw < 1 || ch - bh < 1)
    const percent = Math.min(100, (boxVol / contVol) * 100)
    setResult({ verdict: fits ? (barely ? 'Barely fits' : 'Fits with clearance') : 'Too large', percent, fits, barely })
  }

  const preview = useMemo(() => {
    if (!result || !result.fits) return null
    const scale = 0.5
    const bw = Math.max(10, num(box.length) * scale)
    const bh = Math.max(10, num(box.width) * scale)
    const bd = Math.max(10, num(box.height) * scale)
    const cw = Math.max(12, num(container.length) * scale)
    const ch = Math.max(12, num(container.width) * scale)
    const cd = Math.max(12, num(container.height) * scale)
    return { bw, bh, bd, cw, ch, cd }
  }, [result, box, container])

  const summary = result
    ? `Box ${box.length}x${box.width}x${box.height} ${settings.unit} in container ${container.length}x${container.width}x${container.height} ${settings.unit}: ${result.verdict} (${result.percent.toFixed(1)}% volume used).`
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All measurements and calculations stay in this tab — nothing is sent anywhere." />

      <div className="flex items-center gap-2">
        <Label htmlFor="unit">Unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
          <SelectTrigger id="unit" className="min-h-11 w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cm">cm</SelectItem>
            <SelectItem value="in">inches</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="mb-2 block">Game box</Label>
        <div className="grid grid-cols-3 gap-2">
          {(['length', 'width', 'height'] as const).map((dim) => (
            <div key={dim}>
              <Label htmlFor={`box-${dim}`} className="text-xs text-muted-foreground">{dim}</Label>
              <Input
                id={`box-${dim}`}
                type="number"
                min="0"
                step="0.1"
                value={box[dim]}
                onChange={(e) => setBox({ ...box, [dim]: e.target.value })}
                placeholder="0"
                className="min-h-11"
              />
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label className="mb-2 block">Container (shelf, bag, or cube)</Label>
        <div className="grid grid-cols-3 gap-2">
          {(['length', 'width', 'height'] as const).map((dim) => (
            <div key={dim}>
              <Label htmlFor={`container-${dim}`} className="text-xs text-muted-foreground">{dim}</Label>
              <Input
                id={`container-${dim}`}
                type="number"
                min="0"
                step="0.1"
                value={container[dim]}
                onChange={(e) => setContainer({ ...container, [dim]: e.target.value })}
                placeholder="0"
                className="min-h-11"
              />
            </div>
          ))}
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Check fit
      </Button>

      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <p className={`text-lg font-semibold ${result.fits ? (result.barely ? 'text-amber-600' : 'text-green-600') : 'text-red-600'}`}>
              {result.verdict}
            </p>
            <span className="text-sm text-muted-foreground">
              {result.percent.toFixed(1)}% volume used
            </span>
          </div>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summary)}>
            Copy summary
          </Button>
        </div>
      )}

      {preview && (
        <div className="rounded-md border bg-background p-4">
          <Label className="mb-2 block">Preview (top-down)</Label>
          <svg viewBox="0 0 160 160" className="h-40 w-full max-w-60">
            <rect x="10" y="10" width={preview.cw} height={preview.ch} fill="none" stroke="currentColor" strokeWidth="2" className="text-muted-foreground" />
            <rect x={10 + (preview.cw - preview.bw) / 2} y={10 + (preview.ch - preview.bh) / 2} width={preview.bw} height={preview.bh} fill="currentColor" className="text-primary" />
          </svg>
        </div>
      )}
    </div>
  )
}
