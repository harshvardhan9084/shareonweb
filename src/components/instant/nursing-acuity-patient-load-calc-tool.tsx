'use client'

// Nursing Acuity Patient Load Calculator — computes total required care minutes
// from per-patient acuity and care estimates, compares to available staff hours,
// and shows a color-coded over/understaffed summary. Everything stays on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Plus, Trash2, Copy, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, downloadBlob, PasteButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { staffHours: 8 }

type PatientRow = { id: number; acuity: number; minutes: string }

export function NursingAcuityPatientLoadCalcTool() {
  const [settings, set] = useToolSettings('nursing-acuity-patient-load-calc', DEFAULTS)
  const [patients, setPatients] = useState<PatientRow[]>([{ id: 1, acuity: 1, minutes: '' }])
  const [staffHours, setStaffHours] = useState(String(settings.staffHours))
  const [nextId, setNextId] = useState(2)

  const addPatient = useCallback(() => {
    setPatients((prev) => [...prev, { id: nextId, acuity: 1, minutes: '' }])
    setNextId((n) => n + 1)
  }, [nextId])

  const removePatient = useCallback((id: number) => {
    setPatients((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const updatePatient = useCallback((id: number, patch: Partial<PatientRow>) => {
    setPatients((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  }, [])

  const clearAll = useCallback(() => {
    setPatients([{ id: nextId, acuity: 1, minutes: '' }])
    setNextId((n) => n + 1)
    setStaffHours(String(DEFAULTS.staffHours))
    set({ staffHours: DEFAULTS.staffHours })
  }, [nextId, set])

  const totalCareMinutes = patients.reduce((sum, p) => {
    const mins = parseInt(p.minutes, 10)
    return sum + (Number.isFinite(mins) && mins > 0 ? mins : 0)
  }, 0)

  const availableMinutes = (parseFloat(staffHours) || 0) * 60
  const difference = availableMinutes - totalCareMinutes
  const pct = availableMinutes > 0 ? (totalCareMinutes / availableMinutes) * 100 : 0

  const status =
    patients.length === 0 || !staffHours
      ? 'empty'
      : pct <= 90
        ? 'green'
        : pct <= 110
          ? 'amber'
          : 'red'

  const statusLabel =
    status === 'green' ? 'Understaffed' : status === 'amber' ? 'At capacity' : 'Overstaffed'

  const buildReport = useCallback(() => {
    const lines: string[] = []
    lines.push('Nursing Acuity Patient Load Report')
    lines.push('================================')
    lines.push('')
    lines.push(`Available staff hours: ${staffHours || '0'}`)
    lines.push(`Total required care minutes: ${totalCareMinutes}`)
    lines.push(`Status: ${statusLabel}`)
    lines.push('')
    lines.push('Patient | Acuity | Care minutes')
    lines.push('------- | ------ | ------------')
    patients.forEach((p) => {
      lines.push(`${p.id} | ${p.acuity} | ${p.minutes || '0'}`)
    })
    return lines.join('\n')
  }, [patients, staffHours, totalCareMinutes, statusLabel])

  const handleCopyReport = useCallback(async () => {
    if (patients.length === 0) {
      toast.error('Add at least one patient first.')
      return
    }
    const ok = await copyWithFeedback(buildReport())
    if (!ok) toast.error('Could not copy report.')
  }, [buildReport, patients.length])

  const handleDownloadReport = useCallback(() => {
    if (patients.length === 0) {
      toast.error('Add at least one patient first.')
      return
    }
    const blob = new Blob([buildReport()], { type: 'text/plain' })
    downloadBlob(blob, 'nursing-acuity-report.txt')
  }, [buildReport, patients.length])

  const handlePaste = useCallback((text: string) => {
    const lines = text.trim().split(/\r?\n/)
    const parsed: PatientRow[] = []
    let idCounter = nextId
    for (const line of lines) {
      const parts = line.split(/[,\t]/).map((s) => s.trim())
      if (parts.length >= 2) {
        const acuity = parseInt(parts[0], 10)
        const minutes = parts[1]
        if (acuity >= 1 && acuity <= 4 && /^\d+$/.test(minutes)) {
          parsed.push({ id: idCounter++, acuity, minutes })
        }
      }
    }
    if (parsed.length === 0) {
      toast.error('No valid rows found. Use format: acuity,minutes per line.')
      return
    }
    setPatients(parsed)
    setNextId(idCounter)
    toast.success(`Pasted ${parsed.length} patient(s).`)
  }, [nextId])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No patient data leaves your device." />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Label htmlFor="staff-hours">Available nursing staff hours</Label>
          <Input
            id="staff-hours"
            type="number"
            min="0"
            step="0.5"
            value={staffHours}
            onChange={(e) => {
              setStaffHours(e.target.value)
              const v = parseFloat(e.target.value)
              set({ staffHours: Number.isFinite(v) && v >= 0 ? v : 0 })
            }}
            className="min-h-11 w-32"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="min-h-11" onClick={addPatient}>
            <Plus className="mr-2 h-4 w-4" /> Add patient
          </Button>
          <TwoStepClear question="Clear all patients?" onErase={clearAll} />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex-1" />
        <PasteButton target="patients" onPaste={handlePaste} />
      </div>

      {patients.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <p className="text-sm text-muted-foreground">No patients added yet.</p>
            <p className="text-xs text-muted-foreground">
              Click &ldquo;Add patient&rdquo; to start your shift roster.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {patients.map((p) => (
            <div key={p.id} className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-end sm:gap-3">
              <div className="flex-1 space-y-1">
                <Label htmlFor={`acuity-${p.id}`} className="text-xs">Acuity (1-4)</Label>
                <Select
                  value={String(p.acuity)}
                  onValueChange={(v) => updatePatient(p.id, { acuity: parseInt(v, 10) })}
                >
                  <SelectTrigger id={`acuity-${p.id}`} className="min-h-11 w-full">
                    <span>Level {p.acuity}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Level 1</SelectItem>
                    <SelectItem value="2">Level 2</SelectItem>
                    <SelectItem value="3">Level 3</SelectItem>
                    <SelectItem value="4">Level 4</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-1">
                <Label htmlFor={`minutes-${p.id}`} className="text-xs">Care minutes</Label>
                <Input
                  id={`minutes-${p.id}`}
                  type="number"
                  min="0"
                  placeholder="e.g. 45"
                  value={p.minutes}
                  onChange={(e) => updatePatient(p.id, { minutes: e.target.value })}
                  className="min-h-11 w-full"
                />
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removePatient(p.id)}
                aria-label={`Remove patient ${p.id}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {patients.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium">Shift summary</p>
                <p className="text-xs text-muted-foreground">
                  Total care minutes: {totalCareMinutes} / Available: {Math.round(availableMinutes)}
                </p>
              </div>
              {status !== 'empty' && (
                <Badge
                  className={
                    status === 'green'
                      ? 'bg-green-600 text-white'
                      : status === 'amber'
                        ? 'bg-amber-500 text-black'
                        : 'bg-red-600 text-white'
                  }
                >
                  {statusLabel}
                </Badge>
              )}
            </div>
            <Separator />
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Patients</p>
              {patients.map((p) => (
                <div key={p.id} className="flex justify-between text-sm">
                  <span>Patient {p.id} (acuity {p.acuity})</span>
                  <span>{p.minutes || '0'} min</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="min-h-11 flex-1" onClick={handleCopyReport}>
                <Copy className="mr-2 h-4 w-4" /> Copy report
              </Button>
              <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownloadReport}>
                <Download className="mr-2 h-4 w-4" /> Download report
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}