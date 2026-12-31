'use client'

// Seam Allowance Calc — compute cut vs. finished dimensions with asymmetric
// seam allowances. All math happens in this tab; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  unit: 'cm',
  fromCut: true,
  width: '',
  length: '',
  allowanceSide: '',
  allowanceHem: '',
  seams: '4',
}

const parseNum = (s: string): number | null => {
  if (!s.trim()) return null
  const n = Number(s)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function SeamAllowanceCalcTool() {
  const [settings, set] = useToolSettings('seam-allowance-calc', DEFAULTS)
  const [result, setResult] = useState<{ fn: string; cutW: string; cutL: string; finW: string; finL: string } | null>(null)

  const compute = useCallback(() => {
    const w = parseNum(settings.width)
    const l = parseNum(settings.length)
    const aSide = parseNum(settings.allowanceSide)
    const aHem = parseNum(settings.allowanceHem)
    const seams = parseNum(settings.seams)
    if (w === null || l === null || aSide === null || aHem === null || seams === null) {
      toast.error('Fill in all fields with positive numbers.')
      return
    }
    const sideSeams = Math.max(2, seams)
    const seamFactor = sideSeams / 2
    if (settings.fromCut) {
      const fnW = w - aSide * seamFactor * 2
      const fnL = l - aHem * seamFactor * 2
      if (fnW <= 0 || fnL <= 0) {
        toast.error('Allowances exceed cut dimensions.')
        return
      }
      setResult({ fn: 'Finished', cutW: w.toFixed(2), cutL: l.toFixed(2), finW: fnW.toFixed(2), finL: fnL.toFixed(2) })
    } else {
      const cW = w + aSide * seamFactor * 2
      const cL = l + aHem * seamFactor * 2
      setResult({ fn: 'Cut', cutW: cW.toFixed(2), cutL: cL.toFixed(2), finW: w.toFixed(2), finL: l.toFixed(2) })
    }
  }, [settings])

  const downloadTable = useCallback(() => {
    if (!result) return
    const u = settings.unit
    const rows = [
      ['Dimension', 'Cut', 'Finished'],
      ['Width', `${result.cutW} ${u}`, `${result.finW} ${u}`],
      ['Length', `${result.cutL} ${u}`, `${result.finL} ${u}`],
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'seam-allowance.csv')
  }, [result, settings.unit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab — nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="unit">Unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
          <SelectTrigger id="unit" className="min-h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="cm">cm</SelectItem>
            <SelectItem value="in">in</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="fromCut">Calculate</Label>
        <Select value={settings.fromCut ? 'cut' : 'finished'} onValueChange={(v) => set({ fromCut: v === 'cut' })}>
          <SelectTrigger id="fromCut" className="min-h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="cut">Cut size → finished</SelectItem>
            <SelectItem value="finished">Finished size → cut</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="width">{settings.fromCut ? 'Cut width' : 'Finished width'}</Label>
          <Input id="width" type="number" min="0" step="0.1" placeholder="e.g. 100" value={settings.width} onChange={(e) => set({ width: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="length">{settings.fromCut ? 'Cut length' : 'Finished length'}</Label>
          <Input id="length" type="number" min="0" step="0.1" placeholder="e.g. 80" value={settings.length} onChange={(e) => set({ length: e.target.value })} className="min-h-11" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="allowanceSide">Side allowance</Label>
          <Input id="allowanceSide" type="number" min="0" step="0.1" placeholder="e.g. 1.5" value={settings.allowanceSide} onChange={(e) => set({ allowanceSide: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="allowanceHem">Hem allowance</Label>
          <Input id="allowanceHem" type="number" min="0" step="0.1" placeholder="e.g. 3" value={settings.allowanceHem} onChange={(e) => set({ allowanceHem: e.target.value })} className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="seams">Number of seams (sides)</Label>
        <Input id="seams" type="number" min="2" step="1" placeholder="4" value={settings.seams} onChange={(e) => set({ seams: e.target.value })} className="min-h-11" />
      </div>
      <Button onClick={compute} className="min-h-11 w-full sm:w-auto">Calculate</Button>
      {result && (
        <div className="space-y-3 rounded-md border p-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-muted-foreground">Width ({result.fn}):</span> <strong>{result.cutW} {settings.unit}</strong></div>
            <div><span className="text-muted-foreground">Length ({result.fn}):</span> <strong>{result.cutL} {settings.unit}</strong></div>
            <div><span className="text-muted-foreground">Width (other):</span> {result.finW} {settings.unit}</div>
            <div><span className="text-muted-foreground">Length (other):</span> {result.finL} {settings.unit}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`${result.fn} width: ${result.cutW} ${settings.unit}, length: ${result.cutL} ${settings.unit}`)}>Copy</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadTable}>Download CSV</Button>
          </div>
        </div>
      )}
    </div>
  )
}
