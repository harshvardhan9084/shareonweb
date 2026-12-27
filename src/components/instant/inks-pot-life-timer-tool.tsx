'use client'

// Epoxy Pot Life Timer — live countdown for epoxy working time with color
// shifts, a warning chime (WebAudio), and a hardening state at zero.
// All logic runs locally in this tab; nothing is sent anywhere.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Timer, RotateCcw, Play, AlertTriangle } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { brand: 'generic' }

const BRANDS: Record<string, { label: string; note: string }> = {
  generic: { label: 'Generic / Unknown', note: 'Assume 25°C / 77°F room temp for the stated pot life.' },
  west: { label: 'West System 105/206', note: 'Pot life ~20 min at 25°C; add ~50% time if below 20°C.' },
  totalboat: { label: 'TotalBoat 2:1', note: 'Pot life ~30 min at 25°C; work time shrinks ~30% above 30°C.' },
  artresin: { label: 'ArtResin', note: 'Pot life ~45 min at 24°C; below 18°C add ~25% time.' },
  smoothcast: { label: 'Smooth-Cast 300', note: 'Pot life ~3 min at 23°C; keep resin above 22°C to avoid flash cure.' },
}

export function InksPotLifeTimerTool() {
  const [potLife, setPotLife] = useState('20')
  const [elapsed, setElapsed] = useState('0')
  const [remaining, setRemaining] = useState<number | null>(null)
  const [running, setRunning] = useState(false)
  const [hardened, setHardened] = useState(false)
  const [settings, set] = useToolSettings('inks-pot-life-timer', DEFAULTS)
  const audioRef = useRef<AudioContext | null>(null)

  const start = useCallback(() => {
    const life = parseFloat(potLife)
    const past = parseFloat(elapsed)
    if (isNaN(life) || life <= 0) {
      toast.error('Enter a pot life greater than zero.')
      return
    }
    if (isNaN(past) || past < 0) {
      toast.error('Elapsed time cannot be negative.')
      return
    }
    const remainingMs = Math.max(0, life - past) * 60 * 1000
    if (remainingMs <= 0) {
      setRemaining(0)
      setHardened(true)
      setRunning(false)
      toast.error('Time already up — the epoxy has hardened.')
      return
    }
    setRemaining(remainingMs)
    setHardened(false)
    setRunning(true)
  }, [potLife, elapsed])

  const reset = useCallback(() => {
    setRunning(false)
    setHardened(false)
    setRemaining(null)
    setElapsed('0')
  }, [])

  const chime = useCallback(() => {
    try {
      const ctx = audioRef.current ?? new AudioContext()
      audioRef.current = ctx
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.6)
    } catch {
      // Audio blocked — just skip the chime.
    }
  }, [])

  useEffect(() => {
    if (!running || remaining === null) return
    if (remaining <= 0) {
      setHardened(true)
      setRunning(false)
      chime()
      return
    }
    if (remaining <= 30 * 1000) chime()
    const t = setInterval(() => {
      setRemaining((prev) => (prev === null ? null : Math.max(0, prev - 1000)))
    }, 1000)
    return () => clearInterval(t)
  }, [running, remaining, chime])

  const totalMs = parseFloat(potLife) * 60 * 1000
  const pct = totalMs > 0 ? Math.min(100, Math.max(0, ((remaining ?? totalMs) / totalMs) * 100)) : 0
  const barColor = hardened ? 'bg-red-600' : pct > 50 ? 'bg-green-500' : pct > 20 ? 'bg-amber-500' : 'bg-red-500'
  const remainingLabel = hardened ? 'Hardened' : remaining === null ? 'Not started' : `${Math.ceil(remaining / 1000)}s`

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="The countdown and chime run entirely in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="potLife">Pot life (minutes)</Label>
          <Input
            id="potLife"
            type="number"
            min="1"
            step="1"
            value={potLife}
            onChange={(e) => setPotLife(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="elapsed">Elapsed since mixing (minutes)</Label>
          <Input
            id="elapsed"
            type="number"
            min="0"
            step="1"
            value={elapsed}
            onChange={(e) => setElapsed(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="brand">Resin brand (temperature reference)</Label>
        <Select value={settings.brand} onValueChange={(v) => set({ brand: v })}>
          <SelectTrigger id="brand" className="min-h-11 w-full">
            <span>{BRANDS[settings.brand]?.label ?? 'Select brand'}</span>
          </SelectTrigger>
        </Select>
        <p className="text-sm text-muted-foreground">{BRANDS[settings.brand]?.note}</p>
      </div>

      <div className="rounded-lg border border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Timer className="h-5 w-5 text-muted-foreground" />
            <span className="text-lg font-semibold">{remainingLabel}</span>
          </div>
          {hardened && (
            <Badge variant="destructive" className="flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5" /> Hardened
            </Badge>
          )}
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-muted">
          <div className={`h-full transition-all duration-500 ${barColor}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={start} className="min-h-11">
          <Play className="mr-2 h-4 w-4" /> Start
        </Button>
        <Button variant="outline" onClick={reset} className="min-h-11">
          <RotateCcw className="mr-2 h-4 w-4" /> Reset
        </Button>
      </div>
    </div>
  )
}
