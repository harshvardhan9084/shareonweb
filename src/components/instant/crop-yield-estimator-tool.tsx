'use client'

// Crop Yield Estimator — estimates crop yield from field area, spacing,
// and ear/pod counts. All calculations happen locally in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  units: 'imperial' as 'imperial' | 'metric',
  crop: 'corn',
  area: '',
  plantSpacing: '',
  rowSpacing: '',
  earsPerPlant: '',
  kernelsPerEar: '',
}

const CROP_PRESETS: Record<string, { label: string; plantSpacing: number; rowSpacing: number; earsPerPlant: number; kernelsPerEar: number; weightPerKernel: number; bushelWeight: number }> = {
  corn: { label: 'Corn', plantSpacing: 8, rowSpacing: 30, earsPerPlant: 1, kernelsPerEar: 600, weightPerKernel: 0.00025, bushelWeight: 56 },
  soybeans: { label: 'Soybeans', plantSpacing: 2, rowSpacing: 30, earsPerPlant: 30, kernelsPerEar: 3, weightPerKernel: 0.00015, bushelWeight: 60 },
  wheat: { label: 'Wheat', plantSpacing: 1, rowSpacing: 7, earsPerPlant: 1, kernelsPerEar: 40, weightPerKernel: 0.00004, bushelWeight: 60 },
}

