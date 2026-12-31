'use client'

// Furniture Fit Checker — checks furniture against doorway, hallway, stair, and
// landing constraints using a 2D turning profile of the bounding rectangle.
// Runs entirely locally; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  fw: 80, fd: 35, fh: 40,
  dw: 30, dd: 82, dh: 80,
  hw: 36, sw: 36, sh: 80, lh: 0,
  legs: false, tilt: false, disassemble: false,
  unit: 'in'
}

const dims = [
  ['fw', 'Furniture Width'], ['fd', 'Furniture Depth'], ['fh', 'Furniture Height'],
  ['dw', 'Doorway Width'], ['dd', 'Doorway Depth'], ['dh', 'Doorway Height'],
  ['hw', 'Hallway Width'], ['sw', 'Stair Width'], ['sh', 'Stair Ceiling Height'],
  ['lh', 'Landing Height']
] as const

function parseNum(v: string): number {
  const n = parseFloat(v)
  return isNaN(n) ? 0 : n
}

interface ConstraintResult {
  label: string
  pass: boolean
  margin: number
  note: string
}

export function FurnitureFitCheckerTool() {
  const [settings, set] = useToolSettings('furniture-fit-checker', DEFAULTS)
  const [form, setForm] = useState<Record<string, string>>(
    Object.fromEntries(dims.map(([k]) => [k, String(settings[k as keyof typeof settings])]))
  )

  const setField = useCallback((k: string, v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
  }, [])

  const values = useMemo(() => {
    const out: Record<string, number> = {}
    for (const [k] of dims) out[k] = parseNum(form[k] || '')
    return out
  }, [form])

  const [result, setResult] = useState<{ allPass: boolean; constraints: ConstraintResult[]; notes: string } | null>(null)

  const evaluate = useCallback(() => {
    const fw = values.fw, fd = values.fd, fh = values.fh
    if (fw <= 0 || fd <= 0 || fh <= 0) {
      toast.error('Enter positive furniture dimensions first.')
      return
    }
    const diag = Math.sqrt(fw * fw + fd * fd)
    const baseW = settings.legs ? Math.max(0, fw - 4) : fw
    const baseD = settings.legs ? Math.max(0, fd - 4) : fd
    const baseH = settings.legs ? Math.max(0, fh - 6) : fh
    const effW = settings.disassemble ? Math.max(baseW, baseD) * 0.6 : Math.max(baseW, baseD)
    const effD = settings.disassemble ? Math.max(baseW, baseD) * 0.6 : Math.min(baseW, baseD)
    const effH = settings.disassemble ? baseH * 0.7 : baseH
    const effDiag = Math.sqrt(effW * effW + effD * effD)

    const results: ConstraintResult[] = []

    const checkDoor = (): ConstraintResult | null => {
      const dw = values.dw, dd = values.dd, dh = values.dh
      if (dw <= 0 || dd <= 0 || dh <= 0) return null
      const fitsW = effW <= dw
      const fitsD = effD <= dd
      const fitsH = effH <= dh
      let pass = fitsW && fitsD && fitsH
      let note = 'Fits upright.'
      if (!pass && settings.tilt) {
        const tiltNeeded = Math.acos(Math.min(1, dw / effDiag)) * 180 / Math.PI
        const tiltedH = effW * Math.sin(tiltNeeded * Math.PI / 180) + effH * Math.cos(tiltNeeded * Math.PI / 180)
        if (tiltedH <= dh && effD <= dd) {
          pass = true
          note = `Tilt ${tiltNeeded.toFixed(1)}° to fit.`
        } else {
          note = 'Even tilted, it will not clear.'
        }
      } else if (!pass) {
        note = 'Does not fit upright.'
      }
      const margin = Math.min(dw - effW, dd - effD, dh - effH)
      return { label: 'Doorway', pass, margin, note }
    }

    const checkHall = (): ConstraintResult | null => {
      if (values.hw <= 0) return null
      const pass = effW <= values.hw || effD <= values.hw
      return { label: 'Hallway', pass, margin: values.hw - Math.min(effW, effD), note: pass ? 'Fits through hall.' : 'Too wide for hall.' }
    }

    const checkStair = (): ConstraintResult | null => {
      if (values.sw <= 0 || values.sh <= 0) return null
      const pass = effW <= values.sw && effH <= values.sh
      let note = pass ? 'Fits stairs upright.' : 'Does not fit stairs upright.'
      if (!pass && settings.tilt) {
        const tiltNeeded = Math.acos(Math.min(1, values.sw / effDiag)) * 180 / Math.PI
        const tiltedH = effW * Math.sin(tiltNeeded * Math.PI / 180) + effH * Math.cos(tiltNeeded * Math.PI / 180)
        if (tiltedH <= values.sh) {
          note = `Tilt ${tiltNeeded.toFixed(1)}° for stairs.`
          return { label: 'Stairs', pass: true, margin: values.sh - tiltedH, note }
        }
      }
      return { label: 'Stairs', pass, margin: Math.min(values.sw - effW, values.sh - effH), note }
    }

    const checkLanding = (): ConstraintResult | null => {
      if (values.lh <= 0) return null
      const pass = effH <= values.lh
      return { label: 'Landing', pass, margin: values.lh - effH, note: pass ? 'Clears landing height.' : 'Too tall for landing.' }
    }

    const doorResult = checkDoor()
    if (doorResult) results.push(doorResult)
    const hallResult = checkHall()
    if (hallResult) results.push(hallResult)
    const stairResult = checkStair()
    if (stairResult) results.push(stairResult)
    const landingResult = checkLanding()
    if (landingResult) results.push(landingResult)

    if (results.length === 0) {
      toast.error('Add at least a doorway or stair dimension to check.')
      return
    }

    const allPass = results.every((r) => r.pass)
    const notes = `Furniture: ${fw}×${fd}×${fh} ${settings.unit} (diagonal ${diag.toFixed(1)} ${settings.unit}).\n${results.map((r) => `${r.label}: ${r.pass ? 'PASS' : 'FAIL'} — ${r.note} (${r.margin.toFixed(1)} ${settings.unit} clearance)`).join('\n')}\n${allPass ? 'All constraints pass.' : 'Some constraints fail — consider tilting or disassembly.'}`

    setResult({ allPass, constraints: results, notes })
  }, [values, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All measurements are processed locally in this tab — nothing is uploaded." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {dims.map(([k, label]) => (
          <div key={k} className="space-y-1.5">
            <Label htmlFor={k} className="text-xs">{label}</Label>
            <Input
              id={k}
              type="number"
              min="0"
              step="0.1"
              value={form[k]}
              onChange={(e) => setField(k, e.target.value)}
              className="min-h-11"
              placeholder="0"
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Checkbox id="legs" checked={settings.legs} onCheckedChange={(v) => set({ legs: !!v })} />
          <Label htmlFor="legs" className="text-sm">Requires removal of legs</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="tilt" checked={settings.tilt} onCheckedChange={(v) => set({ tilt: !!v })} />
          <Label htmlFor="tilt" className="text-sm">Can tilt</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="disassemble" checked={settings.disassemble} onCheckedChange={(v) => set({ disassemble: !!v })} />
          <Label htmlFor="disassemble" className="text-sm">Can disassemble</Label>
        </div>
        <div className="w-28">
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit" className="min-h-11">
              <span>{settings.unit}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="in">Inches</SelectItem>
              <SelectItem value="cm">cm</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={evaluate} className="min-h-11">Check fit</Button>
        <TwoStepClear
          question="Clear all inputs?"
          onErase={() => { setForm(Object.fromEntries(dims.map(([k]) => [k, '']))); setResult(null) }}
        />
      </div>
      {result && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center gap-2">
              <Badge variant={result.allPass ? 'default' : 'destructive'}>
                {result.allPass ? 'All constraints pass' : 'Some constraints fail'}
              </Badge>
            </div>
            <Separator />
            <div className="space-y-2">
              {result.constraints.map((c) => (
                <div key={c.label} className="flex items-start gap-2 text-sm">
                  <span className={cn('font-medium', c.pass ? 'text-green-600' : 'text-red-600')}>
                    {c.label}: {c.pass ? 'PASS' : 'FAIL'}
                  </span>
                  <span className="text-muted-foreground">{c.note}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{c.margin.toFixed(1)} {settings.unit} clearance</span>
                </div>
              ))}
            </div>
            <Separator />
            <div className="flex items-center gap-2">
              <code className="flex-1 whitespace-pre-wrap break-all rounded-md border bg-background p-3 text-xs">{result.notes}</code>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.notes)}>Copy notes</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
