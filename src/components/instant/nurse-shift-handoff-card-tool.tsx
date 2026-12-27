'use client'

// Shift Handoff Card — builds a printable patient handoff summary for nursing
// shift changes. All data stays in this tab; the PDF is generated locally
// with pdf-lib and the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

const DEFAULTS = {}

interface Patient {
  id: string
  name: string
  room: string
  diagnosis: string
  allergies: string
  codeStatus: string
  meds: string
  tasks: string
  notes: string
  acuity: 'red' | 'yellow' | 'green'
}

const emptyPatient = (): Patient => ({
  id: crypto.randomUUID(),
  name: '',
  room: '',
  diagnosis: '',
  allergies: '',
  codeStatus: '',
  meds: '',
  tasks: '',
  notes: '',
  acuity: 'green',
})

const acuityClass = { red: 'bg-red-100 text-red-800 border-red-200', yellow: 'bg-yellow-100 text-yellow-800 border-yellow-200', green: 'bg-green-100 text-green-800 border-green-200' }

const dashes = (v: string) => (v.trim() ? v.trim() : '—')

const acuityColors = {
  red: rgb(0.9, 0.2, 0.2),
  yellow: rgb(0.9, 0.8, 0.1),
  green: rgb(0.2, 0.7, 0.2),
} as const

