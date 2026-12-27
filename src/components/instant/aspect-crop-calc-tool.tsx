'use client'

// Video Crop Calculator — computes crop dimensions to convert between aspect ratios
// without distortion. All math happens in the browser; nothing leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { preset: '16:9', customW: '', customH: '' }

const PRESETS = [
  { label: '16:9', w: 16, h: 9 },
  { label: '4:3', w: 4, h: 3 },
  { label: '1:1', w: 1, h: 1 },
  { label: '9:16', w: 9, h: 16 },
  { label: '21:9', w: 21, h: 9 },
  { label: 'Custom', w: 0, h: 0 },
]

export function AspectCropCalcTool() {
  const [srcW, setSrcW] = useState('1920')
  const [srcH, setSrcH] = useState('1080')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('aspect-crop-calc', DEFAULTS)

  const targetRatio = useCallback(() => {
    const p = PRESETS.find((x) => x.label === settings.preset)
    if (!p || p.label !== 'Custom') return p
    const w = parseFloat(settings.customW)
    const h = parseFloat(settings.customH)
    if (!w || !h || w <= 0 || h <= 0) return null
    return { label: 'Custom', w, h }
  }, [settings.preset, settings.customW, settings.customH])

  const run = useCallback(() => {
    const W = parseFloat(srcW)
    const H = parseFloat(srcH)
    if (!W || !H || W <= 0 || H <= 0) {
      toast.error('Enter valid positive numbers for width and height.')
      return
    }
    const target = targetRatio()
    if (!target) {
      toast.error('Enter valid custom aspect ratio numbers.')
      return
    }
    const tw = target.w
    const th = target.h

    let cropW: number
    let cropH: number
    if (W / H > tw / th) {
      cropH = H
      cropW = Math.round((H * tw) / th)
    } else {
      cropW = W
      cropH = Math.round((W * th) / tw)
    }
    if (cropW > W) cropW = W
    if (cropH > H) cropH = H

    const label = `${cropW} × ${cropH}`
    setResult(label)
  }, [srcW, srcH, targetRatio])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your numbers are computed right here in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="srcW">Source width (px)</Label>
          <Input id="srcW" type="number" min="1" value={srcW} onChange={(e) => setSrcW(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="srcH">Source height (px)</Label>
          <Input id="srcH" type="number" min="1" value={srcH} onChange={(e) => setSrcH(e.target.value)} className="min-h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="preset">Target aspect ratio</Label>
        <Select value={settings.preset} onValueChange={(v) => set({ preset: v })}>
          <SelectTrigger id="preset" className="min-h-11 w-full">
            <SelectValue placeholder="Select ratio" />
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.label} value={p.label}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {settings.preset === 'Custom' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="customW">Custom ratio width</Label>
            <Input id="customW" type="number" min="1" placeholder="e.g. 3" value={settings.customW} onChange={(e) => set({ customW: e.target.value })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="customH">Custom ratio height</Label>
            <Input id="customH" type="number" min="1" placeholder="e.g. 2" value={settings.customH} onChange={(e) => set({ customH: e.target.value })} className="min-h-11" />
          </div>
        </div>
      )}

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate crop
      </Button>

      {result && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}
