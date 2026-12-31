'use client'

// Nurse Report Card — generates a printable shift handoff report card from
// structured patient inputs. All processing happens in this browser tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { room: '', initials: '', diagnosis: '', vitals: '', meds: '', pending: '', tasks: '' }

interface PatientRow {
  room: string
  initials: string
  diagnosis: string
  vitals: string
  meds: string
  pending: string
  tasks: string
}

function parseTSV(text: string): PatientRow[] {
  const lines = text.split('\n').filter((l) => l.trim().length > 0)
  const rows: PatientRow[] = []
  for (const line of lines) {
    const parts = line.split('\t')
    if (parts.length < 3) continue
    rows.push({
      room: parts[0]?.trim() ?? '',
      initials: parts[1]?.trim() ?? '',
      diagnosis: parts[2]?.trim() ?? '',
      vitals: parts[3]?.trim() ?? '',
      meds: parts[4]?.trim() ?? '',
      pending: parts[5]?.trim() ?? '',
      tasks: parts[6]?.trim() ?? '',
    })
  }
  return rows.filter((r) => r.room || r.initials || r.diagnosis)
}

function buildReport(rows: PatientRow[]): string {
  const sorted = [...rows].sort((a, b) => {
    const an = parseInt(a.room, 10)
    const bn = parseInt(b.room, 10)
    if (Number.isNaN(an) && Number.isNaN(bn)) return a.room.localeCompare(b.room)
    if (Number.isNaN(an)) return 1
    if (Number.isNaN(bn)) return -1
    return an - bn
  })

  const lines: string[] = []
  lines.push('SHIFT HANDOFF REPORT')
  lines.push('====================')
  lines.push('')

  for (const row of sorted) {
    lines.push(`Room ${row.room} — ${row.initials}`)
    if (row.diagnosis) lines.push(`Diagnosis: ${row.diagnosis}`)
    if (row.vitals) lines.push(`Vitals: ${row.vitals}`)
    if (row.meds) lines.push(`Meds given: ${row.meds}`)
    if (row.tasks) lines.push(`Tasks done: ${row.tasks}`)
    if (row.pending) lines.push(`Follow-up: ${row.pending}`)
    lines.push('')
  }

  return lines.join('\n').trim()
}

export function NurseReportCardGeneratorTool() {
  const [rows, setRows] = useState<PatientRow[]>([])
  const [input, setInput] = useState('')
  const [pasteMode, setPasteMode] = useState(false)
  const [settings, set] = useToolSettings('nurse-report-card-generator', DEFAULTS)

  const addRow = useCallback(() => {
    if (!settings.room && !settings.initials && !settings.diagnosis) {
      toast.error('Enter at least a room, initials, or diagnosis.')
      return
    }
    setRows((prev) => [...prev, { ...settings }])
    set({ room: '', initials: '', diagnosis: '', vitals: '', meds: '', pending: '', tasks: '' })
  }, [settings, set])

  const handlePaste = useCallback(() => {
    const parsed = parseTSV(input)
    if (parsed.length === 0) {
      toast.error('No valid rows found. Use tab-separated values.')
      return
    }
    setRows((prev) => [...prev, ...parsed])
    setInput('')
    toast.success(`Added ${parsed.length} patient row(s).`)
  }, [input])

  const removeRow = useCallback((index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const clearAll = useCallback(() => {
    setRows([])
    setInput('')
    set({ room: '', initials: '', diagnosis: '', vitals: '', meds: '', pending: '', tasks: '' })
  }, [set])

  const handleCopy = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add at least one patient first.')
      return
    }
    const report = buildReport(rows)
    copyWithFeedback(report)
  }, [rows])

  const handleDownload = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add at least one patient first.')
      return
    }
    const report = buildReport(rows)
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'shift-handoff-report.txt')
  }, [rows])

  const handleDownloadAll = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add at least one patient first.')
      return
    }
    const report = buildReport(rows)
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' })
    return [{ name: 'shift-handoff-report.txt', blob }]
  }, [rows])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything stays on this device. No patient data ever leaves your browser." />

      <div className="space-y-2">
        <Label>Add patient row</Label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="room">Room</Label>
            <Input id="room" value={settings.room} onChange={(e) => set({ room: e.target.value })} placeholder="101" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="initials">Initials</Label>
            <Input id="initials" value={settings.initials} onChange={(e) => set({ initials: e.target.value })} placeholder="J.S." className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="diagnosis">Diagnosis</Label>
            <Input id="diagnosis" value={settings.diagnosis} onChange={(e) => set({ diagnosis: e.target.value })} placeholder="Post-op" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vitals">Vitals</Label>
            <Input id="vitals" value={settings.vitals} onChange={(e) => set({ vitals: e.target.value })} placeholder="120/80, 72 bpm" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="meds">Meds given</Label>
            <Input id="meds" value={settings.meds} onChange={(e) => set({ meds: e.target.value })} placeholder="Morphine 2mg IV" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tasks">Tasks done</Label>
            <Input id="tasks" value={settings.tasks} onChange={(e) => set({ tasks: e.target.value })} placeholder="Dressing changed" className="min-h-11" />
          </div>
          <div className="space-y-2 sm:col-span-2 lg:col-span-3">
            <Label htmlFor="pending">Follow-up</Label>
            <Input id="pending" value={settings.pending} onChange={(e) => set({ pending: e.target.value })} placeholder="Recheck vitals at 1800" className="min-h-11" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button onClick={addRow} className="min-h-11">Add row</Button>
          <Button variant="outline" onClick={() => setPasteMode((p) => !p)} className="min-h-11">Paste TSV</Button>
          <TwoStepClear
            question="Clear all patient rows?"
            onErase={clearAll}
            trigger={<span>Clear</span>}
          />
        </div>
      </div>

      {pasteMode && (
        <div className="space-y-2">
          <Label htmlFor="tsv">Paste TSV (room, initials, diagnosis, vitals, meds, tasks, follow-up)</Label>
          <Textarea id="tsv" value={input} onChange={(e) => setInput(e.target.value)} placeholder={'101\tJ.S.\tPost-op\t120/80\tMorphine\tDressing changed\tRecheck vitals'} className="min-h-28" />
          <Button onClick={handlePaste} className="min-h-11">Add from TSV</Button>
        </div>
      )}

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Patients ({rows.length})</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleCopy} className="min-h-11">Copy</Button>
              <Button variant="outline" size="sm" onClick={handleDownload} className="min-h-11">Download .txt</Button>
              <DownloadAllButton files={handleDownloadAll() ?? []} archiveName="shift-reports.zip" />
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Room</th>
                  <th className="px-3 py-2 text-left font-medium">Initials</th>
                  <th className="px-3 py-2 text-left font-medium">Diagnosis</th>
                  <th className="px-3 py-2 text-left font-medium">Vitals</th>
                  <th className="px-3 py-2 text-left font-medium">Meds</th>
                  <th className="px-3 py-2 text-left font-medium">Tasks</th>
                  <th className="px-3 py-2 text-left font-medium">Follow-up</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="border-t">
                    <td className="px-3 py-2">{row.room}</td>
                    <td className="px-3 py-2">{row.initials}</td>
                    <td className="px-3 py-2">{row.diagnosis}</td>
                    <td className="px-3 py-2">{row.vitals}</td>
                    <td className="px-3 py-2">{row.meds}</td>
                    <td className="px-3 py-2">{row.tasks}</td>
                    <td className="px-3 py-2">{row.pending}</td>
                    <td className="px-3 py-2">
                      <Button variant="ghost" size="sm" onClick={() => removeRow(i)} className="min-h-11">Remove</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}