'use client'

// Oil Viscosity Guide — recommends SAE viscosity grades based on ambient
// temperature range and engine type. All logic runs on-device with plain TS.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { engineType: 'gasoline', engineEra: 'modern' }

type GradeRow = { grade: string; minC: number; maxC: number }

const GRADE_TABLE: GradeRow[] = [
  { grade: '0W-20', minC: -35, maxC: 10 },
  { grade: '0W-30', minC: -35, maxC: 20 },
  { grade: '0W-40', minC: -35, maxC: 30 },
  { grade: '5W-20', minC: -30, maxC: 10 },
  { grade: '5W-30', minC: -30, maxC: 30 },
  { grade: '5W-40', minC: -30, maxC: 40 },
  { grade: '10W-30', minC: -18, maxC: 30 },
  { grade: '10W-40', minC: -18, maxC: 40 },
  { grade: '15W-40', minC: -10, maxC: 45 },
  { grade: '20W-50', minC: -5, maxC: 50 },
]

export function CarOilViscosityGuideTool() {
  const [summerC, setSummerC] = useState('32')
  const [winterC, setWinterC] = useState('-5')
  const [settings, set] = useToolSettings('car-oil-viscosity-guide', DEFAULTS)

  const pickGrade = useCallback((tempC: number, era: string) => {
    const pool = era === 'classic' ? GRADE_TABLE.filter(r => r.grade.includes('W-40') || r.grade.includes('W-50')) : GRADE_TABLE
    const candidates = pool.filter(r => tempC >= r.minC && tempC <= r.maxC)
    if (candidates.length > 0) return candidates[candidates.length - 1].grade
    if (tempC < -35) return '0W-20'
    return '20W-50'
  }, [])

  const result = useMemo(() => {
    const s = parseFloat(summerC)
    const w = parseFloat(winterC)
    if (Number.isNaN(s) || Number.isNaN(w)) return null
    const summer = pickGrade(s, settings.engineEra)
    const winter = pickGrade(w, settings.engineEra)
    const highMileage = settings.engineEra === 'classic' ? 'High-mileage: consider a high-mileage formula (e.g., 10W-40 or 20W-50) if your engine has over 75,000 miles.' : 'High-mileage: if your engine has over 75,000 miles, a high-mileage formula (e.g., 5W-30 or 10W-40) can help reduce leaks.'
    return { summer, winter, highMileage }
  }, [summerC, winterC, settings.engineEra, pickGrade])

  const run = useCallback(() => {
    if (!result) {
      toast.error('Enter valid temperatures.')
      return
    }
    toast.success('Recommendations ready.')
  }, [result])

  const copyGrades = useCallback(() => {
    if (!result) return
    const text = `Summer: ${result.summer}\nWinter: ${result.winter}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your temperatures and engine details never leave this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="summer-temp">Summer high temperature (°C)</Label>
          <Input id="summer-temp" type="number" value={summerC} onChange={(e) => setSummerC(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="winter-temp">Winter low temperature (°C)</Label>
          <Input id="winter-temp" type="number" value={winterC} onChange={(e) => setWinterC(e.target.value)} className="min-h-11" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="engine-type">Engine type</Label>
          <Select value={settings.engineType} onValueChange={(v) => set({ engineType: v })}>
            <SelectTrigger id="engine-type" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="gasoline">Gasoline</SelectItem>
              <SelectItem value="diesel">Diesel</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="engine-era">Engine era</Label>
          <Select value={settings.engineEra} onValueChange={(v) => set({ engineEra: v })}>
            <SelectTrigger id="engine-era" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="modern">Modern</SelectItem>
              <SelectItem value="classic">Classic</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Get recommendations</Button>

      {result && (
        <div className="space-y-4">
          <div className="rounded-lg border p-4 space-y-3">
            <h2 className="text-lg font-semibold">Recommended SAE grades</h2>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Summer</span>
              <code className="rounded border bg-background px-3 py-1 text-sm font-mono">{result.summer}</code>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Winter</span>
              <code className="rounded border bg-background px-3 py-1 text-sm font-mono">{result.winter}</code>
            </div>
            <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={copyGrades}>Copy grades</Button>
          </div>

          <div className="rounded-lg border p-4">
            <h3 className="text-sm font-medium mb-2">Temperature-viscosity chart</h3>
            <div className="space-y-1">
              {GRADE_TABLE.map((row) => (
                <div key={row.grade} className="flex items-center gap-2 text-sm">
                  <span className="w-16 font-mono shrink-0">{row.grade}</span>
                  <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, (row.maxC - row.minC) / 90 * 100))}%`, marginLeft: `${Math.max(0, (row.minC + 35) / 90 * 100)}%` }} />
                  </div>
                  <span className="text-xs text-muted-foreground w-16 text-right">{row.minC}°–{row.maxC}°C</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border p-4 bg-muted/50">
            <h3 className="text-sm font-medium mb-1">High-mileage note</h3>
            <p className="text-sm text-muted-foreground">{result.highMileage}</p>
          </div>
        </div>
      )}
    </div>
  )
}
