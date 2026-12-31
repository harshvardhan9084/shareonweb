'use client'

// Hem Drop Motion Simulator — simulates hem sway, flapping, and bounce using
// a spring-physics pendulum on canvas. All physics run in this tab; no data
// ever leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  garment: 'dress',
  hemWidth: 2,
  fabricWeight: 180,
  stiffener: 'none',
  showRisk: true,
}

export function HemDropMotionSimulatorTool() {
  const [settings, set] = useToolSettings('hem-drop-motion-simulator', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [running, setRunning] = useState(false)
  const [score, setScore] = useState<number | null>(null)
  const [suggestion, setSuggestion] = useState('')
  const animRef = useRef<number>(0)

  const runSimulation = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const weight = Number(settings.fabricWeight)
    if (!weight || weight < 20 || weight > 1000) {
      toast.error('Enter a fabric weight between 20 and 1000 g/m².')
      return
    }

    setRunning(true)
    setScore(null)
    setSuggestion('')

    const w = canvas.width
    const h = canvas.height
    const cx = w / 2
    const gy = h * 0.35
    const hemLen = 40 + settings.hemWidth * 12
    const stiffFactor = settings.stiffener === 'heavy' ? 0.5 : settings.stiffener === 'medium' ? 0.75 : settings.stiffener === 'light' ? 0.88 : 1
    const massFactor = weight / 180
    const damping = 0.06 + (1 - stiffFactor) * 0.06
    const springK = 0.02 * (1 + (settings.hemWidth - 1) * 0.1) * stiffFactor
    let angle = 0.4
    let vel = 0
    let bounce = 0
    let bounceVel = 0
    let flipRisk = 0
    let bunchRisk = 0
    let start = 0

    const step = (t: number) => {
      if (start === 0) start = t
      const elapsed = (t - start) / 1000
      if (elapsed > 10) {
        setRunning(false)
        const motionScore = Math.max(0, Math.min(100, Math.round(100 * (1 - Math.abs(angle) / 1.2))))
        setScore(motionScore)
        let sug = ''
        if (motionScore < 30) sug = 'Very heavy fabric — likely stable. Increase input variance (e.g., wider hem or looser weave) to see motion.'
        else if (motionScore < 50) sug = 'Consider adding a lightweight interfacing to reduce flapping near the hem edge.'
        else if (motionScore < 75) sug = 'A slightly heavier hem weight (add a bias tape or hem lace) will dampen bounce.'
        else sug = 'Current hem weight is well balanced for this fabric. No interfacing needed.'
        setSuggestion(sug)
        return
      }

      const wind = Math.sin(elapsed * 1.3) * 0.15 + Math.sin(elapsed * 0.7) * 0.08
      const angAccel = -springK * angle - damping * vel + wind * 0.01 * massFactor
      vel += angAccel
      angle += vel
      const bounceAccel = -springK * 0.8 * bounce - damping * bounceVel + Math.sin(elapsed * 2.1) * 0.04
      bounceVel += bounceAccel
      bounce += bounceVel

      const tipX = cx + Math.sin(angle) * hemLen
      const tipY = gy + Math.cos(angle) * hemLen * 0.8 + bounce * 8

      flipRisk = Math.max(flipRisk, Math.abs(angle) > 0.7 ? 1 : Math.abs(angle) / 0.7)
      bunchRisk = Math.max(bunchRisk, Math.abs(bounce) > 0.5 ? 1 : Math.abs(bounce) / 0.5)

      ctx.clearRect(0, 0, w, h)

      // body
      ctx.strokeStyle = '#888'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(cx, 20)
      ctx.lineTo(cx, gy)
      ctx.stroke()

      // hem line
      ctx.strokeStyle = '#333'
      ctx.lineWidth = 2 + settings.hemWidth * 0.8
      ctx.beginPath()
      ctx.moveTo(cx, gy)
      ctx.lineTo(tipX, tipY)
      ctx.stroke()

      // risk zones
      if (settings.showRisk) {
        if (flipRisk > 0.3) {
          ctx.fillStyle = `rgba(239, 68, 68, ${flipRisk * 0.4})`
          ctx.beginPath()
          ctx.arc(tipX, tipY, 14, 0, Math.PI * 2)
          ctx.fill()
        }
        if (bunchRisk > 0.3) {
          ctx.fillStyle = `rgba(245, 158, 11, ${bunchRisk * 0.4})`
          ctx.beginPath()
          ctx.arc(cx, gy + 10, 10, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // label
      ctx.fillStyle = '#666'
      ctx.font = '11px sans-serif'
      ctx.fillText(`t=${elapsed.toFixed(1)}s`, 10, h - 12)

      animRef.current = requestAnimationFrame(step)
    }

    animRef.current = requestAnimationFrame(step)
  }, [settings])

  useEffect(() => () => cancelAnimationFrame(animRef.current), [])

  const summary = score !== null
    ? `Motion score: ${score}/100. ${suggestion}`
    : ''

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All physics and rendering run in this tab — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="garment">Garment type</Label>
          <Select value={settings.garment} onValueChange={(v) => set({ garment: v })}>
            <SelectTrigger id="garment" className="min-h-11">
              <span>{settings.garment.charAt(0).toUpperCase() + settings.garment.slice(1)}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dress">Dress</SelectItem>
              <SelectItem value="skirt">Skirt</SelectItem>
              <SelectItem value="shirt">Shirt</SelectItem>
              <SelectItem value="jacket">Jacket</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fabricWeight">Fabric weight (g/m²)</Label>
          <Input
            id="fabricWeight"
            type="number"
            min={20}
            max={1000}
            value={settings.fabricWeight}
            onChange={(e) => set({ fabricWeight: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="hemWidth">Hem width: {settings.hemWidth} in</Label>
        <Slider
          id="hemWidth"
          min={0.5}
          max={4}
          step={0.5}
          value={[settings.hemWidth]}
          onValueChange={(v) => set({ hemWidth: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="stiffener">Stiffener</Label>
        <Select value={settings.stiffener} onValueChange={(v) => set({ stiffener: v })}>
          <SelectTrigger id="stiffener" className="min-h-11">
            <span>{settings.stiffener === 'none' ? 'None' : settings.stiffener.charAt(0).toUpperCase() + settings.stiffener.slice(1)}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            <SelectItem value="light">Light</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="heavy">Heavy</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-3">
        <Switch
          id="showRisk"
          checked={settings.showRisk}
          onCheckedChange={(v) => set({ showRisk: v })}
        />
        <Label htmlFor="showRisk">Show flip/bunch risk zones</Label>
      </div>

      <Button onClick={runSimulation} className="min-h-11 w-full sm:w-auto">
        {running ? 'Simulating…' : 'Simulate Motion'}
      </Button>

      <canvas
        ref={canvasRef}
        width={640}
        height={360}
        className="w-full rounded-lg border border-border bg-muted/30"
        aria-label="Hem motion simulation canvas"
      />

      {score !== null && (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="min-h-8">Motion score: {score}/100</Badge>
            {score < 30 && <Badge className="min-h-8">Likely stable</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{suggestion}</p>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(summary)}
          >
            Copy summary
          </Button>
        </div>
      )}
    </div>
  )
}
