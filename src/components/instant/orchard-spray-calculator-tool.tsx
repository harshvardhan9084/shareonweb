'use client'

// Orchard Spray Calculator — computes total spray volume, product concentrate,
// and per-pass mixing tables entirely on this device. No data leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  area: '5',
  areaUnit: 'acres',
  rowSpacing: '20',
  inRowSpacing: '10',
  waterPerTree: '5',
  productRate: '2',
  passes: '2',
}

const AREA_FACTOR: Record<string, number> = { acres: 43560, sqft: 1 }

function parseNum(value: string): number {
  const n = parseFloat(value)
  return isFinite(n) && n > 0 ? n : NaN
}

export function OrchardSprayCalculatorTool() {
  const [settings, set] = useToolSettings('orchard-spray-calculator', DEFAULTS)
  const [csvBlob, setCsvBlob] = useState<Blob | null>(null)

  const areaSqFt = useMemo(() => parseNum(settings.area) * AREA_FACTOR[settings.areaUnit], [settings.area, settings.areaUnit])
  const rowSpacing = parseNum(settings.rowSpacing)
  const inRowSpacing = parseNum(settings.inRowSpacing)
  const waterPerTree = parseNum(settings.waterPerTree)
  const productRate = parseNum(settings.productRate)
  const passes = parseInt(settings.passes, 10)

  const valid = areaSqFt > 0 && rowSpacing > 0 && inRowSpacing > 0 && waterPerTree > 0 && productRate > 0 && passes > 0

  const result = useMemo(() => {
    if (!valid) return null
    const treeSpacingSqFt = rowSpacing * inRowSpacing
    const treeCount = Math.ceil(areaSqFt / treeSpacingSqFt)
    const totalVolumeGal = treeCount * waterPerTree
    const totalConcentrateGal = totalVolumeGal * (productRate / 100)
    const perPassVolumeGal = totalVolumeGal / passes
    const perPassConcentrateGal = totalConcentrateGal / passes
    return { treeCount, totalVolumeGal, totalConcentrateGal, perPassVolumeGal, perPassConcentrateGal }
  }, [valid, areaSqFt, rowSpacing, inRowSpacing, waterPerTree, productRate, passes])

  const run = useCallback(() => {
    if (!valid) {
      toast.error('Please fill in all fields with positive numbers.')
      return
    }
    toast.success('Calculation ready.')
  }, [valid])

  const buildCsv = useCallback(() => {
    if (!result) return
    const rows = [
      ['Block', 'Area (sq ft)', 'Trees', 'Water per Tree (gal)', 'Total Volume (gal)', 'Concentrate (gal)', 'Per-Pass Volume (gal)', 'Per-Pass Concentrate (gal)'],
      ['Full Orchard', areaSqFt.toFixed(0), result.treeCount.toString(), waterPerTree.toFixed(1), result.totalVolumeGal.toFixed(1), result.totalConcentrateGal.toFixed(2), result.perPassVolumeGal.toFixed(1), result.perPassConcentrateGal.toFixed(2)],
    ]
    const csvText = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' })
    setCsvBlob(blob)
    downloadBlob(blob, safeFilename('orchard-spray-calculations.csv'))
  }, [result, areaSqFt, waterPerTree])

  const mixingTable = useMemo(() => {
    if (!result) return []
    const perPassWater = result.perPassVolumeGal - result.perPassConcentrateGal
    return [
      { step: 'Per Pass — Water', value: perPassWater.toFixed(1), unit: 'gal' },
      { step: 'Per Pass — Product Concentrate', value: result.perPassConcentrateGal.toFixed(2), unit: 'gal' },
      { step: 'Total — Water', value: (result.totalVolumeGal - result.totalConcentrateGal).toFixed(1), unit: 'gal' },
      { step: 'Total — Product Concentrate', value: result.totalConcentrateGal.toFixed(2), unit: 'gal' },
    ]
  }, [result])

  const inputClass = 'min-h-11'

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab. Your orchard data never leaves your device." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="area">Orchard area</Label>
          <div className="flex gap-2">
            <Input id="area" type="number" min="0" step="any" value={settings.area} onChange={(e) => set({ area: e.target.value })} className={inputClass} />
            <Select value={settings.areaUnit} onValueChange={(v) => set({ areaUnit: v })}>
              <SelectTrigger id="area-unit" className={`w-28 ${inputClass}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="acres">Acres</SelectItem>
                <SelectItem value="sqft">Sq ft</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="row-spacing">Row spacing (ft)</Label>
          <Input id="row-spacing" type="number" min="0" step="any" value={settings.rowSpacing} onChange={(e) => set({ rowSpacing: e.target.value })} className={inputClass} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="in-row-spacing">In-row spacing (ft)</Label>
          <Input id="in-row-spacing" type="number" min="0" step="any" value={settings.inRowSpacing} onChange={(e) => set({ inRowSpacing: e.target.value })} className={inputClass} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="water-per-tree">Water per tree (gal)</Label>
          <Input id="water-per-tree" type="number" min="0" step="any" value={settings.waterPerTree} onChange={(e) => set({ waterPerTree: e.target.value })} className={inputClass} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="product-rate">Product rate (% per gal)</Label>
          <Input id="product-rate" type="number" min="0" step="any" value={settings.productRate} onChange={(e) => set({ productRate: e.target.value })} className={inputClass} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="passes">Passes</Label>
          <Select value={settings.passes} onValueChange={(v) => set({ passes: v })}>
            <SelectTrigger id="passes" className={inputClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5].map((p) => (
                <SelectItem key={p} value={p.toString()}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>

      {result && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Trees</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{result.treeCount.toLocaleString()}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total volume</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{result.totalVolumeGal.toFixed(1)} <span className="text-sm font-normal text-muted-foreground">gal</span></p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Concentrate</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{result.totalConcentrateGal.toFixed(2)} <span className="text-sm font-normal text-muted-foreground">gal</span></p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Per pass</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{result.perPassVolumeGal.toFixed(1)} <span className="text-sm font-normal text-muted-foreground">gal</span></p>
              </CardContent>
            </Card>
          </div>

          <Separator />

          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Mixing table</h3>
            {mixingTable.map((row) => (
              <div key={row.step} className="flex items-center justify-between rounded-md border bg-background p-3">
                <span className="text-sm">{row.step}</span>
                <span className="font-medium">{row.value} {row.unit}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(mixingTable.map((r) => `${r.step}: ${r.value} ${r.unit}`).join('\n'))}>
              Copy table
            </Button>
            <Button variant="outline" className="min-h-11" onClick={buildCsv}>
              Download CSV
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