export function NurseShiftHandoffCardTool() {
  const [patients, setPatients] = useState<Patient[]>([emptyPatient()])
  const [settings, set] = useToolSettings('nurse-shift-handoff-card', DEFAULTS)
  const dragIndex = useRef<number | null>(null)

  const updatePatient = useCallback((id: string, patch: Partial<Patient>) => {
    setPatients(ps => ps.map(p => (p.id === id ? { ...p, ...patch } : p)))
  }, [])

  const addPatient = useCallback(() => {
    setPatients(ps => [...ps, emptyPatient()])
  }, [])

  const removePatient = useCallback((id: string) => {
    setPatients(ps => ps.filter(p => p.id !== id))
  }, [])

  const movePatient = useCallback((dragIndex: number, hoverIndex: number) => {
    setPatients(ps => {
      const next = [...ps]
      const [moved] = next.splice(dragIndex, 1)
      next.splice(hoverIndex, 0, moved)
      return next
    })
  }, [])

  const handleDragStart = useCallback((i: number) => {
    dragIndex.current = i
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent, i: number) => {
    e.preventDefault()
    if (dragIndex.current === null || dragIndex.current === i) return
    movePatient(dragIndex.current, i)
    dragIndex.current = i
  }, [movePatient])

  const exportPdf = useCallback(async () => {
    if (patients.length === 0) {
      toast.error('Add at least one patient first.')
      return
    }

    const doc = await PDFDocument.create()
    const fontSize = 9
    const margin = 36
    const pageWidth = 612
    const pageHeight = 792
    const maxRowsPerPage = 10
    const font = await doc.embedFont(StandardFonts.Helvetica)

    const pages: Patient[][] = []
    for (let i = 0; i < patients.length; i += maxRowsPerPage) {
      pages.push(patients.slice(i, i + maxRowsPerPage))
    }

    if (pages.length > 1) {
      toast.info(`More than 10 patients — split across ${pages.length} pages.`)
    }

    for (const pagePatients of pages) {
      const page = doc.addPage([pageWidth, pageHeight])
      const { height } = page.getSize()
      let y = height - margin

      page.drawText('Shift Handoff Card', { x: margin, y, size: 16, font, color: rgb(0.1, 0.1, 0.1) })
      y -= 24

      for (const p of pagePatients) {
        if (y < margin + 60) {
          const newPage = doc.addPage([pageWidth, pageHeight])
          y = newPage.getSize().height - margin
        }

        page.drawRectangle({ x: margin, y: y - 4, width: pageWidth - 2 * margin, height: 54, borderColor: rgb(0.8, 0.8, 0.8), borderWidth: 1 })

        page.drawText(`${dashes(p.name)}  Room ${dashes(p.room)}`, { x: margin + 6, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) })
        page.drawText(`Dx: ${dashes(p.diagnosis)}`, { x: margin + 6, y: y - 14, size: fontSize, font, color: rgb(0.2, 0.2, 0.2) })
        page.drawText(`Allergies: ${dashes(p.allergies)}`, { x: margin + 160, y: y - 14, size: fontSize, font, color: rgb(0.2, 0.2, 0.2) })
        page.drawText(`Code: ${dashes(p.codeStatus)}`, { x: margin + 330, y: y - 14, size: fontSize, font, color: rgb(0.2, 0.2, 0.2) })
        page.drawText(`Meds: ${dashes(p.meds)}`, { x: margin + 6, y: y - 28, size: fontSize, font, color: rgb(0.2, 0.2, 0.2) })
        page.drawText(`Tasks: ${dashes(p.tasks)}`, { x: margin + 6, y: y - 42, size: fontSize, font, color: rgb(0.2, 0.2, 0.2) })
        page.drawText(`Notes: ${dashes(p.notes)}`, { x: margin + 200, y: y - 42, size: fontSize, font, color: rgb(0.2, 0.2, 0.2) })

        page.drawCircle({ x: pageWidth - margin - 8, y: y - 6, size: 5, color: acuityColors[p.acuity] })

        y -= 62
      }
    }

    const bytes = await doc.save()
    const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'shift-handoff-card.pdf'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('PDF exported.')
  }, [patients])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All patient data stays in this tab. The PDF is generated locally." />

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={addPatient} className="min-h-11">Add Patient</Button>
        <TwoStepClear
          question="Clear all patient rows?"
          onErase={() => { setPatients([emptyPatient()]); toast.success('Cleared all rows.') }}
        />
        <Button variant="outline" onClick={exportPdf} className="min-h-11">Print / Export PDF</Button>
      </div>

      <div className="space-y-3">
        {patients.map((p, i) => (
          <div
            key={p.id}
            draggable
            onDragStart={() => handleDragStart(i)}
            onDragOver={(e) => handleDragOver(e, i)}
            className="rounded-lg border border-border bg-background p-3 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <Badge variant="outline" className={acuityClass[p.acuity]}>{p.acuity.toUpperCase()}</Badge>
              <div className="flex items-center gap-2">
                <Select value={p.acuity} onValueChange={(v: 'red' | 'yellow' | 'green') => updatePatient(p.id, { acuity: v })}>
                  <SelectTrigger className="min-h-11 w-28" aria-label="Acuity level">
                    <span>{p.acuity}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="red">Red</SelectItem>
                    <SelectItem value="yellow">Yellow</SelectItem>
                    <SelectItem value="green">Green</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removePatient(p.id)}>Remove</Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor={`name-${p.id}`} className="text-xs">Name / Initials</Label>
                <Input id={`name-${p.id}`} value={p.name} onChange={(e) => updatePatient(p.id, { name: e.target.value })} className="min-h-11" placeholder="J. Smith" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`room-${p.id}`} className="text-xs">Room</Label>
                <Input id={`room-${p.id}`} value={p.room} onChange={(e) => updatePatient(p.id, { room: e.target.value })} className="min-h-11" placeholder="302B" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`dx-${p.id}`} className="text-xs">Diagnosis</Label>
                <Input id={`dx-${p.id}`} value={p.diagnosis} onChange={(e) => updatePatient(p.id, { diagnosis: e.target.value })} className="min-h-11" placeholder="Pneumonia" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`all-${p.id}`} className="text-xs">Allergies</Label>
                <Input id={`all-${p.id}`} value={p.allergies} onChange={(e) => updatePatient(p.id, { allergies: e.target.value })} className="min-h-11" placeholder="Penicillin" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor={`code-${p.id}`} className="text-xs">Code Status</Label>
                <Input id={`code-${p.id}`} value={p.codeStatus} onChange={(e) => updatePatient(p.id, { codeStatus: e.target.value })} className="min-h-11" placeholder="Full code" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`meds-${p.id}`} className="text-xs">Pending Meds</Label>
                <Input id={`meds-${p.id}`} value={p.meds} onChange={(e) => updatePatient(p.id, { meds: e.target.value })} className="min-h-11" placeholder="08:00 lisinopril" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`tasks-${p.id}`} className="text-xs">Tasks</Label>
                <Input id={`tasks-${p.id}`} value={p.tasks} onChange={(e) => updatePatient(p.id, { tasks: e.target.value })} className="min-h-11" placeholder="Check vitals q4h" />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor={`notes-${p.id}`} className="text-xs">Notes</Label>
              <Textarea id={`notes-${p.id}`} value={p.notes} onChange={(e) => updatePatient(p.id, { notes: e.target.value })} className="min-h-20" placeholder="Family at bedside, anxious…" />
            </div>
          </div>
        ))}
      </div>

      {patients.length > 10 && (
        <p className="text-sm text-muted-foreground">Over 10 patients — the PDF will paginate automatically.</p>
      )}
    </div>
  )
}