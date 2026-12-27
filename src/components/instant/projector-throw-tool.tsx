'use client'

// Projector Distance — calculate throw distance and screen size from projector specs.
// All math is done locally in the browser; nothing is sent to a server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'screen' }

export function ProjectorThrowTool() {
  const [settings, set] = useToolSettings('projector-throw', DEFAULTS)
  const [ratio, setRatio] = useState('1.5')
  const [screenWidth, setScreenWidth] = useState('')
  const [distance, setDistance] = useState('')
  const [result, setResult] = useState('')

  const run = useCallback(() => {
    const r = parseFloat(ratio)
    if (isNaN(r) || r <= 0) {
      toast.error('Enter a valid throw ratio greater than zero.')
      return
    }

    if (settings.mode === 'screen') {
      const d = parseFloat(distance)
      if (isNaN(d) || d <= 0) {
        toast.error('Enter a valid distance greater than zero.')
        return
      }
      const w = d / r
      setScreenWidth('')
      setResult(`Screen width: ${w.toFixed(2)} units`)
    } else {
      const w = parseFloat(screenWidth)
      if (isNaN(w) || w <= 0) {
        toast.error('Enter a valid screen width greater than zero.')
        return
      }
      const d = w * r
      setDistance('')
      setResult(`Throw distance: ${d.toFixed(2)} units`)
    }
  }, [ratio, screenWidth, distance, settings.mode])

  const copyResult = useCallback(async () => {
    if (!result) return
    await copyWithFeedback(result)
  }, [result])

  const downloadResult = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    const filename = safeFilename('projector-result.txt', 'projector-result.txt')
    downloadBlob(blob, filename)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="ratio">Throw ratio</Label>
        <Input
          id="ratio"
          type="number"
          min="0.1"
          step="0.1"
          value={ratio}
          onChange={(e) => setRatio(e.target.value)}
          className="min-h-11"
          placeholder="e.g. 1.5"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="mode">Calculate</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="mode" className="min-h-11 w-full">
            <SelectValue placeholder="Choose what to calculate" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="screen">Screen width from distance</SelectItem>
            <SelectItem value="distance">Distance from screen width</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.mode === 'screen' ? (
        <div className="space-y-2">
          <Label htmlFor="distance">Distance to screen (same units as width)</Label>
          <Input
            id="distance"
            type="number"
            min="0"
            step="0.1"
            value={distance}
            onChange={(e) => setDistance(e.target.value)}
            className="min-h-11"
            placeholder="e.g. 300"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="screenWidth">Screen width (same units as distance)</Label>
          <Input
            id="screenWidth"
            type="number"
            min="0"
            step="0.1"
            value={screenWidth}
            onChange={(e) => setScreenWidth(e.target.value)}
            className="min-h-11"
            placeholder="e.g. 200"
          />
        </div>
      )}

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>

      {result && (
        <div className="space-y-2">
          <div className="rounded-md border bg-background p-3">
            <p className="text-sm font-medium">{result}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadResult}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
