'use client'

// Fuel Injector Test Timer — times constant fuel delivery tests, suggests
// dwell time adjustments for low/high impedance injectors, logs resistance
// readings, and exports a PDF report. All logic stays in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

const DEFAULTS = { injectors: 4, dutyCycle: 80, impedance: 'low' }

const dwellSuggestions = {
  low: { base: 2.5, max: 4.0, note: 'Low impedance injectors need a shorter dwell time to avoid overheating the coil.' },
  high: { base: 4.5, max: 6.5, note: 'High impedance injectors can use a longer dwell time for a stable opening.' },
}

export function FuelInjectorTestTimerTool() {
  const [settings, set] = useToolSettings('fuel-injector-test-timer', DEFAULTS)
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [results, setResults] = useState<{ id: number; resistance: string; time: number }[]>([])
  const timerRef = useRef<number | null>(null)
  const startRef = useRef(0)

  const start = useCallback(() => {
    setRunning(true)
    startRef.current = performance.now() - elapsed * 1000
    timerRef.current = window.setInterval(() => {
      setElapsed((performance.now() - startRef.current) / 1000)
    }, 100)
  }, [elapsed])

  const stop = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    setRunning(false)
  }, [])

  const reset = useCallback(() => {
    stop()
    setElapsed(0)
  }, [stop])

  const addResult = useCallback(() => {
    const resistanceInput = document.getElementById('resistance') as HTMLInputElement | null
    const resistance = resistanceInput?.value.trim() ?? ''
    if (!resistance) {
      toast.error('Enter a resistance reading first.')
      return
    }
    const resistanceNum = Number(resistance)
    if (Number.isNaN(resistanceNum) || resistanceNum <= 0) {
      toast.error('Resistance must be a positive number.')
      return
    }
    if (elapsed <= 0) {
      toast.error('Run the stopwatch before logging a result.')
      return
    }
    setResults((prev) => [...prev, { id: Date.now(), resistance: resistanceNum.toFixed(1), time: elapsed }])
    toast.success('Result logged.')
  }, [elapsed])

  const exportPdf = useCallback(async () => {
    if (results.length === 0) {
      toast.error('Log at least one result first.')
      return
    }
    const doc = await PDFDocument.create()
    const page = doc.addPage([612, 792])
    const font = await doc.embedFont(StandardFonts.Helvetica)
    const bold = await doc.embedFont(StandardFonts.HelveticaBold)

    page.drawText('Fuel Injector Test Report', { x: 50, y: 740, size: 20, font: bold, color: rgb(0.1, 0.1, 0.1) })
    page.drawText(`Injectors: ${settings.injectors}  |  Duty cycle: ${settings.dutyCycle}%`, { x: 50, y: 710, size: 12, font })
    page.drawText(`Impedance: ${settings.impedance === 'low' ? 'Low' : 'High'} (dwell suggestion: ${dwellSuggestions[settings.impedance].base}–${dwellSuggestions[settings.impedance].max} ms)`, { x: 50, y: 692, size: 11, font })

    page.drawText('Injector', { x: 60, y: 660, size: 12, font: bold })
    page.drawText('Resistance (Ω)', { x: 200, y: 660, size: 12, font: bold })
    page.drawText('Time (s)', { x: 360, y: 660, size: 12, font: bold })
    page.drawText('Target (Ω)', { x: 460, y: 660, size: 12, font: bold })

    const targetResistance = settings.impedance === 'low' ? 2.5 : 12
    results.forEach((r, i) => {
      const y = 636 - i * 24
      if (y < 60) return
      page.drawText(String(i + 1), { x: 60, y, size: 11, font })
      page.drawText(r.resistance, { x: 200, y, size: 11, font })
      page.drawText(r.time.toFixed(1), { x: 360, y, size: 11, font })
      page.drawText(String(targetResistance), { x: 460, y, size: 11, font })
    })

    page.drawText(dwellSuggestions[settings.impedance].note, { x: 50, y: 60, size: 10, font, color: rgb(0.3, 0.3, 0.3) })

    const bytes = await doc.save()
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'injector-test-report.pdf')
    toast.success('PDF report downloaded.')
  }, [results, settings])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    const tenths = Math.floor((s % 1) * 10)
    return `${m}:${sec.toString().padStart(2, '0')}.${tenths}`
  }

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your test data never leaves your browser." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="injectors">Number of injectors</Label>
          <Input id="injectors" type="number" min={1} max={16} value={settings.injectors} onChange={(e) => set({ injectors: Number(e.target.value) || 1 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="duty">Duty cycle (%)</Label>
          <Input id="duty" type="number" min={1} max={100} value={settings.dutyCycle} onChange={(e) => set({ dutyCycle: Math.min(100, Math.max(1, Number(e.target.value) || 1)) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="impedance">Impedance</Label>
          <Select value={settings.impedance} onValueChange={(v) => set({ impedance: v as 'low' | 'high' })}>
            <SelectTrigger id="impedance" className="min-h-11">
              <span>{settings.impedance === 'low' ? 'Low impedance' : 'High impedance'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low impedance</SelectItem>
              <SelectItem value="high">High impedance</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 text-center">
        <p className="font-mono text-4xl font-bold tabular-nums">{formatTime(elapsed)}</p>
        <p className="mt-1 text-sm text-muted-foreground">Elapsed time</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {!running ? (
            <Button onClick={start} className="min-h-11">Start</Button>
          ) : (
            <Button onClick={stop} variant="destructive" className="min-h-11">Stop</Button>
          )}
          <Button onClick={reset} variant="outline" className="min-h-11">Reset</Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="resistance">Resistance reading (Ω)</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input id="resistance" type="number" step="0.1" min="0.1" placeholder="e.g. 2.4" className="min-h-11 flex-1" />
          <Button onClick={addResult} variant="outline" className="min-h-11 sm:w-auto">Log result</Button>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-3">
        <p className="mb-2 text-sm font-medium">Dwell time suggestion</p>
        <p className="text-sm text-muted-foreground">
          {dwellSuggestions[settings.impedance].base}–{dwellSuggestions[settings.impedance].max} ms ({settings.impedance === 'low' ? 'low' : 'high'} impedance). {dwellSuggestions[settings.impedance].note}
        </p>
      </div>

      {results.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Logged results</h3>
            <Button variant="outline" size="sm" className="min-h-11" onClick={exportPdf}>Download PDF</Button>
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-3 py-2 text-left font-medium">#</th>
                  <th className="px-3 py-2 text-left font-medium">Resistance (Ω)</th>
                  <th className="px-3 py-2 text-left font-medium">Time (s)</th>
                  <th className="px-3 py-2 text-left font-medium">Target (Ω)</th>
                  <th className="px-3 py-2 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => {
                  const target = settings.impedance === 'low' ? 2.5 : 12
                  const within = Math.abs(Number(r.resistance) - target) <= 0.5
                  return (
                    <tr key={r.id} className="border-b last:border-0">
                      <td className="px-3 py-2">{i + 1}</td>
                      <td className="px-3 py-2">{r.resistance}</td>
                      <td className="px-3 py-2">{r.time.toFixed(1)}</td>
                      <td className="px-3 py-2">{target}</td>
                      <td className="px-3 py-2">{within ? '✓' : '✗'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Button variant="ghost" size="sm" className="min-h-11" onClick={() => copyWithFeedback(results.map((r, i) => `#${i + 1}: ${r.resistance}Ω at ${r.time.toFixed(1)}s`).join('\n'))}>
            Copy log
          </Button>
        </div>
      )}
    </div>
  )
}