export function CropYieldEstimatorTool() {
  const [settings, set] = useToolSettings('crop-yield-estimator', DEFAULTS)
  const [units, setUnits] = useState<'imperial' | 'metric'>(settings.units)
  const [crop, setCrop] = useState<string>(settings.crop)
  const [area, setArea] = useState(settings.area)
  const [plantSpacing, setPlantSpacing] = useState(settings.plantSpacing)
  const [rowSpacing, setRowSpacing] = useState(settings.rowSpacing)
  const [earsPerPlant, setEarsPerPlant] = useState(settings.earsPerPlant)
  const [kernelsPerEar, setKernelsPerEar] = useState(settings.kernelsPerEar)

  const preset = CROP_PRESETS[crop] ?? CROP_PRESETS.corn

  const applyPreset = useCallback(() => {
    setPlantSpacing(String(preset.plantSpacing))
    setRowSpacing(String(preset.rowSpacing))
    setEarsPerPlant(String(preset.earsPerPlant))
    setKernelsPerEar(String(preset.kernelsPerEar))
  }, [preset])

  const clearAll = useCallback(() => {
    setArea('')
    setPlantSpacing('')
    setRowSpacing('')
    setEarsPerPlant('')
    setKernelsPerEar('')
  }, [])

  const result = useMemo(() => {
    const areaNum = parseFloat(area)
    const psNum = parseFloat(plantSpacing)
    const rsNum = parseFloat(rowSpacing)
    const epNum = parseFloat(earsPerPlant)
    const kpNum = parseFloat(kernelsPerEar)

    if ([areaNum, psNum, rsNum, epNum, kpNum].some((v) => Number.isNaN(v) || v <= 0)) {
      return null
    }

    let plantsPerAcre: number
    let totalWeightLbs: number
    let bushelsPerAcre: number

    if (units === 'imperial') {
      const sqInPerAcre = 43560 * 144
      plantsPerAcre = sqInPerAcre / (psNum * rsNum)
      totalWeightLbs = plantsPerAcre * areaNum * epNum * kpNum * preset.weightPerKernel
      bushelsPerAcre = totalWeightLbs / (areaNum * preset.bushelWeight)
    } else {
      const sqMeterPerHectare = 10000
      const psM = psNum / 100
      const rsM = rsNum / 100
      plantsPerAcre = (sqMeterPerHectare / (psM * rsM)) * 0.404686
      totalWeightLbs = plantsPerAcre * areaNum * epNum * kpNum * preset.weightPerKernel
      bushelsPerAcre = totalWeightLbs / (areaNum * preset.bushelWeight)
    }

    return {
      plantsPerAcre,
      totalPlants: plantsPerAcre * areaNum,
      totalWeightLbs,
      bushelsPerAcre,
      totalBushels: bushelsPerAcre * areaNum,
    }
  }, [area, plantSpacing, rowSpacing, earsPerPlant, kernelsPerEar, units, preset])

  const handleUnitsChange = useCallback((value: string) => {
    const u = value as 'imperial' | 'metric'
    setUnits(u)
    set({ units: u })
  }, [set])

  const handleCropChange = useCallback((value: string) => {
    setCrop(value)
    set({ crop: value })
  }, [set])

  const copyResults = useCallback(() => {
    if (!result) {
      toast.error('Enter valid values first.')
      return
    }
    const text = `Crop Yield Estimate\nPlants per acre: ${result.plantsPerAcre.toFixed(2)}\nTotal weight: ${result.totalWeightLbs.toFixed(2)} lbs\nBushels per acre: ${result.bushelsPerAcre.toFixed(2)}`
    copyWithFeedback(text)
  }, [result])

  const fieldClass = 'min-h-11'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen right here on this device. Nothing is sent anywhere." />

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="units">Units</Label>
          <Select value={units} onValueChange={handleUnitsChange}>
            <SelectTrigger id="units" className={fieldClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="imperial">Imperial (acres)</SelectItem>
              <SelectItem value="metric">Metric (hectares)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="crop">Crop preset</Label>
          <Select value={crop} onValueChange={handleCropChange}>
            <SelectTrigger id="crop" className={fieldClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(CROP_PRESETS).map(([key, val]) => (
                <SelectItem key={key} value={key}>{val.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button variant="outline" size="sm" onClick={applyPreset} className="min-h-11 w-full sm:w-auto">
        Apply {preset.label} preset values
      </Button>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="area">Field area ({units === 'imperial' ? 'acres' : 'hectares'})</Label>
          <Input id="area" type="number" min="0" inputMode="decimal" placeholder="e.g. 10" value={area} onChange={(e) => setArea(e.target.value)} className={fieldClass} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="plant-spacing">Plant spacing ({units === 'imperial' ? 'in' : 'cm'})</Label>
          <Input id="plant-spacing" type="number" min="0" inputMode="decimal" placeholder="e.g. 8" value={plantSpacing} onChange={(e) => setPlantSpacing(e.target.value)} className={fieldClass} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="row-spacing">Row spacing ({units === 'imperial' ? 'in' : 'cm'})</Label>
          <Input id="row-spacing" type="number" min="0" inputMode="decimal" placeholder="e.g. 30" value={rowSpacing} onChange={(e) => setRowSpacing(e.target.value)} className={fieldClass} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ears-per-plant">Ears/pods per plant</Label>
          <Input id="ears-per-plant" type="number" min="0" inputMode="decimal" placeholder="e.g. 1" value={earsPerPlant} onChange={(e) => setEarsPerPlant(e.target.value)} className={fieldClass} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="kernels-per-ear">Kernels/beans per ear</Label>
          <Input id="kernels-per-ear" type="number" min="0" inputMode="decimal" placeholder="e.g. 600" value={kernelsPerEar} onChange={(e) => setKernelsPerEar(e.target.value)} className={fieldClass} />
        </div>
      </div>

      <TwoStepClear
        question="Clear all inputs?"
        onErase={clearAll}
        confirmLabel="Clear"
        keepLabel="Keep"
      />

      {result && (
        <div className="space-y-4">
          <div className="rounded-lg border bg-background p-4 space-y-2">
            <h3 className="text-sm font-semibold">Estimated yield</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Plants per acre</p>
                <p className="text-lg font-bold">{result.plantsPerAcre.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total weight</p>
                <p className="text-lg font-bold">{result.totalWeightLbs.toFixed(2)} lbs</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Bushels per acre</p>
                <p className="text-lg font-bold">{result.bushelsPerAcre.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total bushels</p>
                <p className="text-lg font-bold">{result.totalBushels.toFixed(2)}</p>
              </div>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Metric</TableHead>
                <TableHead className="text-right">Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Plants per acre</TableCell>
                <TableCell className="text-right">{result.plantsPerAcre.toFixed(2)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Total plants</TableCell>
                <TableCell className="text-right">{result.totalPlants.toFixed(2)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Total weight (lbs)</TableCell>
                <TableCell className="text-right">{result.totalWeightLbs.toFixed(2)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Bushels per acre</TableCell>
                <TableCell className="text-right">{result.bushelsPerAcre.toFixed(2)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Total bushels</TableCell>
                <TableCell className="text-right">{result.totalBushels.toFixed(2)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>

          <Button variant="outline" onClick={copyResults} className="min-h-11 w-full sm:w-auto">
            Copy results
          </Button>
        </div>
      )}
    </div>
  )
}