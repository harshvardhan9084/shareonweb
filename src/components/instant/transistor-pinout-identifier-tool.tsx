'use client'

// Transistor Pinout Identifier — looks up common transistor marking codes and
// draws the pinout on a canvas. Runs 100% on-device; no data leaves this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { pkg: 'to92' }

const DB: Record<string, { pkg: string[]; pins: [string, string, string] }> = {
  '2N2222': { pkg: ['to92'], pins: ['Emitter', 'Base', 'Collector'] },
  'BC547': { pkg: ['to92'], pins: ['Collector', 'Base', 'Emitter'] },
  'BC548': { pkg: ['to92'], pins: ['Collector', 'Base', 'Emitter'] },
  'BC549': { pkg: ['to92'], pins: ['Collector', 'Base', 'Emitter'] },
  '2N3904': { pkg: ['to92'], pins: ['Emitter', 'Base', 'Collector'] },
  '2N3906': { pkg: ['to92'], pins: ['Emitter', 'Base', 'Collector'] },
  '2N7000': { pkg: ['to92'], pins: ['Source', 'Gate', 'Drain'] },
  '2N7002': { pkg: ['sot23'], pins: ['Gate', 'Source', 'Drain'] },
  'BC817': { pkg: ['sot23'], pins: ['Base', 'Emitter', 'Collector'] },
  'BC818': { pkg: ['sot23'], pins: ['Base', 'Collector', 'Emitter'] },
  '2N5551': { pkg: ['to92'], pins: ['Emitter', 'Base', 'Collector'] },
  '2N5401': { pkg: ['to92'], pins: ['Emitter', 'Base', 'Collector'] },
  'TIP31': { pkg: ['dpak'], pins: ['Base', 'Collector', 'Emitter'] },
  'TIP32': { pkg: ['dpak'], pins: ['Base', 'Collector', 'Emitter'] },
  'TIP41': { pkg: ['dpak'], pins: ['Base', 'Collector', 'Emitter'] },
  'TIP42': { pkg: ['dpak'], pins: ['Base', 'Collector', 'Emitter'] },
  'BD139': { pkg: ['dpak'], pins: ['Base', 'Collector', 'Emitter'] },
  'BD140': { pkg: ['dpak'], pins: ['Base', 'Collector', 'Emitter'] },
  'MJE13007': { pkg: ['dpak'], pins: ['Base', 'Collector', 'Emitter'] },
  '2N3055': { pkg: ['dpak'], pins: ['Base', 'Collector', 'Emitter'] },
}

const PKG_PINS: Record<string, [string, string, string]> = {
  to92: ['Emitter', 'Base', 'Collector'],
  sot23: ['Gate', 'Source', 'Drain'],
  dpak: ['Base', 'Collector', 'Emitter'],
}

const PKG_LABELS: Record<string, string> = {
  to92: 'TO-92',
  sot23: 'SOT-23',
  dpak: 'DPAK',
}

function drawPinout(
  canvas: HTMLCanvasElement,
  pins: [string, string, string],
  pkg: string,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  canvas.width = 320 * dpr
  canvas.height = 240 * dpr
  canvas.style.width = '320px'
  canvas.style.height = '240px'
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, 320, 240)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, 320, 240)
  ctx.strokeStyle = '#111'
  ctx.lineWidth = 2

  if (pkg === 'to92') {
    ctx.beginPath()
    ctx.arc(160, 110, 60, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(160, 110)
    ctx.lineTo(160, 50)
    ctx.stroke()
    ctx.fillStyle = '#111'
    ctx.font = '12px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('1', 160, 42)
    pins.forEach((p, i) => {
      const angle = (i + 1) * (Math.PI / 3) + Math.PI / 6
      const x = 160 + Math.cos(angle) * 60
      const y = 110 + Math.sin(angle) * 60
      ctx.beginPath()
      ctx.moveTo(160, 110)
      ctx.lineTo(x, y)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x, y, 5, 0, Math.PI * 2)
      ctx.fillStyle = '#111'
      ctx.fill()
      ctx.fillStyle = '#333'
      ctx.fillText(p, x, y + 22)
    })
  } else if (pkg === 'sot23') {
    ctx.fillStyle = '#111'
    ctx.fillRect(110, 80, 100, 80)
    ctx.fillStyle = '#fff'
    ctx.font = '11px sans-serif'
    ctx.textAlign = 'center'
    pins.forEach((p, i) => {
      const x = 130 + i * 30
      ctx.beginPath()
      ctx.moveTo(x, 160)
      ctx.lineTo(x, 185)
      ctx.strokeStyle = '#111'
      ctx.stroke()
      ctx.fillStyle = '#333'
      ctx.fillText(p, x, 200)
    })
    ctx.fillStyle = '#111'
    ctx.fillText('1', 115, 95)
  } else {
    ctx.fillStyle = '#111'
    ctx.fillRect(120, 60, 80, 120)
    ctx.fillStyle = '#fff'
    ctx.font = '11px sans-serif'
    ctx.textAlign = 'center'
    pins.forEach((p, i) => {
      const x = 130 + i * 30
      ctx.beginPath()
      ctx.moveTo(x, 60)
      ctx.lineTo(x, 35)
      ctx.strokeStyle = '#111'
      ctx.stroke()
      ctx.fillStyle = '#333'
      ctx.fillText(p, x, 25)
    })
    ctx.fillStyle = '#111'
    ctx.fillText('1', 115, 75)
  }
}

function downloadCard(canvas: HTMLCanvasElement, code: string) {
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, `${safeFilename(code)}-pinout.png`)
  }, 'image/png')
}

function safeFilename(name: string) {
  return name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'transistor'
}

export function TransistorPinoutIdentifierTool() {
  const [code, setCode] = useState('')
  const [pkg, setPkg] = useState('to92')
  const [result, setResult] = useState<{ pins: [string, string, string]; pkg: string } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings] = useToolSettings('transistor-pinout-identifier', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = code.trim().toUpperCase()
    if (!trimmed) {
      toast.error('Paste a marking code first.')
      return
    }
    const found = DB[trimmed]
    const pins = found ? found.pins : PKG_PINS[pkg]
    const actualPkg = found && !found.pkg.includes(pkg) ? found.pkg[0] : pkg
    setResult({ pins, pkg: actualPkg })
    requestAnimationFrame(() => {
      if (canvasRef.current) drawPinout(canvasRef.current, pins, actualPkg)
    })
  }, [code, pkg])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="marking-code">Marking code</Label>
        <Input
          id="marking-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="e.g. 2N2222, BC547, 2N7002"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pkg-select">Package type (for unknown codes)</Label>
        <Select value={settings.pkg || pkg} onValueChange={(v) => setPkg(v)}>
          <SelectTrigger id="pkg-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select package" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="to92">TO-92</SelectItem>
            <SelectItem value="sot23">SOT-23</SelectItem>
            <SelectItem value="dpak">DPAK</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Identify pinout
      </Button>
      {result && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4">
            <p className="text-sm font-medium">
              {code.trim().toUpperCase()} — {PKG_LABELS[result.pkg]}
            </p>
            <p className="text-sm text-muted-foreground">
              {result.pins.join(' / ')}
            </p>
          </div>
          <canvas ref={canvasRef} className="rounded-md border bg-background" />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() =>
                canvasRef.current &&
                downloadCard(canvasRef.current, code.trim().toUpperCase())
              }
            >
              Download card
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(result.pins.join(' | '))}
            >
              Copy pins
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
