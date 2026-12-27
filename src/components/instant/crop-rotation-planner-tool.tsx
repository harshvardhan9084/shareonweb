'use client'

// Crop Rotation Planner — builds a year-by-year rotation matrix that avoids
// repeating a plant family in the same field consecutively. All logic runs
// in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { fields: 3, years: 4 }

const FAMILIES: Record<string, string> = {
  tomato: 'nightshade', potato: 'nightshade', pepper: 'nightshade', eggplant: 'nightshade',
  bean: 'legume', pea: 'legume', lentil: 'legume',
  carrot: 'umbellifer', parsley: 'umbellifer', dill: 'umbellifer',
  lettuce: 'composite', sunflower: 'composite', artichoke: 'composite',
  cabbage: 'brassica', broccoli: 'brassica', kale: 'brassica', radish: 'brassica',
  onion: 'allium', garlic: 'allium', leek: 'allium',
  corn: 'grass', wheat: 'grass', oat: 'grass',
  cucumber: 'gourd', squash: 'gourd', melon: 'gourd',
  spinach: 'goosefoot', beet: 'goosefoot', chard: 'goosefoot',
}

function cropFamily(crop: string): string {
  const key = crop.trim().toLowerCase()
  return FAMILIES[key] ?? 'other'
}

export function CropRotationPlannerTool() {
  const [settings, set] = useToolSettings('crop-rotation-planner', DEFAULTS)
  const [crops, setCrops] = useState<string[]>(['tomato', 'bean', 'carrot'])
  const [matrix, setMatrix] = useState<string[][]>([])

  const cleanedCrops = useMemo(() => {
    const seen = new Set<string>()
    return crops.map((c) => c.trim()).filter((c) => c && !seen.has(c.toLowerCase()) && seen.add(c.toLowerCase()))
  }, [crops])

  const familyCount = useMemo(() => {
    const fams = new Set(cleanedCrops.map(cropFamily))
    return fams.size
  }, [cleanedCrops])

  const generate = useCallback(() => {
    const validCrops = cleanedCrops
    if (validCrops.length === 0) {
      toast.error('Add at least one crop.')
      return
    }
    if (settings.fields < 1 || settings.years < 1) {
      toast.error('Fields and years must be at least 1.')
      return
    }
    if (familyCount < settings.fields) {
      toast.warning(`Only ${familyCount} plant families for ${settings.fields} fields — some repeats are unavoidable.`)
    }

    const families: string[] = []
    const familyCrops: Record<string, string[]> = {}
    for (const crop of validCrops) {
      const f = cropFamily(crop)
      if (!families.includes(f)) families.push(f)
      if (!familyCrops[f]) familyCrops[f] = []
      familyCrops[f].push(crop)
    }

    const rows: string[][] = []
    for (let y = 0; y < settings.years; y++) {
      const row: string[] = []
      for (let f = 0; f < settings.fields; f++) {
        const idx = (f + y) % families.length
        const fam = families[idx]
        const options = familyCrops[fam]
        row.push(options[(y + f) % options.length])
      }
      rows.push(row)
    }
    setMatrix(rows)
  }, [cleanedCrops, familyCount, settings.fields, settings.years])

  const csv = useMemo(() => {
    if (matrix.length === 0) return ''
    const header = ['Year', ...Array.from({ length: settings.fields }, (_, i) => `Field ${i + 1}`)].join(',')
    const lines = matrix.map((row, i) => [`Year ${i + 1}`, ...row].join(','))
    return [header, ...lines].join('\n')
  }, [matrix, settings.fields])

  const downloadCsv = useCallback(() => {
    if (!csv) {
      toast.error('Generate a plan first.')
      return
    }
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, 'crop-rotation-plan.csv')
  }, [csv])

  const updateCrop = useCallback((i: number, value: string) => {
    setCrops((prev) => {
      const next = [...prev]
      next[i] = value
      return next
    })
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your fields and crops never leave this device — everything is computed in your browser." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fields">Number of fields</Label>
          <Input
            id="fields"
            type="number"
            min={1}
            max={12}
            value={settings.fields}
            onChange={(e) => set({ fields: Math.max(1, parseInt(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="years">Years to plan</Label>
          <Input
            id="years"
            type="number"
            min={1}
            max={10}
            value={settings.years}
            onChange={(e) => set({ years: Math.max(1, parseInt(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: settings.fields }, (_, i) => (
          <div key={i} className="space-y-2">
            <Label htmlFor={`crop-${i}`}>Field {i + 1} — current crop</Label>
            <Input
              id={`crop-${i}`}
              value={crops[i] ?? ''}
              onChange={(e) => updateCrop(i, e.target.value)}
              placeholder="e.g. tomato"
              className="min-h-11"
            />
          </div>
        ))}
      </div>

      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">
        Generate rotation plan
      </Button>

      {matrix.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Year</TableHead>
                  {Array.from({ length: settings.fields }, (_, i) => (
                    <TableHead key={i}>Field {i + 1}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {matrix.map((row, y) => (
                  <TableRow key={y}>
                    <TableCell className="font-medium">Year {y + 1}</TableCell>
                    {row.map((crop, f) => (
                      <TableCell key={f}>{crop}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(csv)}>
              Copy CSV
            </Button>
            <Button variant="outline" className="min-h-11" onClick={downloadCsv}>
              Download CSV
            </Button>
          </div>
        </div>
      )}

      <TwoStepClear
        question="Clear all crops and the generated plan?"
        onErase={() => { setCrops(Array(settings.fields).fill('')); setMatrix([]) }}
      />
    </div>
  )
}