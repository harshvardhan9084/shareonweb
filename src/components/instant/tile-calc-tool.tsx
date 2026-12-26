'use client'

// Tile Calculator — calculates tiles needed for a floor with wastage.
// Runs entirely client-side; no data leaves the browser.

import { useCallback, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TileCalcTool() {
  const [length, setLength] = useState('')
  const [width, setWidth] = useState('')
  const [tileSize, setTileSize] = useState('')
  const [settings, setSettings] = useToolSettings('tile-calc', { wastage: 10 })

  const parseNum = (v: string) => {
    const n = parseFloat(v)
    return isNaN(n) || n <= 0 ? null : n
  }

  const calculate = useCallback(() => {
    const l = parseNum(length)
    const w = parseNum(width)
    const t = parseNum(tileSize)

    if (!l || !w || !t) {
      toast.error('Enter valid positive numbers for all dimensions.')
      return null
    }

    const roomArea = l * w
    const tileArea = (t / 100) * (t / 100) // convert cm to m
    const baseTiles = Math.ceil(roomArea / tileArea)
    const withWastage = Math.ceil(baseTiles * (1 + settings.wastage / 100))

    return { roomArea, baseTiles, withWastage }
  }, [length, width, tileSize, settings.wastage])

  const [result, setResult] = useState<{ roomArea: number; baseTiles: number; withWastage: number } | null>(null)

  const run = useCallback(() => {
    const res = calculate()
    setResult(res)
  }, [calculate])

  const clear = useCallback(() => {
    setLength('')
    setWidth('')
    setTileSize('')
    setResult(null)
  }, [])

  const resultText = result
    ? `Room area: ${result.roomArea.toFixed(2)} m²\nBase tiles: ${result.baseTiles}\nWith ${settings.wastage}% wastage: ${result.withWastage} tiles`
    : ''

  const download = useCallback(() => {
    if (!result) {
      toast.error('Calculate first.')
      return
    }
    const blob = new Blob([resultText], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('tile-calc-results.txt'))
  }, [result, resultText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="room-length">Room length (m)</Label>
          <Input
            id="room-length"
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g. 4.5"
            value={length}
            onChange={(e) => setLength(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="room-width">Room width (m)</Label>
          <Input
            id="room-width"
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g. 3.2"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tile-size">Tile size (cm)</Label>
        <Input
          id="tile-size"
          type="number"
            min="0"
          step="0.5"
          placeholder="e.g. 60"
          value={tileSize}
          onChange={(e) => setTileSize(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="wastage">Wastage: {settings.wastage}%</Label>
        <Slider
          id="wastage"
          min={0}
          max={30}
          step={1}
          value={[settings.wastage]}
          onValueChange={(v) => setSettings({ wastage: v[0] })}
          className="py-2"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Calculate</Button>
        <Button variant="outline" onClick={clear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Room area</p>
              <p className="text-lg font-semibold">{result.roomArea.toFixed(2)} m²</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Base tiles</p>
              <p className="text-lg font-semibold">{result.baseTiles}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">With wastage</p>
              <p className="text-lg font-semibold">{result.withWastage}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(resultText)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={download}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
