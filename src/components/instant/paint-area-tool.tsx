'use client'

// Paint Area Calculator — estimates wall paint needed from room dimensions
// and coats, fully client-side. All math happens in this tab; nothing is
// sent to any server.

import { useCallback, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PaintAreaTool() {
  const [length, setLength] = useState('')
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [doors, setDoors] = useState('')
  const [windows, setWindows] = useState('')
  const [result, setResult] = useState<{ area: number; liters: number; cans: number } | null>(null)

  const [settings, setSettings] = useToolSettings('paint-area', { coats: '2' })

  const run = useCallback(() => {
    const l = parseFloat(length)
    const w = parseFloat(width)
    const h = parseFloat(height)
    const d = parseFloat(doors) || 0
    const win = parseFloat(windows) || 0

    if (!length || !width || !height || isNaN(l) || isNaN(w) || isNaN(h)) {
      toast.error('Enter valid room dimensions first.')
      return
    }
    if (l <= 0 || w <= 0 || h <= 0) {
      toast.error('Dimensions must be greater than zero.')
      return
    }
    if (d < 0 || win < 0) {
      toast.error('Door and window areas cannot be negative.')
      return
    }

    const coats = parseInt(settings.coats, 10) || 2
    const wallArea = 2 * (l + w) * h
    const netArea = Math.max(0, wallArea - d - win)
    const liters = (netArea * coats) / 10 // 10 m² per liter per coat
    const cans = Math.ceil(liters / 2.5) // 2.5L cans

    setResult({ area: netArea, liters, cans })
  }, [length, width, height, doors, windows, settings.coats])

  const clear = useCallback(() => {
    setLength('')
    setWidth('')
    setHeight('')
    setDoors('')
    setWindows('')
    setResult(null)
    toast.success('Cleared all fields.')
  }, [])

  const download = useCallback(() => {
    if (!result) return
    const text = `Paint Area Estimate\nRoom: ${length}m × ${width}m × ${height}m\nCoats: ${settings.coats}\nNet wall area: ${result.area.toFixed(1)} m²\nPaint needed: ${result.liters.toFixed(1)} L\nRecommended cans (2.5L): ${result.cans}\n`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('paint-area-estimate.txt'))
  }, [result, length, width, height, settings.coats])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen here in your browser. Nothing leaves this device." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="room-length">Length (m)</Label>
          <Input id="room-length" type="number" inputMode="decimal" min="0" step="0.1" placeholder="e.g. 5" value={length} onChange={(e) => setLength(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="room-width">Width (m)</Label>
          <Input id="room-width" type="number" inputMode="decimal" min="0" step="0.1" placeholder="e.g. 4" value={width} onChange={(e) => setWidth(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="room-height">Height (m)</Label>
          <Input id="room-height" type="number" inputMode="decimal" min="0" step="0.1" placeholder="e.g. 2.5" value={height} onChange={(e) => setHeight(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="doors-area">Doors (m²)</Label>
          <Input id="doors-area" type="number" inputMode="decimal" min="0" step="0.1" placeholder="e.g. 3.2" value={doors} onChange={(e) => setDoors(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="windows-area">Windows (m²)</Label>
          <Input id="windows-area" type="number" inputMode="decimal" min="0" step="0.1" placeholder="e.g. 2.4" value={windows} onChange={(e) => setWindows(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="coats">Coats</Label>
        <Select id="coats" value={settings.coats} onValueChange={(v) => setSettings(v)} className="min-h-11">
          <option value="1">1 coat</option>
          <option value="2">2 coats</option>
          <option value="3">3 coats</option>
          <option value="4">4 coats</option>
        </Select>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Calculate</Button>
        <Button variant="outline" onClick={clear} className="min-h-11 sm:w-auto">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>
      {result && (
        <div className="rounded-md border bg-background p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Area</p>
              <p className="font-semibold">{result.area.toFixed(1)} m²</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Paint</p>
              <p className="font-semibold">{result.liters.toFixed(1)} L</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Cans</p>
              <p className="font-semibold">{result.cans}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={() => copyWithFeedback(`${result.area.toFixed(1)} m², ${result.liters.toFixed(1)} L, ${result.cans} cans`)}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={download}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
