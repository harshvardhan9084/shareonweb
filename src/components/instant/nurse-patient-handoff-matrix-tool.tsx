'use client'

// Patient Handoff Matrix — visualizes multi-patient handoff flags as a
// color-coded grid. All rendering happens locally with Canvas and Blob APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULT_FLAGS = ['Isolation', 'Fall Risk', 'Telemetry', 'NPO', 'Confused']

const DEFAULTS = {
  flag0: true,
  flag1: true,
  flag2: true,
  flag3: true,
  flag4: true,
}

export function NursePatientHandoffMatrixTool() {
  const [patients, setPatients] = useState('')
  const [flags, setFlags] = useState(DEFAULT_FLAGS)
  const [settings, set] = useToolSettings('nurse-patient-handoff-matrix', DEFAULTS)

  const activeFlags = useMemo(() => flags.filter((_, i) => settings['flag' + i]), [flags, settings])

  const parsedPatients = useMemo(() => {
    const lines = patients.split('\n').map((l) => l.trim()).filter(Boolean)
    return lines.map((line) => {
      const parts = line.split('\t')
      const name = parts[0]?.trim() || ''
      const flagSet = new Set(parts.slice(1).map((f) => f.trim()).filter(Boolean))
      return { name, flagSet }
    }).filter((p) => p.name)
  }, [patients])

  const togglePatientFlag = useCallback((patientIndex: number, flag: string) => {
    setPatients((prev) => {
      const lines = prev.split('\n')
      const line = lines[patientIndex] || ''
      const parts = line.split('\t')
      const name = parts[0] || ''
      const current = new Set(parts.slice(1).filter(Boolean))
      if (current.has(flag)) current.delete(flag)
      else current.add(flag)
      lines[patientIndex] = [name, ...Array.from(current)].join('\t')
      return lines.join('\n')
    })
  }, [])

  const renderMatrix = useCallback(() => {
    const canvas = document.createElement('canvas')
    const cell = 44
    const pad = 20
    const header = 40
    const cols = activeFlags.length + 1
    const rows = parsedPatients.length + 1
    canvas.width = pad * 2 + cols * cell
    canvas.height = pad * 2 + header + rows * cell
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.font = '14px sans-serif'
    ctx.textBaseline = 'middle'

    ctx.fillStyle = '#111827'
    ctx.fillText('Patient', pad + 4, pad + header / 2)
    activeFlags.forEach((flag, i) => {
      ctx.fillText(flag, pad + (i + 1) * cell + 4, pad + header / 2)
    })

    parsedPatients.forEach((patient, r) => {
      const y = pad + header + r * cell
      ctx.fillStyle = '#111827'
      ctx.fillText(patient.name.slice(0, 12), pad + 4, y + cell / 2)
      activeFlags.forEach((flag, c) => {
        const x = pad + (c + 1) * cell
        ctx.fillStyle = patient.flagSet.has(flag) ? '#22c55e' : '#ef4444'
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4)
      })
    })

    return canvas
  }, [activeFlags, parsedPatients])

  const downloadPng = useCallback(() => {
    const canvas = renderMatrix()
    if (!canvas) {
      toast.error('Add at least one patient first.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename('handoff-matrix.png', 'handoff-matrix.png'))
    }, 'image/png')
  }, [renderMatrix])

  const copyCsv = useCallback(async () => {
    if (!parsedPatients.length) {
      toast.error('Add at least one patient first.')
      return
    }
    const header = ['Patient', ...activeFlags].join(',')
    const rows = parsedPatients.map((p) => {
      const name = p.name.includes(',') ? `"${p.name}"` : p.name
      return [name, ...activeFlags.map((f) => (p.flagSet.has(f) ? '1' : '0'))].join(',')
    })
    const csv = [header, ...rows].join('\n')
    await copyWithFeedback(csv)
  }, [parsedPatients, activeFlags])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No patient data ever leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="patients">Patients (one per line, TSV optional)</Label>
        <Textarea
          id="patients"
          placeholder={'Patient A\nPatient B\tIsolation\tFall Risk'}
          value={patients}
          onChange={(e) => setPatients(e.target.value)}
          className="min-h-32 font-mono text-sm"
        />
        <TwoStepClear question="Clear all patients?" onErase={() => setPatients('')} />
      </div>

      <div className="space-y-2">
        <Label>Status flags</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {DEFAULT_FLAGS.map((flag, i) => (
            <label key={flag} className="flex items-center gap-2 rounded-md border p-3 min-h-11 cursor-pointer">
              <Checkbox
                checked={settings['flag' + i]}
                onCheckedChange={(checked) => set({ ['flag' + i]: !!checked })}
              />
              <span className="text-sm">{flag}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={downloadPng} className="min-h-11">Download PNG</Button>
        <Button variant="outline" onClick={copyCsv} className="min-h-11">Copy CSV</Button>
      </div>

      {parsedPatients.length === 0 ? (
        <div className="rounded-md border border-dashed p-8 text-center text-muted-foreground">
          Add at least one patient to see the matrix.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="border p-2 text-left">Patient</th>
                {activeFlags.map((flag) => (
                  <th key={flag} className="border p-2 text-left">{flag}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {parsedPatients.map((patient, i) => (
                <tr key={patient.name + i}>
                  <td className="border p-2 font-medium">{patient.name}</td>
                  {activeFlags.map((flag) => (
                    <td key={flag} className="border p-1">
                      <button
                        type="button"
                        onClick={() => togglePatientFlag(i, flag)}
                        className={`block h-8 w-8 rounded transition-colors ${
                          patient.flagSet.has(flag) ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'
                        }`}
                        aria-label={`${patient.name} ${flag} ${patient.flagSet.has(flag) ? 'on' : 'off'}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
