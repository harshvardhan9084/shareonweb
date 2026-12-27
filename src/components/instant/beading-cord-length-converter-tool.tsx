'use client'

// BeadingCordLengthConverterTool — calculates total cord length for a beading
// project given bead count per inch, project length, clasp allowance, and cord
// type (each type has a knot waste multiplier). Also offers a reuse mode that
// solves for how many projects one spool length can produce. All math runs in
// this tab with plain browser APIs — no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  cordType: 'elastic',
  unit: 'in',
  clasp: 0.5,
  reuse: false,
}

const CORD_WASTE: Record<string, number> = {
  elastic: 0.1,
  nylon: 0.08,
  silk: 0.06,
  wire: 0.05,
}

const CORD_LABELS: Record<string, string> = {
  elastic: 'Elastic',
  nylon: 'Nylon',
  silk: 'Silk',
  wire: 'Wire',
}

export function BeadingCordLengthConverterTool() {
  const [beadsPerInch, setBeadsPerInch] = useState('8')
  const [projectLength, setProjectLength] = useState('7')
  const [spoolLength, setSpoolLength] = useState('100')
  const [result, setResult] = useState<number | null>(null)
  const [projects, setProjects] = useState<number | null>(null)
  const [settings, set] = useToolSettings('beading-cord-length-converter', DEFAULTS)

  const run = useCallback(() => {
    const bpi = parseFloat(beadsPerInch)
    const pl = parseFloat(projectLength)
    const clasp = parseFloat(String(settings.clasp))
    if (!isFinite(bpi) || bpi <= 0 || !isFinite(pl) || pl <= 0 || !isFinite(clasp) || clasp < 0) {
      toast.error('Enter a positive bead count, project length, and a valid clasp allowance.')
      setResult(null)
      setProjects(null)
      return
    }
    const lengthIn = settings.unit === 'cm' ? pl / 2.54 : pl
    const beadSpan = (bpi - 1) * (1 / bpi) * lengthIn
    const waste = beadSpan * CORD_WASTE[settings.cordType]
    const total = beadSpan + waste + clasp
    setResult(parseFloat(total.toFixed(2)))
    if (settings.reuse) {
      const spool = parseFloat(spoolLength)
      if (!isFinite(spool) || spool <= 0) {
        toast.error('Enter a positive spool length for reuse mode.')
        setProjects(null)
        return
      }
      const spoolIn = settings.unit === 'cm' ? spool / 2.54 : spool
      setProjects(Math.floor(spoolIn / total))
    } else {
      setProjects(null)
    }
  }, [beadsPerInch, projectLength, spoolLength, settings])

  const download = useCallback(() => {
    if (result === null) return
    const unit = settings.unit
    const lines = [
      'Beading Cord Length Result',
      '---',
      `Beads per inch: ${beadsPerInch}`,
      `Project length: ${projectLength} ${unit}`,
      `Clasp allowance: ${settings.clasp} ${unit}`,
      `Cord type: ${CORD_LABELS[settings.cordType]}`,
      `Total cord length: ${result} ${unit}`,
    ]
    if (projects !== null) {
      lines.push(`Projects from spool (${spoolLength} ${unit}): ${projects}`)
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'beading-cord-length.txt')
  }, [result, projects, beadsPerInch, projectLength, spoolLength, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Your measurements never leave this device." />
      <div className="space-y-2">
        <Label htmlFor="beads-per-inch">Beads per inch</Label>
        <Input
          id="beads-per-inch"
          type="number"
          min="1"
          step="0.1"
          value={beadsPerInch}
          onChange={(e) => setBeadsPerInch(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="project-length">Project length</Label>
        <Input
          id="project-length"
          type="number"
          min="0.1"
          step="0.1"
          value={projectLength}
          onChange={(e) => setProjectLength(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="unit-select">Unit</Label>
        <Select
          value={settings.unit}
          onValueChange={(v: string) => set({ unit: v })}
        >
          <SelectTrigger id="unit-select" className="min-h-11 w-full">
            <span>{settings.unit === 'in' ? 'Inches' : 'Centimeters'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="in">Inches</SelectItem>
            <SelectItem value="cm">Centimeters</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="clasp">Clasp allowance</Label>
        <Input
          id="clasp"
          type="number"
          min="0"
          step="0.1"
          value={settings.clasp}
          onChange={(e) => set({ clasp: parseFloat(e.target.value) || 0 })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="cord-type">Cord type</Label>
        <Select
          value={settings.cordType}
          onValueChange={(v: string) => set({ cordType: v })}
        >
          <SelectTrigger id="cord-type" className="min-h-11 w-full">
            <span>{CORD_LABELS[settings.cordType]}</span>
          </SelectTrigger>
          <SelectContent>
            {Object.keys(CORD_LABELS).map((key) => (
              <SelectItem key={key} value={key}>{CORD_LABELS[key]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center justify-between gap-4 rounded-md border p-3">
        <div className="space-y-1">
          <Label htmlFor="reuse-switch">Reuse mode</Label>
          <p className="text-sm text-muted-foreground">Solve for projects per spool</p>
        </div>
        <Switch
          id="reuse-switch"
          checked={settings.reuse}
          onCheckedChange={(checked: boolean) => set({ reuse: checked })}
        />
      </div>
      {settings.reuse && (
        <div className="space-y-2">
          <Label htmlFor="spool-length">Spool length</Label>
          <Input
            id="spool-length"
            type="number"
            min="0.1"
            step="0.1"
            value={spoolLength}
            onChange={(e) => setSpoolLength(e.target.value)}
            className="min-h-11"
          />
        </div>
      )}
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
      {result !== null && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Total cord length</p>
              <p className="text-2xl font-semibold">{result} {settings.unit}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`${result} ${settings.unit}`)}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                Download
              </Button>
            </div>
          </div>
          {projects !== null && (
            <div className="border-t pt-3">
              <p className="text-sm text-muted-foreground">Projects from spool ({spoolLength} {settings.unit})</p>
              <p className="text-xl font-medium">{projects} projects</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}