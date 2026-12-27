'use client'

// Note Frequency Table — builds a table of note frequencies from A0 to C8
// with cents tuning, all computed locally with plain math.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { refPitch: 440 }

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

const midiToFreq = (midi: number, refPitch: number) => {
  return refPitch * Math.pow(2, (midi - 69) / 12)
}

const noteName = (midi: number) => {
  const name = NOTE_NAMES[midi % 12]
  const octave = Math.floor(midi / 12) - 1
  return `${name}${octave}`
}

export function NoteFrequencyTool() {
  const [settings, set] = useToolSettings('note-frequency', DEFAULTS)
  const [refPitchInput, setRefPitchInput] = useState(String(settings.refPitch))

  const refPitch = useMemo(() => {
    const parsed = parseFloat(refPitchInput)
    if (isNaN(parsed) || parsed < 400 || parsed > 480) {
      return null
    }
    return parsed
  }, [refPitchInput])

  const rows = useMemo(() => {
    if (refPitch === null) return []
    const start = 21 // A0
    const end = 108 // C8
    const result: { midi: number; name: string; freq: number; cents: number }[] = []
    for (let midi = start; midi <= end; midi++) {
      const freq = midiToFreq(midi, refPitch)
      result.push({ midi, name: noteName(midi), freq, cents: 0 })
    }
    return result
  }, [refPitch])

  const csv = useMemo(() => {
    const header = 'Note,MIDI,Frequency (Hz),Cents\n'
    const body = rows
      .map((r) => `${r.name},${r.midi},${r.freq.toFixed(2)},${r.cents}`)
      .join('\n')
    return header + body
  }, [rows])

  const text = useMemo(() => {
    return rows
      .map((r) => `${r.name}\t${r.freq.toFixed(2)} Hz\t${r.cents} cents`)
      .join('\n')
  }, [rows])

  const handleRefPitchChange = (value: string) => {
    setRefPitchInput(value)
    const parsed = parseFloat(value)
    if (!isNaN(parsed) && parsed >= 400 && parsed <= 480) {
      set({ refPitch: parsed })
    }
  }

  const handleDownload = () => {
    if (!rows.length) {
      toast.error('Enter a valid reference pitch between 400 and 480 Hz.')
      return
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('note-frequency-table', 'csv'))
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All frequency math runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="ref-pitch">Reference pitch (A4) in Hz</Label>
        <Input
          id="ref-pitch"
          type="number"
          min="400"
          max="480"
          step="1"
          value={refPitchInput}
          onChange={(e) => handleRefPitchChange(e.target.value)}
          className="min-h-11"
        />
        {refPitch === null && (
          <p className="text-sm text-muted-foreground">Enter a reference pitch between 400 and 480 Hz.</p>
        )}
      </div>
      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="max-h-80 overflow-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr className="border-b text-left">
                  <th className="p-2 font-medium">Note</th>
                  <th className="p-2 font-medium">Frequency (Hz)</th>
                  <th className="p-2 font-medium">Cents</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.midi} className="border-b last:border-0">
                    <td className="p-2">{r.name}</td>
                    <td className="p-2">{r.freq.toFixed(2)}</td>
                    <td className="p-2">{r.cents}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(text)}
            >
              Copy table
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleDownload}
            >
              Download CSV
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
