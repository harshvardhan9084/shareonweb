'use client'

// Fabric Yardage Estimator — calculates fabric needed for a sewing project from
// project type, size, width, layout, and nap/directional allowance. All math
// happens locally in this tab; nothing is sent to a server.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  project: 'skirt',
  size: 'M',
  width: '45',
  layout: 'single',
  nap: '0',
  customLength: '',
  customWidth: ''
}

const PROJECTS: Record<string, { label: string; sizes: Record<string, { length: number; width: number }> }> = {
  skirt: { label: 'Skirt', sizes: { S: { length: 24, width: 24 }, M: { length: 26, width: 26 }, L: { length: 28, width: 28 } } },
  dress: { label: 'Dress', sizes: { S: { length: 48, width: 20 }, M: { length: 52, width: 22 }, L: { length: 56, width: 24 } } },
  shirt: { label: 'Shirt / Blouse', sizes: { S: { length: 28, width: 22 }, M: { length: 30, width: 24 }, L: { length: 32, width: 26 } } },
  pants: { label: 'Pants', sizes: { S: { length: 40, width: 24 }, M: { length: 42, width: 26 }, L: { length: 44, width: 28 } } },
  curtains: { label: 'Curtains', sizes: { S: { length: 84, width: 48 }, M: { length: 90, width: 54 }, L: { length: 96, width: 60 } } }
}

const WIDTHS = ['36', '45', '54', '60', '72']

function toYards(inches: number): number {
  return Math.ceil(inches / 36 * 100) / 100
}

function toMeters(yards: number): number {
  return Math.round(yards * 0.9144 * 100) / 100
}

export function FabricYardageEstimatorTool() {
  const [settings, set] = useToolSettings('fabric-yardage-estimator', DEFAULTS)
  const [result, setResult] = useState<{ yards: number; meters: number; widthNote: string } | null>(null)

  const project = PROJECTS[settings.project]
  const sizeData = project.sizes[settings.size]

  const lengthIn = settings.customLength ? Number(settings.customLength) : sizeData.length
  const widthIn = settings.customWidth ? Number(settings.customWidth) : sizeData.width

  const fabricWidth = Number(settings.width)
  const napPct = Number(settings.nap)
  const layers = settings.layout === 'double' ? 2 : 1

  const run = useCallback(() => {
    if (!lengthIn || !widthIn || !fabricWidth || lengthIn <= 0 || widthIn <= 0 || fabricWidth <= 0) {
      toast.error('Enter a valid length and width.')
      return
    }
    if (napPct < 0 || napPct > 50) {
      toast.error('Nap allowance must be between 0 and 50%.')
      return
    }
    // Total fabric area in square inches, doubled for double-layer layout.
    const area = lengthIn * widthIn * layers
    // Fabric length needed at given width (in inches).
    let fabricLengthIn = area / fabricWidth
    // Add nap / directional print extra %.
    fabricLengthIn *= 1 + napPct / 100
    // Round up to nearest 1/8 yard for practicality.
    const yards = Math.ceil(fabricLengthIn / 36 * 8) / 8
    const meters = toMeters(yards)
    const widthNote = `At ${fabricWidth}" wide, you need ${yards} yd. At 60" wide, you'd need ${toYards(area / 60 * (1 + napPct / 100))} yd.`
    setResult({ yards, meters, widthNote })
  }, [lengthIn, widthIn, fabricWidth, napPct, layers])

  const exportCard = useCallback(() => {
    if (!result) return
    const text = `Fabric Yardage Estimate\nProject: ${project.label}\nSize: ${settings.size}\nFabric width: ${fabricWidth}"\nLayout: ${settings.layout} layer\nNap allowance: ${napPct}%\nEstimated fabric: ${result.yards} yd (${result.meters} m)\n${result.widthNote}\nGenerated on ${new Date().toLocaleDateString()}`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('fabric-yardage-estimate.txt', 'fabric-yardage-estimate.txt'))
  }, [result, project.label, settings.size, fabricWidth, settings.layout, napPct])

  const files = useMemo(() => {
    if (!result) return []
    const text = `Fabric Yardage Estimate\nProject: ${project.label}\nSize: ${settings.size}\nFabric width: ${fabricWidth}"\nLayout: ${settings.layout} layer\nNap allowance: ${napPct}%\nEstimated fabric: ${result.yards} yd (${result.meters} m)\n${result.widthNote}\nGenerated on ${new Date().toLocaleDateString()}`
    return [{ name: 'fabric-yardage-estimate.txt', blob: new Blob([text], { type: 'text/plain' }) }]
  }, [result, project.label, settings.size, fabricWidth, settings.layout, napPct])

  const clear = useCallback(() => {
    set({ customLength: '', customWidth: '', nap: '0' })
    setResult(null)
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Project type</Label>
          <Select value={settings.project} onValueChange={(v) => set({ project: v })}>
            <SelectTrigger id="project" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(PROJECTS).map(([key, p]) => (
                <SelectItem key={key} value={key}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Size</Label>
          <Select value={settings.size} onValueChange={(v) => set({ size: v })}>
            <SelectTrigger id="size" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.keys(project.sizes).map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />
      <p className="text-sm text-muted-foreground">Custom measurements (optional — leave blank to use standard size)</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="customLength">Length (in)</Label>
          <Input id="customLength" type="number" min="1" value={settings.customLength} onChange={(e) => set({ customLength: e.target.value })} className="min-h-11" placeholder="e.g. 60" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="customWidth">Width (in)</Label>
          <Input id="customWidth" type="number" min="1" value={settings.customWidth} onChange={(e) => set({ customWidth: e.target.value })} className="min-h-11" placeholder="e.g. 45" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Fabric width</Label>
          <Select value={settings.width} onValueChange={(v) => set({ width: v })}>
            <SelectTrigger id="fabric-width" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {WIDTHS.map((w) => (
                <SelectItem key={w} value={w}>{w}"</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="nap">Nap / directional print extra %</Label>
          <Input id="nap" type="number" min="0" max="50" value={settings.nap} onChange={(e) => set({ nap: e.target.value })} className="min-h-11" placeholder="0" />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-md border p-3">
        <div>
          <Label>Double layer layout</Label>
          <p className="text-sm text-muted-foreground">Fabric folded — pieces cut in pairs</p>
        </div>
        <Switch checked={settings.layout === 'double'} onCheckedChange={(c) => set({ layout: c ? 'double' : 'single' })} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Calculate yardage</Button>
        <TwoStepClear onErase={clear} question="Clear all inputs and results?" />
      </div>

      {result && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center gap-3">
            <Badge className="text-base">{result.yards} yd</Badge>
            <Badge variant="outline" className="text-base">{result.meters} m</Badge>
            <Button variant="outline" size="sm" className="min-h-11 ml-auto" onClick={() => copyWithFeedback(`${result.yards} yd (${result.meters} m)`)}>
              Copy
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">{result.widthNote}</p>
          <DownloadAllButton files={files} archiveName="fabric-yardage.zip" />
          <Button variant="ghost" size="sm" className="min-h-11" onClick={exportCard}>
            Export project card
          </Button>
        </div>
      )}
    </div>
  )
}