'use client'

// Stain Guard Application Guide — interactive step-by-step guide for applying
// spray-on stain guard to upholstery or outdoor gear. Includes a 12-hour cure
// timer with flip reminders and a coverage estimate from input dimensions.
// All logic runs locally in this browser tab — nothing leaves the device.

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = {
  surface: 'sofa',
  material: 'fabric',
  width: '',
  length: '',
  timerActive: false,
  remaining: 12 * 60 * 60,
  steps: [false, false, false, false, false, false],
}

const SURFACE_OPTIONS = [
  { value: 'sofa', label: 'Sofa' },
  { value: 'tent', label: 'Tent' },
  { value: 'backpack', label: 'Backpack' },
]

const MATERIAL_OPTIONS: Record<string, { value: string; label: string }[]> = {
  sofa: [
    { value: 'fabric', label: 'Fabric' },
    { value: 'microfiber', label: 'Microfiber' },
    { value: 'leather', label: 'Leather' },
  ],
  tent: [
    { value: 'polyester', label: 'Polyester' },
    { value: 'nylon', label: 'Nylon' },
    { value: 'canvas', label: 'Canvas' },
  ],
  backpack: [
    { value: 'nylon', label: 'Nylon' },
    { value: 'polyester', label: 'Polyester' },
    { value: 'canvas', label: 'Canvas' },
  ],
}

const ADVICE: Record<string, Record<string, string>> = {
  sofa: {
    fabric: 'Spray in a sweeping motion 8 inches from the surface. Do not saturate.',
    microfiber: 'Use light even coats. Avoid rubbing — blot if needed.',
    leather: 'Test on a hidden area first. Apply sparingly and buff gently.',
  },
  tent: {
    polyester: 'Apply to the outside only. Ensure the tent is dry and clean first.',
    nylon: 'Spray evenly, paying extra attention to seams and zippers.',
    canvas: 'Canvas absorbs more — apply a second coat after 30 minutes.',
  },
  backpack: {
    nylon: 'Spray the exterior, focusing on the bottom and high-wear areas.',
    polyester: 'Apply a light coat and let it dry before packing.',
    canvas: 'Canvas needs a generous coat — consider a second application.',
  },
}

const CHECKLIST = [
  'Clean the surface and let it dry completely.',
  'Shake the spray can well for 30 seconds.',
  'Test spray on a hidden area first.',
  'Apply an even coat from 8 inches away.',
  'Let it dry for 30 minutes.',
  'Apply a second coat if needed.',
]

