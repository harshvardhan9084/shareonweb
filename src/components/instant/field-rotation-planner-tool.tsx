'use client'

// Field Rotation Planner — validates crop rotations against a soil/bacterial
// restriction matrix and optionally generates a multi-year schedule.
// All logic runs in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { years: 3, autoSchedule: true }

const CROP_OPTIONS = ['Corn', 'Soybean', 'Wheat', 'Alfalfa', 'Cotton', 'Potato', 'Tomato', 'Cabbage', 'Pepper', 'Oats', 'Barley', 'Canola', 'Sorghum', 'Sunflower', 'Other']

interface Field {
  id: number
  name: string
  acres: string
  current: string
  next: string
}

interface Restriction {
  id: number
  cropA: string
  cropB: string
  reason: string
}

function FieldRow({ field, onUpdate, onRemove }: { field: Field; onUpdate: (f: Field) => void; onRemove: () => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_90px_130px_130px_40px]">
      <Input
        value={field.name}
        onChange={(e) => onUpdate({ ...field, name: e.target.value })}
        placeholder="Field name"
        aria-label="Field name"
        className="min-h-11"
      />
      <Input
        value={field.acres}
        onChange={(e) => onUpdate({ ...field, acres: e.target.value })}
        placeholder="Acres"
        inputMode="numeric"
        aria-label="Acreage"
        className="min-h-11"
      />
      <Select value={field.current} onValueChange={(v) => onUpdate({ ...field, current: v })}>
        <SelectTrigger className="min-h-11" aria-label="Current crop">
          <SelectValue placeholder="Current crop" />
        </SelectTrigger>
        <SelectContent>
          {CROP_OPTIONS.map((c) => (
            <SelectItem key={c} value={c}>{c}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={field.next} onValueChange={(v) => onUpdate({ ...field, next: v })}>
        <SelectTrigger className="min-h-11" aria-label="Planned next crop">
          <SelectValue placeholder="Next crop" />
        </SelectTrigger>
        <SelectContent>
          {CROP_OPTIONS.map((c) => (
            <SelectItem key={c} value={c}>{c}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button variant="ghost" size="sm" className="min-h-11" onClick={onRemove} aria-label={`Remove ${field.name || 'field'}`}>
        ✕
      </Button>
    </div>
  )
}

function RestrictionRow({ r, onUpdate, onRemove }: { r: Restriction; onUpdate: (r: Restriction) => void; onRemove: () => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[130px_130px_1fr_40px]">
      <Select value={r.cropA} onValueChange={(v) => onUpdate({ ...r, cropA: v })}>
        <SelectTrigger className="min-h-11" aria-label="Crop A">
          <SelectValue placeholder="Crop A" />
        </SelectTrigger>
        <SelectContent>
          {CROP_OPTIONS.map((c) => (
            <SelectItem key={c} value={c}>{c}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={r.cropB} onValueChange={(v) => onUpdate({ ...r, cropB: v })}>
        <SelectTrigger className="min-h-11" aria-label="Crop B">
          <SelectValue placeholder="Crop B" />
        </SelectTrigger>
        <SelectContent>
          {CROP_OPTIONS.map((c) => (
            <SelectItem key={c} value={c}>{c}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        value={r.reason}
        onChange={(e) => onUpdate({ ...r, reason: e.target.value })}
        placeholder="Reason (optional)"
        aria-label="Restriction reason"
        className="min-h-11"
      />
      <Button variant="ghost" size="sm" className="min-h-11" onClick={onRemove} aria-label="Remove restriction">
        ✕
      </Button>
    </div>
  )
}

export function FieldRotationPlannerTool() {
  const [fields, setFields] = useState<Field[]>([{ id: 1, name: '', acres: '', current: '', next: '' }])
  const [restrictions, setRestrictions] = useState<Restriction[]>([])
  const [settings, set] = useToolSettings('field-rotation-planner', DEFAULTS)
  const [conflicts, setConflicts] = useState<{ fieldId: number; message: string }[]>([])
  const [schedule, setSchedule] = useState<string[][]>([])

  const restrictionMap = useMemo(() => {
    const map = new Map<string, string>()
    restrictions.forEach((r) => {
      if (r.cropA && r.cropB) {
        map.set([r.cropA, r.cropB].sort().join('|'), r.reason || 'Restricted')
      }
    })
    return map
  }, [restrictions])

  const isRestricted = useCallback(
    (a: string, b: string) => {
      if (!a || !b || a === b) return false
      return restrictionMap.get([a, b].sort().join('|')) || null
    },
    [restrictionMap]
  )

  const validate = useCallback(() => {
    const hasFields = fields.some((f) => f.name.trim() && f.current && f.next)
    if (!hasFields) {
      toast.error('Add at least one field with a name, current crop, and next crop.')
      return false
    }
    const newConflicts: { fieldId: number; message: string }[] = []
    fields.forEach((f) => {
      if (!f.name.trim() || !f.current || !f.next) return
      const reason = isRestricted(f.current, f.next)
      if (reason) {
        newConflicts.push({ fieldId: f.id, message: `${f.current} → ${f.next} is restricted: ${reason}` })
      }
    })
    setConflicts(newConflicts)
    return true
  }, [fields, isRestricted])

  const generateSchedule = useCallback(() => {
    const validFields = fields.filter((f) => f.name.trim() && f.current && f.next)
    const years = Math.max(1, Math.min(10, settings.years))
    const rows = validFields.map((f) => {
      const seq = [f.current, f.next]
      for (let y = 2; y < years; y++) {
        const last = seq[seq.length - 1]
        const prev = seq[seq.length - 2]
        const candidates = CROP_OPTIONS.filter(
          (c) => c !== last && !isRestricted(last, c) && (prev ? !isRestricted(prev, c) : true)
        )
        seq.push(candidates[0] || '—')
      }
      return seq.slice(0, years)
    })
    setSchedule(rows)
    if (validFields.length === 0) {
      toast.error('Add fields with crops before generating a schedule.')
    } else {
      toast.success('Schedule generated.')
    }
  }, [fields, isRestricted, settings.years])

  const buildReport = useCallback(() => {
    const lines: string[] = []
    lines.push('Field Rotation Planner — Conflict Report')
    lines.push('='.repeat(40))
    lines.push('')
    if (conflicts.length === 0) {
      lines.push('No conflicts detected.')
    } else {
      conflicts.forEach((c) => lines.push(`• ${c.message}`))
    }
    lines.push('')
    lines.push('Rotation Schedule')
    lines.push('-' .repeat(40))
    if (schedule.length > 0) {
      const years = schedule[0].length
      const header = ['Field', ...Array.from({ length: years }, (_, i) => `Year ${i + 1}`)].join('\t')
      lines.push(header)
      schedule.forEach((row, i) => {
        const f = fields[i]
        lines.push([f?.name || 'Field', ...row].join('\t'))
      })
    } else {
      lines.push('No schedule generated yet.')
    }
    return lines.join('\n')
  }, [conflicts, schedule, fields])

  const downloadReport = useCallback(() => {
    const text = buildReport()
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('field-rotation-report', 'txt'))
  }, [buildReport])

  const addField = useCallback(() => {
    setFields((prev) => [...prev, { id: Date.now(), name: '', acres: '', current: '', next: '' }])
  }, [])

  const addRestriction = useCallback(() => {
    setRestrictions((prev) => [...prev, { id: Date.now(), cropA: '', cropB: '', reason: '' }])
  }, [])

  const updateField = useCallback((id: number, patch: Partial<Field>) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  }, [])

  const updateRestriction = useCallback((id: number, patch: Partial<Restriction>) => {
    setRestrictions((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your field data never leaves your device." />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Fields</h2>
            <Button variant="outline" size="sm" className="min-h-11" onClick={addField}>+ Add field</Button>
          </div>
          <div className="space-y-2">
            {fields.map((f) => (
              <FieldRow
                key={f.id}
                field={f}
                onUpdate={(updated) => updateField(f.id, updated)}
                onRemove={() => setFields((prev) => prev.filter((x) => x.id !== f.id))}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Restrictions</h2>
            <Button variant="outline" size="sm" className="min-h-11" onClick={addRestriction}>+ Add restriction</Button>
          </div>
          {restrictions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add pairings that must be avoided (e.g., Corn after Corn for soil-borne disease).</p>
          ) : (
            <div className="space-y-2">
              {restrictions.map((r) => (
                <RestrictionRow
                  key={r.id}
                  r={r}
                  onUpdate={(updated) => updateRestriction(r.id, updated)}
                  onRemove={() => setRestrictions((prev) => prev.filter((x) => x.id !== r.id))}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="years">Schedule years</Label>
              <Input
                id="years"
                type="number"
                min={1}
                max={10}
                value={settings.years}
                onChange={(e) => set({ years: Math.max(1, Math.min(10, Number(e.target.value) || 3)) })}
                className="min-h-11 w-24"
              />
            </div>
            <label className="flex items-center gap-2 pb-2">
              <Checkbox
                checked={settings.autoSchedule}
                onCheckedChange={(v) => set({ autoSchedule: Boolean(v) })}
              />
              <span className="text-sm">Auto-generate schedule on validate</span>
            </label>
            <Button className="min-h-11" onClick={() => { if (validate() && settings.autoSchedule) generateSchedule() }}>
              Validate &amp; plan
            </Button>
          </div>
        </CardContent>
      </Card>

      {conflicts.length > 0 && (
        <div className="space-y-2 rounded-md border border-destructive/50 bg-destructive/5 p-4">
          <h3 className="font-semibold text-destructive">Conflicts found ({conflicts.length})</h3>
          {conflicts.map((c, i) => (
            <p key={i} className="text-sm text-destructive">• {c.message}</p>
          ))}
        </div>
      )}

      {schedule.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">Rotation schedule</h3>
            <Badge variant="secondary">{settings.years} years</Badge>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(buildReport())}>
                Copy report
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadReport}>
                Download
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="p-2 text-left font-medium">Field</th>
                  {Array.from({ length: settings.years }, (_, i) => (
                    <th key={i} className="p-2 text-left font-medium">Year {i + 1}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schedule.map((row, i) => {
                  const f = fields[i]
                  const firstConflict = conflicts.find((c) => c.fieldId === f?.id)
                  return (
                    <tr key={i} className="border-b last:border-0">
                      <td className="p-2 font-medium">{f?.name || `Field ${i + 1}`}</td>
                      {row.map((crop, y) => (
                        <td
                          key={y}
                          className={`p-2 ${y === 0 && firstConflict ? 'text-destructive font-medium' : ''}`}
                        >
                          {crop}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Separator />
      <p className="text-xs text-muted-foreground">
        Fields with conflicts are highlighted in red. The schedule auto-fills future years with
        unrestricted crops when possible.
      </p>
    </div>
  )
}
