'use client'

// Thread Consumption Estimator — estimate thread needed for a sewing project
// before buying. Uses per-meter ratios for straight, zigzag, and overcast
// stitches, adjusts for layer thickness, adds a 20% waste reserve, and offers
// overlock guidance. Runs entirely in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  seamLength: '1',
  stitchType: 'straight',
  layers: 'medium',
  numSeams: '1',
  fabricContent: 'cotton',
}

const STITCH_RATIOS = {
  straight: 2.5,
  zigzag: 3.8,
  overcast: 4.5,
}

const LAYER_FACTORS = {
  thin: 0.8,
  medium: 1.0,
  thick: 1.3,
}

const FABRIC_GUIDANCE: Record<string, { needle: string; note: string }> = {
  cotton: { needle: '80/12', note: 'Universal needle works well for woven cotton.' },
  knit: { needle: '75/11 ballpoint', note: 'Ballpoint needle prevents skipped stitches on knits.' },
  denim: { needle: '90/14', note: 'Jeans needle handles thick denim layers.' },
  silk: { needle: '70/10', note: 'Sharp microtex needle for delicate silk.' },
  fleece: { needle: '80/12 ballpoint', note: 'Ballpoint needle glides through fleece.' },
}

const WASTE_RESERVE = 0.2

export function ThreadConsumptionEstimatorTool() {
  const [settings, set] = useToolSettings('thread-consumption-estimator', DEFAULTS)
  const [result, setResult] = useState<number | null>(null)

  const run = useCallback(() => {
    const seamLength = parseFloat(settings.seamLength)
    const numSeams = parseInt(settings.numSeams, 10)

    if (isNaN(seamLength) || seamLength <= 0) {
      toast.error('Enter a seam length greater than zero.')
      return
    }
    if (isNaN(numSeams) || numSeams <= 0) {
      toast.error('Enter a number of seams greater than zero.')
      return
    }
    if (numSeams > 1000) {
      toast.error('Number of seams is too large. Enter a value up to 1000.')
      return
    }

    const ratio = STITCH_RATIOS[settings.stitchType as keyof typeof STITCH_RATIOS]
    const factor = LAYER_FACTORS[settings.layers as keyof typeof LAYER_FACTORS]
    const perSeam = seamLength * ratio * factor
    const total = perSeam * numSeams * (1 + WASTE_RESERVE)
    setResult(total)
  }, [settings])

  const handleCopy = useCallback(async () => {
    if (result === null) return
    const text = `Thread consumption: ${result.toFixed(1)} m (incl. 20% waste)`
    await copyWithFeedback(text)
  }, [result])

  const handleDownload = useCallback(() => {
    if (result === null) return
    const numSeams = parseInt(settings.numSeams, 10)
    const csv = `item,value,unit\nseam_length,${settings.seamLength},m\nstitch_type,${settings.stitchType},\nlayers,${settings.layers},\nnum_seams,${settings.numSeams},\nthread_per_seam,${(result / numSeams).toFixed(2)},m\ntotal_thread_with_waste,${result.toFixed(2)},m\nwaste_reserve,20,%\nfabric_content,${settings.fabricContent},\nneedle_size,${FABRIC_GUIDANCE[settings.fabricContent].needle},\n`
    const blob = new Blob([csv], { type: 'text/csv' })
    const fileName = 'thread-consumption.csv'
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = fileName
    a.click()
    URL.revokeObjectURL(a.href)
  }, [result, settings])

  const guidance = FABRIC_GUIDANCE[settings.fabricContent]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="seam-length">Seam length (m)</Label>
          <Input
            id="seam-length"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.seamLength}
            onChange={(e) => set({ seamLength: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="num-seams">Number of seams</Label>
          <Input
            id="num-seams"
            type="number"
            min="1"
            step="1"
            max="1000"
            value={settings.numSeams}
            onChange={(e) => set({ numSeams: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stitch-type">Stitch type</Label>
          <Select
            value={settings.stitchType}
            onValueChange={(v) => set({ stitchType: v })}
          >
            <SelectTrigger id="stitch-type" className="min-h-11">
              <span>{
                settings.stitchType === 'straight' ? 'Straight' :
                settings.stitchType === 'zigzag' ? 'Zigzag' : 'Overcast'
              }</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="straight">Straight</SelectItem>
              <SelectItem value="zigzag">Zigzag</SelectItem>
              <SelectItem value="overcast">Overcast</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="layers">Layer thickness</Label>
          <Select
            value={settings.layers}
            onValueChange={(v) => set({ layers: v })}
          >
            <SelectTrigger id="layers" className="min-h-11">
              <span>{
                settings.layers === 'thin' ? 'Thin' :
                settings.layers === 'medium' ? 'Medium' : 'Thick'
              }</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="thin">Thin</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="thick">Thick</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="fabric-content">Fabric content (overlock guidance)</Label>
          <Select
            value={settings.fabricContent}
            onValueChange={(v) => set({ fabricContent: v })}
          >
            <SelectTrigger id="fabric-content" className="min-h-11">
              <span>{
                settings.fabricContent === 'cotton' ? 'Cotton' :
                settings.fabricContent === 'knit' ? 'Knit' :
                settings.fabricContent === 'denim' ? 'Denim' :
                settings.fabricContent === 'silk' ? 'Silk' : 'Fleece'
              }</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cotton">Cotton</SelectItem>
              <SelectItem value="knit">Knit</SelectItem>
              <SelectItem value="denim">Denim</SelectItem>
              <SelectItem value="silk">Silk</SelectItem>
              <SelectItem value="fleece">Fleece</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
        </div>
      </div>

      {result !== null && (
        <div className="space-y-3">
          <div className="rounded-md border border-border bg-background p-4">
            <p className="text-sm text-muted-foreground">Total thread needed (incl. 20% waste)</p>
            <p className="text-2xl font-semibold">{result.toFixed(1)} m</p>
            <p className="mt-1 text-xs text-muted-foreground">
              ~{(result / 100).toFixed(2)} spools of 100 m
            </p>
          </div>
          <div className="rounded-md border border-border bg-background p-3 text-sm">
            <p><strong>Overlock guidance:</strong> {guidance.note}</p>
            <p><strong>Needle size:</strong> {guidance.needle}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download CSV</Button>
            <TwoStepClear
              question="Clear results and reset inputs?"
              onErase={() => { setResult(null); set({ seamLength: '1', numSeams: '1' }) }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
