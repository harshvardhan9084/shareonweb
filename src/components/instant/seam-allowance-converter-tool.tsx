'use client'

// Seam Allowance Converter — converts seam allowances between cm and inches
// with sixteenths precision and a visual fabric-edge diagram drawn to scale.
// Everything runs locally in this tab using plain browser math and Canvas.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { preset: '1' }

const PRESETS_CM = [0.5, 0.75, 1, 1.5, 2]
const CM_PER_INCH = 2.54

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function cmToInchesSixteenths(cm: number): string {
  const inches = cm / CM_PER_INCH
  const sixteenths = Math.round(inches * 16)
  if (sixteenths === 0) return '0 in'
  const whole = Math.floor(sixteenths / 16)
  const rem = sixteenths % 16
  if (rem === 0) return `${whole} in`
  const divisor = gcd(rem, 16)
  const num = rem / divisor
  const den = 16 / divisor
  return whole > 0 ? `${whole} ${num}/${den} in` : `${num}/${den} in`
}

function inchesToCm(inches: number): string {
  return `${(inches * CM_PER_INCH).toFixed(3)} cm`
}

function parseInches(input: string): number | null {
  const trimmed = input.trim().toLowerCase()
  if (!trimmed) return null
  const mixed = trimmed.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (mixed) {
    const whole = parseInt(mixed[1], 10)
    const num = parseInt(mixed[2], 10)
    const den = parseInt(mixed[3], 10)
    if (den === 0) return null
    return whole + num / den
  }
  const simple = trimmed.match(/^(\d+)\/(\d+)$/)
  if (simple) {
    const num = parseInt(simple[1], 10)
    const den = parseInt(simple[2], 10)
    if (den === 0) return null
    return num / den
  }
  const decimal = parseFloat(trimmed)
  return Number.isFinite(decimal) ? decimal : null
}

function SeamDiagram({ cm }: { cm: number }) {
  const canvasRef = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = 320
    const h = 120
    canvas.width = w * dpr
    canvas.height = h * dpr
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)

    const maxPx = 80
    const pxPerCm = Math.min(maxPx / Math.max(cm, 0.1), 60)
    const seamPx = cm * pxPerCm

    ctx.fillStyle = '#d6c9a8'
    ctx.fillRect(20, 30, 280, 60)
    ctx.strokeStyle = '#8a7a5c'
    ctx.lineWidth = 1
    ctx.strokeRect(20, 30, 280, 60)

    ctx.strokeStyle = '#dc2626'
    ctx.lineWidth = 2
    ctx.setLineDash([6, 4])
    ctx.beginPath()
    ctx.moveTo(20 + seamPx, 30)
    ctx.lineTo(20 + seamPx, 90)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.fillStyle = '#111'
    ctx.font = '11px sans-serif'
    ctx.fillText('Fabric edge', 250, 110)
    ctx.fillText(`Seam line (${cm.toFixed(2)} cm)`, 20, 20)
  }, [cm])

  return <canvas ref={canvasRef} className="mx-auto" aria-label="Fabric edge diagram with seam line to scale" />
}

export function SeamAllowanceConverterTool() {
  const [settings, set] = useToolSettings('seam-allowance-converter', DEFAULTS)
  const [cmValue, setCmValue] = useState<number>(1)
  const [inchInput, setInchInput] = useState('')
  const [inchResult, setInchResult] = useState('')
  const [cmResult, setCmResult] = useState('')

  const presetCm = useMemo(() => parseFloat(settings.preset), [settings.preset])

  const applyPreset = useCallback((preset: string) => {
    const cm = parseFloat(preset)
    if (Number.isFinite(cm)) {
      setCmValue(cm)
      setInchResult(cmToInchesSixteenths(cm))
      setInchInput('')
      setCmResult('')
    }
  }, [])

  const handlePresetChange = useCallback((value: string) => {
    set({ preset: value })
    applyPreset(value)
  }, [set, applyPreset])

  const handleCustomCm = useCallback((value: string) => {
    const num = parseFloat(value)
    if (Number.isFinite(num)) {
      const clamped = Math.max(0, num)
      setCmValue(clamped)
      setInchResult(cmToInchesSixteenths(clamped))
      setCmResult('')
    }
  }, [])

  const convertInchesToCm = useCallback(() => {
    const inches = parseInches(inchInput)
    if (inches === null) {
      toast.error('Enter inches as a decimal, fraction, or mixed number.')
      return
    }
    const clamped = Math.max(0, inches)
    setCmResult(inchesToCm(clamped))
    setCmValue(clamped * CM_PER_INCH)
    setInchResult('')
  }, [inchInput])

  const handleCopy = useCallback(() => {
    const text = inchResult || cmResult
    if (!text) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(text)
  }, [inchResult, cmResult])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All conversions and the diagram are computed in this tab — nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="preset">Common seam allowance</Label>
        <Select value={settings.preset} onValueChange={handlePresetChange}>
          <SelectTrigger id="preset" className="min-h-11 w-full">
            <span>{presetCm} cm</span>
          </SelectTrigger>
          <SelectContent>
            {PRESETS_CM.map(cm => (
              <SelectItem key={cm} value={cm.toString()}>{cm} cm</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="custom-cm">Custom cm value</Label>
        <Input
          id="custom-cm"
          type="number"
          min="0"
          step="0.01"
          placeholder="e.g. 1.25"
          className="min-h-11"
          onChange={e => handleCustomCm(e.target.value)}
        />
      </div>

      <div className="rounded-md border bg-background p-4">
        <p className="text-sm font-medium">Result</p>
        <p className="mt-1 text-lg text-muted-foreground">
          {inchResult || cmResult || 'Select a preset or enter a value.'}
        </p>
        <Button variant="outline" size="sm" className="mt-2 min-h-11" onClick={handleCopy}>
          Copy
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="inch-input">Or enter inches</Label>
        <div className="flex gap-2">
          <Input
            id="inch-input"
            value={inchInput}
            onChange={e => setInchInput(e.target.value)}
            placeholder="e.g. 1 1/4 or 1.25"
            className="min-h-11 flex-1"
          />
          <Button className="min-h-11" onClick={convertInchesToCm}>Convert</Button>
        </div>
      </div>

      <SeamDiagram cm={cmValue} />
    </div>
  )
}
