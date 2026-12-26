'use client'

// Border Radius Generator — sculpt per-corner radii with sliders and a live
// preview. All CSS is generated locally in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Copy, Lock, Unlock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function RadiusGeneratorTool() {
  const [settings, setSettings] = useToolSettings('radius-generator', {
    tl: 24,
    tr: 24,
    br: 24,
    bl: 24,
    sync: true,
  })

  const [tl, setTl] = useState(settings.tl)
  const [tr, setTr] = useState(settings.tr)
  const [br, setBr] = useState(settings.br)
  const [bl, setBl] = useState(settings.bl)
  const [sync, setSync] = useState(settings.sync)

  const updateCorner = useCallback(
    (corner: 'tl' | 'tr' | 'br' | 'bl', value: number) => {
      if (sync) {
        setTl(value)
        setTr(value)
        setBr(value)
        setBl(value)
      } else {
        if (corner === 'tl') setTl(value)
        if (corner === 'tr') setTr(value)
        if (corner === 'br') setBr(value)
        if (corner === 'bl') setBl(value)
      }
    },
    [sync]
  )

  const css = `border-radius: ${tl}px ${tr}px ${br}px ${bl}px;`

  const applyPreset = useCallback(
    (preset: number[]) => {
      setTl(preset[0])
      setTr(preset[1])
      setBr(preset[2])
      setBl(preset[3])
    },
    []
  )

  const copyCss = useCallback(() => {
    copyWithFeedback(css)
  }, [css])

  const toggleSync = useCallback(() => {
    setSync((prev) => {
      const next = !prev
      if (next) {
        const avg = Math.round((tl + tr + br + bl) / 4)
        setTl(avg)
        setTr(avg)
        setBr(avg)
        setBl(avg)
      }
      return next
    })
  }, [tl, tr, br, bl])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Live preview */}
        <div className="space-y-3">
          <Label>Preview</Label>
          <div
            className="flex h-48 w-full items-center justify-center border border-border bg-background p-6"
            style={{ borderTopLeftRadius: tl, borderTopRightRadius: tr, borderBottomRightRadius: br, borderBottomLeftRadius: bl }}
          >
            <div className="text-sm text-muted-foreground">Sculpt me</div>
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Corners</Label>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={toggleSync}
              aria-label={sync ? 'Unlock corners' : 'Lock corners'}
            >
              {sync ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
              {sync ? 'Locked' : 'Unlocked'}
            </Button>
          </div>

          <div className="space-y-1">
            <Label htmlFor="tl">Top-left</Label>
            <Slider id="tl" min={0} max={200} step={1} value={[tl]} onValueChange={([v]) => updateCorner('tl', v)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="tr">Top-right</Label>
            <Slider id="tr" min={0} max={200} step={1} value={[tr]} onValueChange={([v]) => updateCorner('tr', v)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="br">Bottom-right</Label>
            <Slider id="br" min={0} max={200} step={1} value={[br]} onValueChange={([v]) => updateCorner('br', v)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="bl">Bottom-left</Label>
            <Slider id="bl" min={0} max={200} step={1} value={[bl]} onValueChange={([v]) => updateCorner('bl', v)} />
          </div>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => applyPreset([0, 0, 0, 0])}>
          Square
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => applyPreset([8, 8, 8, 8])}>
          Small
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => applyPreset([16, 16, 16, 16])}>
          Medium
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => applyPreset([32, 32, 32, 32])}>
          Large
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => applyPreset([50, 50, 50, 50])}>
          Pill
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => applyPreset([0, 50, 0, 50])}>
          Wave
        </Button>
      </div>

      {/* Output */}
      <div className="space-y-2">
        <Label>CSS output</Label>
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{css}</code>
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyCss}>
            <Copy className="h-4 w-4" />
            Copy
          </Button>
        </div>
      </div>
    </div>
  )
}
