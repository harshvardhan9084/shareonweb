'use client'

// Note Frequency Table — Generates a table of frequencies for every note from
// A0 to C8 using equal temperament, with an adjustable cents offset. All math
// happens locally in the browser; nothing is transmitted.

import { useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

interface NoteRow {
  note: string
  midi: number
  frequency: number
}

function noteFrequency(midi: number, refPitch: number): number {
  return refPitch * Math.pow(2, (midi - 69) / 12)
}

function buildTable(refPitch: number, cents: number): NoteRow[] {
  const rows: NoteRow[] = []
  const adjustedPitch = refPitch * Math.pow(2, cents / 1200)
  for (let midi = 21; midi <= 108; midi++) {
    const octave = Math.floor(midi / 12) - 1
    const noteName = NOTE_NAMES[midi % 12]
    rows.push({ note: `${noteName}${octave}`, midi, frequency: noteFrequency(midi, adjustedPitch) })
  }
  return rows
}

function toCsv(rows: NoteRow[]): string {
  const header = 'Note,MIDI,Frequency (Hz)'
  const lines = rows.map(r => `${r.note},${r.midi},${r.frequency.toFixed(4)}`)
  return [header, ...lines].join('\n')
}

export function NoteFrequencyTool() {
  const [refPitch, setRefPitch] = useState(440)
  const [cents, setCents] = useState(0)
  const settings = useToolSettings('sow-note-frequency-settings-v1', { refPitch: 440, cents: 0 })

  const rows = useMemo(() => buildTable(refPitch, cents), [refPitch, cents])

  const handlePitchChange = (value: string) => {
    const parsed = parseFloat(value)
    if (!isNaN(parsed) && parsed > 0 && parsed < 2000) {
      setRefPitch(parsed)
      settings.refPitch = parsed
    } else {
      toast.error('Reference pitch must be a positive number under 2000.')
    }
  }

  const handleCentsChange = (value: string) => {
    const parsed = parseFloat(value)
    if (!isNaN(parsed) && parsed >= -100 && parsed <= 100) {
      setCents(parsed)
      settings.cents = parsed
    } else {
      toast.error('Cents offset must be between -100 and 100.')
    }
  }

  const handleCopy = () => {
    const csv = toCsv(rows)
    copyWithFeedback(csv)
  }

  const handleDownload = () => {
    const csv = toCsv(rows)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('note-frequency-table.csv'))
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. No audio is captured or sent." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ref-pitch">Reference pitch (A4, Hz)</Label>
          <Input
            id="ref-pitch"
            type="number"
            min="1"
            max="1999"
            step="0.1"
            value={refPitch}
            onChange={(e) => handlePitchChange(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cents-offset">Cents offset</Label>
          <Input
            id="cents-offset"
            type="number"
            min="-100"
            max="100"
            step="1"
            value={cents}
            onChange={(e) => handleCentsChange(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy table
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download CSV
        </Button>
      </div>

      <div className="max-h-96 overflow-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-background">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Note</th>
              <th className="px-3 py-2 text-left font-medium">MIDI</th>
              <th className="px-3 py-2 text-right font-medium">Frequency (Hz)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.midi} className="border-t">
                <td className="px-3 py-1.5 font-mono">{row.note}</td>
                <td className="px-3 py-1.5 font-mono">{row.midi}</td>
                <td className="px-3 py-1.5 text-right font-mono">{row.frequency.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
