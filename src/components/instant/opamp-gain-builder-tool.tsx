'use client'

// Op-Amp Gain Builder — computes gain (dB and linear) and output voltage for
// non-inverting, inverting, and voltage follower op-amp circuits. Draws a
// labeled schematic on canvas and exports a text description. All math runs
// in this tab — no server, no upload.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { config: 'non-inverting', r1: '10000', r2: '1000', vin: '0.1' }

const CONFIGS = {
  'non-inverting': {
    label: 'Non-Inverting',
    gain: (r1: number, r2: number) => 1 + r1 / r2,
    equation: 'Gain = 1 + (R1 / R2)',
    desc: 'Non-inverting amplifier: input applied to non-inverting pin, feedback from output to inverting pin via R1 and R2.'
  },
  inverting: {
    label: 'Inverting',
    gain: (r1: number, r2: number) => -(r1 / r2),
    equation: 'Gain = -R1 / R2',
    desc: 'Inverting amplifier: input applied to inverting pin via R2, feedback resistor R1 from output to inverting pin.'
  },
  follower: {
    label: 'Voltage Follower',
    gain: () => 1,
    equation: 'Gain = 1',
    desc: 'Voltage follower: unity gain buffer, output follows input exactly, high input impedance.'
  }
}

export function OpampGainBuilderTool() {
  const [settings, set] = useToolSettings('opamp-gain-builder', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const parseResistor = (s: string) => {
    const trimmed = s.trim()
    if (!trimmed) return null
    const n = Number(trimmed)
    return isFinite(n) && n > 0 ? n : null
  }

  const parseVoltage = (s: string) => {
    const trimmed = s.trim()
    if (!trimmed) return null
    const n = Number(trimmed)
    return isFinite(n) ? n : null
  }

  const r1 = parseResistor(settings.r1)
  const r2 = parseResistor(settings.r2)
  const vin = parseVoltage(settings.vin)
  const config = CONFIGS[settings.config as keyof typeof CONFIGS]
  const gain = r1 && r2 ? config.gain(r1, r2) : null
  const gainDb = gain !== null ? 20 * Math.log10(Math.abs(gain)) : null
  const vout = gain !== null && vin !== null ? gain * vin : null

  const drawSchematic = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = 'currentColor'
    ctx.fillStyle = 'currentColor'
    ctx.lineWidth = 2
    ctx.font = '12px sans-serif'

    const cx = 140
    const cy = 75
    const w = 120
    const h = 80

    // Op-amp triangle
    ctx.beginPath()
    ctx.moveTo(cx - w / 2, cy - h / 2)
    ctx.lineTo(cx + w / 2, cy)
    ctx.lineTo(cx - w / 2, cy + h / 2)
    ctx.closePath()
    ctx.stroke()

    // Inputs
    ctx.beginPath()
    ctx.moveTo(cx - w / 2 - 30, cy - h / 4)
    ctx.lineTo(cx - w / 2, cy - h / 4)
    ctx.stroke()
    ctx.fillText('+', cx - w / 2 - 22, cy - h / 4 - 4)

    ctx.beginPath()
    ctx.moveTo(cx - w / 2 - 30, cy + h / 4)
    ctx.lineTo(cx - w / 2, cy + h / 4)
    ctx.stroke()
    ctx.fillText('-', cx - w / 2 - 22, cy + h / 4 + 4)

    // Output
    ctx.beginPath()
    ctx.moveTo(cx + w / 2, cy)
    ctx.lineTo(cx + w / 2 + 40, cy)
    ctx.stroke()
    ctx.fillText('Vout', cx + w / 2 + 6, cy - 6)

    if (settings.config === 'follower') {
      // Feedback line
      ctx.beginPath()
      ctx.moveTo(cx + w / 2, cy)
      ctx.lineTo(cx + w / 2 + 10, cy - 30)
      ctx.lineTo(cx - w / 2 - 10, cy - 30)
      ctx.lineTo(cx - w / 2, cy - h / 4)
      ctx.stroke()
      ctx.fillText('Vin', cx - w / 2 - 50, cy - h / 4 - 6)
      ctx.fillText('Gain = 1', cx - 30, cy + h + 20)
      return
    }

    // R2 on input side
    ctx.beginPath()
    ctx.moveTo(cx - w / 2 - 30, cy + h / 4)
    ctx.lineTo(cx - w / 2 - 70, cy + h / 4)
    ctx.stroke()
    ctx.fillText('R2', cx - w / 2 - 58, cy + h / 4 + 18)

    // Vin label
    if (settings.config === 'inverting') {
      ctx.fillText('Vin', cx - w / 2 - 90, cy + h / 4 - 6)
      ctx.beginPath()
      ctx.moveTo(cx - w / 2 - 90, cy + h / 4)
      ctx.lineTo(cx - w / 2 - 110, cy + h / 4)
      ctx.stroke()
    }

    // R1 feedback
    ctx.beginPath()
    ctx.moveTo(cx + w / 2, cy)
    ctx.lineTo(cx + w / 2 + 10, cy - 50)
    ctx.lineTo(cx - w / 2 - 10, cy - 50)
    ctx.lineTo(cx - w / 2, cy - h / 4)
    ctx.stroke()
    ctx.fillText('R1', cx + w / 2 - 20, cy - 55)

    // Non-inverting input line
    if (settings.config === 'non-inverting') {
      ctx.beginPath()
      ctx.moveTo(cx - w / 2 - 30, cy - h / 4)
      ctx.lineTo(cx - w / 2 - 70, cy - h / 4)
      ctx.stroke()
      ctx.fillText('Vin', cx - w / 2 - 90, cy - h / 4 - 6)
    }

    ctx.fillText(config.equation, cx - 60, cy + h + 20)
  }, [settings.config, config])

  useEffect(() => {
    drawSchematic()
  }, [drawSchematic, settings.r1, settings.r2])

  const copyCircuit = useCallback(() => {
    if (!r1 || !r2 || vin === null) {
      toast.error('Enter valid R1, R2, and input voltage first.')
      return
    }
    const text = `${config.label} Op-Amp Circuit\n${config.desc}\nR1 = ${r1} Ω\nR2 = ${r2} Ω\nVin = ${vin} V\nGain = ${gain?.toFixed(3)} (${gainDb?.toFixed(2)} dB)\nVout = ${vout?.toFixed(4)} V\nEquation: ${config.equation}`
    copyWithFeedback(text)
  }, [r1, r2, vin, config, gain, gainDb, vout])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations and drawing happen in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="config-select">Configuration</Label>
        <Select value={settings.config} onValueChange={(v) => set({ config: v })}>
          <SelectTrigger id="config-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select configuration" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(CONFIGS).map(([key, c]) => (
              <SelectItem key={key} value={key}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="r1">R1 (Ω)</Label>
          <Input id="r1" type="number" min="0" step="any" value={settings.r1} onChange={(e) => set({ r1: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="r2">R2 (Ω)</Label>
          <Input id="r2" type="number" min="0" step="any" value={settings.r2} onChange={(e) => set({ r2: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vin">Vin (V)</Label>
          <Input id="vin" type="number" step="any" value={settings.vin} onChange={(e) => set({ vin: e.target.value })} className="min-h-11" />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-background p-4">
        <canvas ref={canvasRef} width={280} height={170} className="w-full max-w-[280px] text-foreground" />
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-md border border-border p-3">
          <div className="text-sm text-muted-foreground">Gain (linear)</div>
          <div className="text-lg font-semibold">{gain !== null ? gain.toFixed(3) : '—'}</div>
        </div>
        <div className="rounded-md border border-border p-3">
          <div className="text-sm text-muted-foreground">Gain (dB)</div>
          <div className="text-lg font-semibold">{gainDb !== null ? gainDb.toFixed(2) : '—'}</div>
        </div>
        <div className="rounded-md border border-border p-3">
          <div className="text-sm text-muted-foreground">Vout (V)</div>
          <div className="text-lg font-semibold">{vout !== null ? vout.toFixed(4) : '—'}</div>
        </div>
      </div>

      <div className="rounded-md bg-muted p-3 text-sm">
        <span className="font-medium">Equation: </span>{config.equation}
      </div>

      <Button onClick={copyCircuit} className="min-h-11 w-full sm:w-auto">Copy Circuit Description</Button>
    </div>
  )
}
