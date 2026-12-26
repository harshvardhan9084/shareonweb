'use client'

// Brick Calculator — estimates bricks and mortar for a wall.
// Runs fully in the browser; no server or network calls.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type BrickSize = { name: string; length: number; width: number; height: number }

const BRICK_PRESETS: BrickSize[] = [
  { name: 'Standard (215×102.5×65 mm)', length: 0.215, width: 0.1025, height: 0.065 },
  { name: 'Modular (194×92×57 mm)', length: 0.194, width: 0.092, height: 0.057 },
  { name: 'Queen (203×92×57 mm)', length: 0.203, width: 0.092, height: 0.057 },
  { name: 'Engineer (203×92×92 mm)', length: 0.203, width: 0.092, height: 0.092 },
]

export function BrickCalcTool() {
  const [wallLength, setWallLength] = useState('4')
  const [wallHeight, setWallHeight] = useState('2.5')
  const [wallThickness, setWallThickness] = useState('0.1025')
  const [brickPreset, setBrickPreset] = useState('0')
  const [customBrick, setCustomBrick] = useState({ length: '0.215', width: '0.1025', height: '0.065' })
  const [joint, setJoint] = useState('0.01')
  const [openingWidth, setOpeningWidth] = useState('0')
  const [openingHeight, setOpeningHeight] = useState('0')
  const [openingCount, setOpeningCount] = useState('0')
  const [wastage, setWastage] = useState(10)

  const [settings, setSettings] = useToolSettings('brick-calc', { preset: '0', joint: '0.01', wastage: 10 })

  const brick = useMemo(() => {
    const idx = Number(brickPreset)
    if (idx >= 0 && idx < BRICK_PRESETS.length) return BRICK_PRESETS[idx]
    return { name: 'Custom', length: parseFloat(customBrick.length) || 0, width: parseFloat(customBrick.width) || 0, height: parseFloat(customBrick.height) || 0 }
  }, [brickPreset, customBrick])

  const result = useMemo(() => {
    const L = parseFloat(wallLength)
    const H = parseFloat(wallHeight)
    const T = parseFloat(wallThickness)
    const j = parseFloat(joint)
    const ow = parseFloat(openingWidth)
    const oh = parseFloat(openingHeight)
    const oc = parseFloat(openingCount)

    if (!L || !H || !T || L <= 0 || H <= 0 || T <= 0) return null
    if (!brick.length || !brick.width || !brick.height) return null
    if (isNaN(j) || j < 0) return null

    const wallVolume = L * H * T
    const openingVolume = ow * oh * T * oc
    const netVolume = Math.max(0, wallVolume - openingVolume)

    const brickVolume = (brick.length + j) * (brick.width + j) * (brick.height + j)
    const bricksPerM3 = 1 / brickVolume
    const bricksRaw = netVolume * bricksPerM3
    const bricks = Math.ceil(bricksRaw * (1 + wastage / 100))

    const mortarVolume = netVolume - bricksRaw * brick.length * brick.width * brick.height
    const mortar = Math.max(0, mortarVolume * (1 + wastage / 100))

    const bricksPerM2 = Math.ceil((1 / ((brick.length + j) * (brick.height + j))) * (1 + wastage / 100))

    return { bricks, mortar, bricksPerM2, netVolume, wallVolume, openingVolume }
  }, [wallLength, wallHeight, wallThickness, brick, joint, openingWidth, openingHeight, openingCount, wastage])

  const reset = useCallback(() => {
    setWallLength('4')
    setWallHeight('2.5')
    setWallThickness('0.1025')
    setBrickPreset('0')
    setCustomBrick({ length: '0.215', width: '0.1025', height: '0.065' })
    setJoint('0.01')
    setOpeningWidth('0')
    setOpeningHeight('0')
    setOpeningCount('0')
    setWastage(10)
  }, [])

  const handlePresetChange = useCallback((value: string) => {
    setBrickPreset(value)
    const idx = Number(value)
    if (idx >= 0 && idx < BRICK_PRESETS.length) {
      const b = BRICK_PRESETS[idx]
      setCustomBrick({ length: String(b.length), width: String(b.width), height: String(b.height) })
    }
  }, [])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter valid wall dimensions first.')
      return
    }
    const text = `Brick Estimate\nWall: ${wallLength} m × ${wallHeight} m × ${wallThickness} m\nBrick: ${brick.name}\nJoint: ${joint} m\nOpenings: ${openingCount} × ${openingWidth} m × ${openingHeight} m\nWastage: ${wastage}%\n\nBricks needed: ${result.bricks}\nMortar needed: ${result.mortar.toFixed(3)} m³\nBricks per m²: ${result.bricksPerM2}`
    copyWithFeedback(text)
  }, [result, wallLength, wallHeight, wallThickness, brick, joint, openingWidth, openingHeight, openingCount, wastage])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Enter valid wall dimensions first.')
      return
    }
    const text = `Brick Estimate\nWall: ${wallLength} m × ${wallHeight} m × ${wallThickness} m\nBrick: ${brick.name}\nJoint: ${joint} m\nOpenings: ${openingCount} × ${openingWidth} m × ${openingHeight} m\nWastage: ${wastage}%\n\nBricks needed: ${result.bricks}\nMortar needed: ${result.mortar.toFixed(3)} m³\nBricks per m²: ${result.bricksPerM2}`
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('brick-calc-estimate.txt'))
  }, [result, wallLength, wallHeight, wallThickness, brick, joint, openingWidth, openingHeight, openingCount, wastage])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="wall-length">Wall length (m)</Label>
          <Input id="wall-length" type="number" min="0" step="0.01" value={wallLength} onChange={(e) => setWallLength(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="wall-height">Wall height (m)</Label>
          <Input id="wall-height" type="number" min="0" step="0.01" value={wallHeight} onChange={(e) => setWallHeight(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="wall-thickness">Wall thickness (m)</Label>
          <Input id="wall-thickness" type="number" min="0" step="0.001" value={wallThickness} onChange={(e) => setWallThickness(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="brick-preset">Brick size</Label>
          <Select value={brickPreset} onValueChange={handlePresetChange}>
            <SelectTrigger id="brick-preset" className="min-h-11">
              <SelectValue placeholder="Select brick size" />
            </SelectTrigger>
            <SelectContent>
              {BRICK_PRESETS.map((b, i) => (
                <SelectItem key={i} value={String(i)}>{b.name}</SelectItem>
              ))}
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {brickPreset === 'custom' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="brick-len">Brick length (m)</Label>
            <Input id="brick-len" type="number" min="0" step="0.001" value={customBrick.length} onChange={(e) => setCustomBrick({ ...customBrick, length: e.target.value })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="brick-wid">Brick width (m)</Label>
            <Input id="brick-wid" type="number" min="0" step="0.001" value={customBrick.width} onChange={(e) => setCustomBrick({ ...customBrick, width: e.target.value })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="brick-hgt">Brick height (m)</Label>
            <Input id="brick-hgt" type="number" min="0" step="0.001" value={customBrick.height} onChange={(e) => setCustomBrick({ ...customBrick, height: e.target.value })} className="min-h-11" />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="joint">Mortar joint thickness (m)</Label>
        <Input id="joint" type="number" min="0" step="0.001" value={joint} onChange={(e) => setJoint(e.target.value)} className="min-h-11" />
      </div>

      <Separator />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="opening-width">Opening width (m)</Label>
          <Input id="opening-width" type="number" min="0" step="0.01" value={openingWidth} onChange={(e) => setOpeningWidth(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="opening-height">Opening height (m)</Label>
          <Input id="opening-height" type="number" min="0" step="0.01" value={openingHeight} onChange={(e) => setOpeningHeight(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="opening-count">Number of openings</Label>
          <Input id="opening-count" type="number" min="0" step="1" value={openingCount} onChange={(e) => setOpeningCount(e.target.value)} className="min-h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between">
          <Label htmlFor="wastage">Wastage</Label>
          <span className="text-sm text-muted-foreground">{wastage}%</span>
        </div>
        <Slider id="wastage" min={0} max={30} step={1} value={[wastage]} onValueChange={(v) => setWastage(v[0])} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={reset} variant="outline" className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Reset
        </Button>
      </div>

      {result && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-sm text-muted-foreground">Bricks needed</p>
                <p className="text-2xl font-bold">{result.bricks.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Mortar needed</p>
                <p className="text-2xl font-bold">{result.mortar.toFixed(2)} m³</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Bricks per m²</p>
                <p className="text-2xl font-bold">{result.bricksPerM2}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleCopy} variant="outline" size="sm" className="min-h-11">
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <Button onClick={handleDownload} variant="outline" size="sm" className="min-h-11">
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