export function StainResistantCoatingGuideTool() {
  const [settings, set] = useToolSettings('stain-resistant-coating-guide', DEFAULTS)
  const [remaining, setRemaining] = useState(settings.remaining)
  const [timerRunning, setTimerRunning] = useState(settings.timerActive)
  const [steps, setSteps] = useState(settings.steps)

  const widthNum = parseFloat(settings.width)
  const lengthNum = parseFloat(settings.length)
  const area = widthNum > 0 && lengthNum > 0 ? widthNum * lengthNum : 0
  const coverageSqFt = area > 0 ? Math.ceil(area / 144 / 10) : 0
  const coverageSqM = area > 0 ? Math.ceil(area * 0.00064516 / 10) : 0

  const startTimer = () => {
    if (timerRunning) return
    if (remaining <= 0) {
      setRemaining(12 * 60 * 60)
    }
    setTimerRunning(true)
    set({ timerActive: true })
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setTimerRunning(false)
          set({ timerActive: false })
          toast.success('Cure complete! Your stain guard is ready.')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    window.setTimeout(() => clearInterval(interval), 12 * 60 * 60 * 1000)
  }

  const pauseTimer = () => {
    setTimerRunning(false)
    set({ timerActive: false })
  }

  const resetTimer = () => {
    setTimerRunning(false)
    setRemaining(12 * 60 * 60)
    set({ timerActive: false, remaining: 12 * 60 * 60 })
  }

  const toggleStep = (i: number) => {
    setSteps((prev) => {
      const next = [...prev]
      next[i] = !next[i]
      return next
    })
    set({ steps })
  }

  const copyChecklist = () => {
    const text = CHECKLIST.map((s, i) => `${steps[i] ? '[x]' : '[ ]'} ${s}`).join('\n')
    copyWithFeedback(text)
  }

  const downloadChecklist = () => {
    const text = `Stain Guard Application Guide\n${'='.repeat(30)}\nSurface: ${settings.surface}\nMaterial: ${settings.material}\nArea: ${area.toFixed(2)} sq ft (${coverageSqFt} oz approx.)\n\nChecklist:\n` + CHECKLIST.map((s, i) => `${steps[i] ? '[x]' : '[ ]'} ${s}`).join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('stain-guard-checklist', 'txt'))
  }

  const hours = Math.floor(remaining / 3600)
  const minutes = Math.floor((remaining % 3600) / 60)
  const seconds = remaining % 60

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="surface">Surface type</Label>
        <Select value={settings.surface} onValueChange={(v) => set({ surface: v, material: MATERIAL_OPTIONS[v][0].value })}>
          <SelectTrigger id="surface" className="min-h-11">
            <SelectValue placeholder="Select surface" />
          </SelectTrigger>
          <SelectContent>
            {SURFACE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="material">Material</Label>
        <Select value={settings.material} onValueChange={(v) => set({ material: v })}>
          <SelectTrigger id="material" className="min-h-11">
            <SelectValue placeholder="Select material" />
          </SelectTrigger>
          <SelectContent>
            {(MATERIAL_OPTIONS[settings.surface] || []).map((o) => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="width">Width (inches)</Label>
          <Input
            id="width"
            type="number"
            min="0"
            value={settings.width}
            onChange={(e) => set({ width: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 80"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="length">Length (inches)</Label>
          <Input
            id="length"
            type="number"
            min="0"
            value={settings.length}
            onChange={(e) => set({ length: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 36"
          />
        </div>
      </div>

      {area > 0 && (
        <div className="rounded-md border border-border bg-background p-3 text-sm">
          <p className="font-medium">Coverage estimate</p>
          <p className="text-muted-foreground">
            ~{coverageSqFt} oz (≈{coverageSqM} ml) for {area.toFixed(0)} sq in.
          </p>
        </div>
      )}

      <div className="rounded-md border border-border bg-background p-3">
        <p className="font-medium text-sm">Cure timer (12 hours)</p>
        <p className="text-2xl font-mono tabular-nums mt-1">
          {String(hours).padStart(2, '0')}:{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </p>
        <div className="flex gap-2 mt-2">
          {!timerRunning ? (
            <Button onClick={startTimer} className="min-h-11 flex-1">Start</Button>
          ) : (
            <Button onClick={pauseTimer} variant="outline" className="min-h-11 flex-1">Pause</Button>
          )}
          <Button onClick={resetTimer} variant="outline" className="min-h-11">Reset</Button>
        </div>
        {timerRunning && remaining % 7200 < 60 && remaining > 0 && (
          <p className="text-sm text-muted-foreground mt-2">Reminder: flip the item now for even coverage.</p>
        )}
      </div>

      <div className="space-y-2">
        <p className="font-medium text-sm">Application checklist</p>
        {CHECKLIST.map((step, i) => (
          <button
            key={i}
            onClick={() => toggleStep(i)}
            className={`flex w-full items-center gap-2 rounded-md border p-3 text-left text-sm min-h-11 transition-colors ${
              steps[i] ? 'bg-primary/10 border-primary/30' : 'bg-background border-border hover:bg-accent'
            }`}
            aria-pressed={steps[i]}
          >
            <span className={`inline-block h-4 w-4 rounded-sm border ${steps[i] ? 'bg-primary border-primary' : 'border-border'}`}>
              {steps[i] && <span className="block h-full w-full text-primary-foreground text-xs leading-4 text-center">✓</span>}
            </span>
            {step}
          </button>
        ))}
      </div>

      <div className="rounded-md border border-border bg-background p-3 text-sm">
        <p className="font-medium">Tip for {settings.material}</p>
        <p className="text-muted-foreground">{ADVICE[settings.surface]?.[settings.material]}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Button variant="outline" onClick={copyChecklist} className="min-h-11 flex-1">Copy Checklist</Button>
        <Button variant="outline" onClick={downloadChecklist} className="min-h-11 flex-1">Download Checklist</Button>
      </div>

      <TwoStepClear
        question="Clear all input and reset the timer?"
        onErase={() => { resetTimer(); set({ width: '', length: '' }); setSteps([false, false, false, false, false, false]) }}
      />
    </div>
  )
}